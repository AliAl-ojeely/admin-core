import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspectArtifact, forbiddenTrackedPath } from './artifact-budget.mjs';
const require = createRequire(import.meta.url);
const { readPreference, writePreference } = require('../.test-build/core/preferences.js');
const { createDemoAuth, createDemoData, DATA_KEY } = require('../.test-build/core/demo.js');
const { translate, errorKey } = require('../.test-build/core/i18n.js');
const memory = () => {
  const m = new Map();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  };
};
async function setup() {
  const store = memory();
  const auth = createDemoAuth(memory());
  await auth.signInAs('admin');
  return {
    store,
    data: createDemoData(
      store,
      auth,
      () => new Date('2026-01-01T12:00:00Z'),
      () => 'new-user',
    ),
  };
}
const input = { name: 'New User', email: 'new@example.test', role: 'viewer', status: 'active' };
test('optional preferences retain successful reads and writes', () => {
  const s = memory();
  assert.equal(
    writePreference(() => s, 'theme', 'dark'),
    true,
  );
  assert.equal(
    readPreference(() => s, 'theme'),
    'dark',
  );
});
test('unavailable preference storage factory is nonfatal', () => {
  const denied = () => {
    throw Error('denied');
  };
  assert.equal(readPreference(denied, 'theme'), null);
  assert.equal(writePreference(denied, 'theme', 'dark'), false);
});
test('failed preference operations do not claim persistence', () => {
  const denied = () => ({
    getItem() {
      throw Error('denied');
    },
    setItem() {
      throw Error('quota');
    },
  });
  assert.equal(readPreference(denied, 'theme'), null);
  assert.equal(writePreference(denied, 'theme', 'dark'), false);
});
test('damaged JSON, empty strings and malformed record collections are preserved and fail closed', async () => {
  const { store, data } = await setup();
  for (const raw of [
    '{',
    '',
    'null',
    '[]',
    '{}',
    '{"users":null,"activity":[]}',
    '{"users":[null],"activity":[]}',
  ]) {
    store.setItem(DATA_KEY, raw);
    await assert.rejects(data.listUsers(), /invalidDemoData/);
    await assert.rejects(data.createUser(input), /invalidDemoData/);
    assert.equal(store.getItem(DATA_KEY), raw);
  }
});
test('duplicate IDs and invalid activity timestamps are rejected without rewriting data', async () => {
  const { store, data } = await setup();
  await data.listUsers();
  const db = JSON.parse(store.getItem(DATA_KEY));
  for (const value of [
    { ...db, users: [...db.users, db.users[0]] },
    { ...db, activity: [{ ...db.activity[0], at: 'invalid' }] },
    { ...db, users: [{ ...db.users[0], role: 'root' }] },
  ]) {
    const raw = JSON.stringify(value);
    store.setItem(DATA_KEY, raw);
    await assert.rejects(data.listActivity(), /invalidDemoData/);
    assert.equal(store.getItem(DATA_KEY), raw);
  }
});
test('valid saved records still load; extra properties are not surfaced', async () => {
  const { store, data } = await setup();
  await data.listUsers();
  const db = JSON.parse(store.getItem(DATA_KEY));
  db.users[0].unexpected = 'not part of schema';
  store.setItem(DATA_KEY, JSON.stringify(db));
  assert.equal((await data.listUsers()).length, 12);
  assert.equal(Object.hasOwn((await data.listUsers())[0], 'unexpected'), false);
  await data.createUser(input);
  assert.equal((await data.listUsers()).length, 13);
});
test('new accessibility and corruption messages exist in both languages', () => {
  for (const lang of ['en', 'ar']) {
    assert.ok(translate(lang, 'skipToContent'));
    assert.ok(translate(lang, 'invalidDemoData'));
  }
  assert.equal(errorKey(new Error('invalidDemoData')), 'invalidDemoData');
});
function fixture(run) {
  const dir = mkdtempSync(join(tmpdir(), 'gad-budget-'));
  try {
    mkdirSync(join(dir, 'assets'));
    writeFileSync(
      join(dir, 'index.html'),
      '<script type="module" src="./assets/index.js"></script><link rel="stylesheet" href="./assets/index.css">',
    );
    writeFileSync(join(dir, 'assets/index.js'), 'console.log(1);');
    writeFileSync(join(dir, 'assets/index.css'), 'body{margin:0}');
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
test('artifact budget accepts a local static entry and reports sizes', () =>
  fixture((dir) => {
    const r = inspectArtifact(dir);
    assert.ok(r.entryJs.raw > 0);
    assert.ok(r.entryJs.gzip > 0);
    assert.equal(r.jsFiles, 1);
  }));
test('artifact check rejects oversized entry and lazy chunks', () =>
  fixture((dir) => {
    writeFileSync(join(dir, 'assets/index.js'), 'a'.repeat(330 * 1024));
    assert.throws(() => inspectArtifact(dir), /budget/);
    writeFileSync(join(dir, 'assets/index.js'), 'a');
    writeFileSync(join(dir, 'assets/lazy.js'), 'b'.repeat(225 * 1024));
    assert.throws(() => inspectArtifact(dir), /budget/);
  }));
test('artifact check rejects remote, missing and escaping entry references', () =>
  fixture((dir) => {
    for (const ref of [
      'https://example.test/app.js',
      './assets/missing.js',
      '../app.js',
      '/assets/index.js',
    ]) {
      writeFileSync(
        join(dir, 'index.html'),
        `<script type="module" src="${ref}"></script><link rel="stylesheet" href="./assets/index.css">`,
      );
      assert.throws(() => inspectArtifact(dir), /reference/);
    }
  }));
test('artifact check rejects env files and source maps', () =>
  fixture((dir) => {
    for (const name of ['.env.local', 'assets/index.js.map']) {
      const p = join(dir, name);
      writeFileSync(p, 'sensitive');
      assert.throws(() => inspectArtifact(dir), /Unexpected artifact/);
      rmSync(p);
    }
  }));
test('repository filename policy rejects tracked secrets and generated output but allows examples', () => {
  for (const name of [
    '.env',
    'config/.env.production.local',
    'dist/index.html',
    'dist-demo/index.html',
    'node_modules/a.js',
    'test-results/a.zip',
    'playwright-report/index.html',
  ])
    assert.equal(forbiddenTrackedPath(name), true, name);
  for (const name of ['.env.example', 'docs/development/PUBLIC_DEMO.md', 'src/core/config.ts'])
    assert.equal(forbiddenTrackedPath(name), false, name);
});

test('single-pass dashboard aggregation matches the existing reference on 10000 records', () => {
  const { summarizeUsers } = require('../.test-build/core/analytics.js');
  const records = Array.from({ length: 10000 }, (_, index) => ({
    role: index % 3 === 0 ? 'admin' : 'viewer',
    status: index % 4 === 0 ? 'inactive' : 'active',
  }));
  const active = records.filter((record) => record.status === 'active').length;
  assert.deepEqual(summarizeUsers(records), {
    total: records.length,
    active,
    inactive: records.length - active,
    administrators: records.filter((record) => record.role === 'admin').length,
    viewers: records.filter((record) => record.role === 'viewer').length,
  });
});
