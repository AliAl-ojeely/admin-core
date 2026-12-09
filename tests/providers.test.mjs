import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
const require = createRequire(import.meta.url);
const { resolveConfig } = require('../.test-build/core/config.js');
const { createProviders } = require('../.test-build/core/providers/index.js');
const { createRestProvider, resolveApiBase } = require('../.test-build/core/providers/rest.js');
const { errorKey, translate } = require('../.test-build/core/i18n.js');

const account = {
  id: 'member-1',
  name: 'Example Admin',
  email: 'admin@example.test',
  role: 'admin',
};
const record = { ...account, status: 'active', createdAt: '2026-12-01T00:00:00Z' };
const entry = { id: 'event-1', action: 'created', subject: account.name, at: record.createdAt };
const input = { name: ' New User ', email: ' NEW@EXAMPLE.TEST ', role: 'viewer', status: 'active' };
const json = (value, status = 200) => Response.json(value, { status });
const empty = () => new Response(null, { status: 204 });
function setup(handler, timeoutMs = 500) {
  const calls = [];
  const provider = createRestProvider({
    basePath: '/api/v1',
    origin: 'https://admin.example.test',
    timeoutMs,
    fetcher: async (url, init) => {
      const path = new URL(url).pathname;
      calls.push({ path, ...init });
      return handler(path, init);
    },
  });
  return { ...provider, calls };
}
const noStorage = () => {
  throw new Error('Storage must not be accessed');
};
const env = {
  sessionStorage: noStorage,
  localStorage: noStorage,
  origin: 'https://admin.example.test',
  fetcher: async () => json(null),
};

test('provider selection is explicit and REST does not access browser storage', async () => {
  assert.equal(resolveConfig({ VITE_DATA_MODE: 'rest' }).apiBasePath, '/api');
  const provider = createProviders(resolveConfig({ VITE_DATA_MODE: 'rest' }), env);
  assert.equal(provider.mode, 'rest');
  assert.equal(await provider.auth.getSession(), null);
  for (const mode of ['', 'production', 'REST', 'invalid'])
    assert.throws(
      () => createProviders(resolveConfig({ VITE_DATA_MODE: mode }), env),
      /invalidProviderConfig/,
    );
});
test('API path is restricted to same origin and HTTPS or loopback HTTP', () => {
  assert.equal(resolveApiBase('/api/v1/', 'https://example.test'), 'https://example.test/api/v1');
  assert.equal(resolveApiBase('/api', 'http://127.0.0.1:4173'), 'http://127.0.0.1:4173/api');
  for (const path of [
    'https://evil.test/api',
    '//evil.test/api',
    '/api/../auth',
    '/api?secret=x',
    '/api#x',
    '/api/%2e%2e',
    '/api\\foo',
    '/',
    'api',
  ])
    assert.throws(() => resolveApiBase(path, 'https://example.test'), /invalidProviderConfig/);
  assert.throws(() => resolveApiBase('/api', 'http://example.test'), /invalidProviderConfig/);
});
test('session retrieval returns validated identity or anonymous on 401 or null', async () => {
  for (const response of [json(null), json({ code: 'unauthorized' }, 401)])
    assert.equal(await setup(() => response).auth.getSession(), null);
  const { auth, calls } = setup(() => json({ ...account, token: 'discard-this' }));
  assert.deepEqual(await auth.getSession(), account);
  assert.equal(calls[0].credentials, 'same-origin');
  assert.equal(calls[0].redirect, 'error');
  assert.equal(calls[0].cache, 'no-store');
  assert.equal(calls[0].path, '/api/v1/auth/session');
});
test('malformed session and unknown roles are rejected instead of granting access', async () => {
  for (const response of [
    json({ ...account, role: 'root' }),
    json({ ...account, id: '../escape' }),
    json({ ...account, name: '' }),
    new Response('<html>wrong endpoint</html>', { headers: { 'Content-Type': 'text/html' } }),
  ])
    await assert.rejects(setup(() => response).auth.getSession(), /invalidResponse/);
});
test('credential login obtains CSRF first and sends the exact password once', async () => {
  const { auth, calls } = setup((path) =>
    path.endsWith('/csrf') ? json({ token: 'csrf-1' }) : json(account),
  );
  assert.deepEqual(
    await auth.signIn({ email: ' admin@example.test ', password: ' p@ss word ' }),
    account,
  );
  assert.deepEqual(
    calls.map((c) => [c.path, c.method]),
    [
      ['/api/v1/auth/csrf', 'GET'],
      ['/api/v1/auth/login', 'POST'],
    ],
  );
  assert.equal(calls[1].headers['X-CSRF-Token'], 'csrf-1');
  assert.equal(calls[1].headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(calls[1].body), {
    email: 'admin@example.test',
    password: ' p@ss word ',
  });
});
test('login 401 is invalid credentials, not a session expiration broadcast', async () => {
  const { auth } = setup((path) =>
    path.endsWith('/csrf') ? json({ token: 'csrf-1' }) : json({}, 401),
  );
  let expired = 0;
  const off = auth.onExpired(() => expired++);
  await assert.rejects(
    auth.signIn({ email: account.email, password: 'bad' }),
    /invalidCredentials/,
  );
  assert.equal(expired, 0);
  off();
});
test('invalid CSRF response blocks the write before transmitting credentials', async () => {
  const { auth, calls } = setup(() => json({ token: 'bad\nheader' }));
  await assert.rejects(auth.signIn({ email: account.email, password: 'test' }), /invalidResponse/);
  assert.equal(calls.length, 1);
});
test('data collections validate records and discard unexpected server properties', async () => {
  const { data } = setup((path) =>
    path.endsWith('/users') ? json([{ ...record, privateField: 'do not expose' }]) : json([entry]),
  );
  assert.deepEqual(await data.listUsers(), [record]);
  assert.deepEqual(await data.listActivity(), [entry]);
});
test('invalid data collections, duplicate IDs, bad timestamps and actions fail closed', async () => {
  for (const value of [
    { data: [record] },
    [record, record],
    [{ ...record, createdAt: 'invalid' }],
    [{ ...record, status: 'unknown' }],
  ])
    await assert.rejects(setup(() => json(value)).data.listUsers(), /invalidResponse/);
  await assert.rejects(
    setup(() => json([{ ...entry, action: 'surprise' }])).data.listActivity(),
    /invalidResponse/,
  );
});
test('create, update and delete use CSRF and normalized payloads', async () => {
  const { data, calls } = setup((path, init) =>
    path.endsWith('/csrf')
      ? json({ token: 'next-token' })
      : init.method === 'DELETE'
        ? empty()
        : json({ ...record, ...JSON.parse(init.body) }, init.method === 'POST' ? 201 : 200),
  );
  assert.equal((await data.createUser(input)).email, 'new@example.test');
  assert.equal((await data.updateUser(record.id, input)).name, 'New User');
  await data.deleteUser(record.id);
  assert.deepEqual(
    calls
      .filter((c) => c.method !== 'GET')
      .map((c) => [c.path, c.method, c.headers['X-CSRF-Token']]),
    [
      ['/api/v1/users', 'POST', 'next-token'],
      ['/api/v1/users/member-1', 'PUT', 'next-token'],
      ['/api/v1/users/member-1', 'DELETE', 'next-token'],
    ],
  );
});
test('invalid user inputs or path IDs never issue a network request', async () => {
  const { data, calls } = setup(() => {
    throw new Error('Unexpected request');
  });
  await assert.rejects(data.createUser({ ...input, email: 'bad' }), /invalidEmail/);
  await assert.rejects(data.updateUser('..', input), /invalidResponse/);
  await assert.rejects(data.deleteUser('a/b'), /invalidResponse/);
  assert.equal(calls.length, 0);
});
test('an update response for a different identity is rejected', async () => {
  const { data } = setup((path) =>
    path.endsWith('/csrf') ? json({ token: 'ok' }) : json({ ...record, id: 'wrong' }),
  );
  await assert.rejects(data.updateUser(record.id, input), /invalidResponse/);
});
test('a server 403 remains forbidden and does not clear the session', async () => {
  const { auth, data, calls } = setup((path) =>
    path.endsWith('/csrf') ? json({ token: 'ok' }) : json({}, 403),
  );
  let expired = 0;
  auth.onExpired(() => expired++);
  await assert.rejects(data.createUser(input), /forbidden/);
  assert.equal(expired, 0);
  assert.equal(calls.length, 2);
});
test('simultaneous 401s invalidate a session exactly once; unsubscribe works', async () => {
  const { auth, data } = setup(() => json({}, 401));
  let expired = 0;
  const off = auth.onExpired(() => expired++);
  const results = await Promise.allSettled([data.listUsers(), data.listActivity()]);
  assert.ok(results.every((r) => r.status === 'rejected' && r.reason.message === 'sessionExpired'));
  assert.equal(expired, 1);
  off();
  await assert.rejects(data.listUsers(), /sessionExpired/);
  assert.equal(expired, 1);
});
test('a stale 401 from an old session cannot invalidate a newly signed-in session', async () => {
  let respond;
  const pending = new Promise((resolve) => {
    respond = resolve;
  });
  const { auth, data } = setup((path) =>
    path.endsWith('/users')
      ? pending
      : path.endsWith('/csrf')
        ? json({ token: 'ok' })
        : json(account),
  );
  let expired = 0;
  auth.onExpired(() => expired++);
  const old = data.listUsers();
  await auth.signIn({ email: account.email, password: 'fake' });
  respond(json({}, 401));
  await assert.rejects(old, /sessionExpired/);
  assert.equal(expired, 0);
});
test('CSRF rejection, conflict, rate limit and server error are not automatically retried', async () => {
  for (const [status, code, expected] of [
    [419, '', 'csrfRejected'],
    [409, 'duplicateEmail', 'duplicateEmail'],
    [409, '', 'conflict'],
    [429, '', 'rateLimited'],
    [503, '', 'serverUnavailable'],
  ]) {
    const { data, calls } = setup((path) =>
      path.endsWith('/csrf') ? json({ token: 'ok' }) : json({ code }, status),
    );
    await assert.rejects(data.createUser(input), new RegExp(expected));
    assert.equal(calls.length, 2);
  }
});
test('network failure and timeout do not fall back to demo', async () => {
  await assert.rejects(
    setup(() => {
      throw new TypeError('offline');
    }).auth.getSession(),
    /networkError/,
  );
  const { data, calls } = setup(
    (_path, init) =>
      new Promise((_resolve, reject) =>
        init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }),
      ),
    15,
  );
  await assert.rejects(data.listUsers(), /requestTimeout/);
  assert.equal(calls.length, 1);
});
test('logout requires server success or an already-expired session', async () => {
  for (const status of [204, 401, 503]) {
    const { auth, calls } = setup((path) =>
      path.endsWith('/csrf') ? json({ token: 'ok' }) : status === 204 ? empty() : json({}, status),
    );
    if (status === 503) await assert.rejects(auth.signOut(), /serverUnavailable/);
    else await auth.signOut();
    assert.equal(calls.at(-1).path, '/api/v1/auth/logout');
    assert.equal(calls.at(-1).headers['X-CSRF-Token'], 'ok');
  }
});
test('new provider errors have Arabic and English labels', () => {
  for (const key of [
    'invalidCredentials',
    'sessionExpired',
    'invalidResponse',
    'invalidProviderConfig',
    'requestTimeout',
    'networkError',
    'serverUnavailable',
    'csrfRejected',
    'conflict',
    'rateLimited',
    'restNotice',
  ]) {
    assert.equal(errorKey(new Error(key)), key);
    assert.ok(translate('en', key));
    assert.ok(translate('ar', key));
    assert.notEqual(translate('en', key), translate('ar', key));
  }
});
test('real loopback HTTP transport sends JSON and CSRF without automatic mutation retries', async () => {
  const calls = [];
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    calls.push({
      method: req.method,
      url: req.url,
      csrf: req.headers['x-csrf-token'],
      body: Buffer.concat(chunks).toString(),
    });
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/auth/csrf') res.end(JSON.stringify({ token: 'loopback-token' }));
    else if (req.url === '/api/auth/login') {
      res.setHeader('Set-Cookie', 'test-session=opaque; HttpOnly; SameSite=Lax; Path=/');
      res.end(JSON.stringify(account));
    } else {
      res.statusCode = 401;
      res.end('{}');
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const { port } = server.address();
    const { auth } = createRestProvider({ basePath: '/api', origin: `http://127.0.0.1:${port}` });
    assert.deepEqual(
      await auth.signIn({ email: account.email, password: 'fixture-only' }),
      account,
    );
    assert.equal(await auth.getSession(), null);
    assert.equal(calls[1].csrf, 'loopback-token');
    assert.deepEqual(JSON.parse(calls[1].body), { email: account.email, password: 'fixture-only' });
    assert.deepEqual(
      calls.map((c) => c.url),
      ['/api/auth/csrf', '/api/auth/login', '/api/auth/session'],
    );
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
