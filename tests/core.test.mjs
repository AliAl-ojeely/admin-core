import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createDemoAuth, createDemoData } = require('../.test-build/core/demo.js');
const { can, validateUser } = require('../.test-build/core/model.js');
const { resolveConfig, isDemo, modules } = require('../.test-build/core/config.js');
const { translate, errorKey } = require('../.test-build/core/i18n.js');
function storage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
}
function setup() {
  const session = storage();
  const records = storage();
  const auth = createDemoAuth(session);
  let count = 0;
  return {
    auth,
    records,
    data: createDemoData(
      records,
      auth,
      () => new Date('2026-01-01T12:00:00Z'),
      () => `test-${++count}`,
    ),
  };
}
const input = {
  name: ' New Person ',
  email: 'NEW@EXAMPLE.TEST ',
  role: 'viewer',
  status: 'active',
};
test('config defaults to demo and rejects implicit real fallback', () => {
  assert.equal(isDemo(resolveConfig({})), true);
  assert.equal(isDemo(resolveConfig({ VITE_DATA_MODE: 'production' })), false);
});
test('config supports brand and locale overrides', () => {
  const config = resolveConfig({ VITE_APP_NAME: ' My Project ', VITE_DEFAULT_LOCALE: 'ar' });
  assert.equal(config.name, 'My Project');
  assert.equal(config.locale, 'ar');
  assert.equal(new Set(modules.map((item) => item.path)).size, modules.length);
});
test('anonymous permission checks fail closed', () => {
  assert.equal(can(null, 'users:read'), false);
});
test('viewer may read but not write', async () => {
  const { auth } = setup();
  const identity = await auth.signInAs('viewer');
  assert.equal(can(identity, 'users:read'), true);
  assert.equal(can(identity, 'users:write'), false);
});
test('admin has write permission', async () => {
  const { auth } = setup();
  assert.equal(can(await auth.signInAs('admin'), 'users:write'), true);
});
test('sign-in, session lookup and sign-out', async () => {
  const { auth } = setup();
  assert.equal(await auth.getSession(), null);
  await auth.signInAs('admin');
  assert.equal((await auth.getSession()).role, 'admin');
  await auth.signOut();
  assert.equal(await auth.getSession(), null);
});
test('invalid role is rejected', async () => {
  const { auth } = setup();
  await assert.rejects(auth.signInAs('root'), /invalidRole/);
});
test('anonymous users cannot access demo records', async () => {
  const { data } = setup();
  await assert.rejects(data.listUsers(), /forbidden/);
  await assert.rejects(data.listActivity(), /forbidden/);
});
test('seed data is consistent and persistent', async () => {
  const { auth, data } = setup();
  await auth.signInAs('viewer');
  const users = await data.listUsers();
  assert.equal(users.length, 12);
  assert.deepEqual(await data.listUsers(), users);
  assert.equal((await data.listActivity()).length, 5);
});
test('validation normalizes user name and email', () => {
  assert.deepEqual(validateUser(input), {
    ...input,
    name: 'New Person',
    email: 'new@example.test',
  });
});
test('validation rejects invalid inputs', () => {
  assert.throws(() => validateUser({ ...input, name: 'a' }), /invalidName/);
  assert.throws(() => validateUser({ ...input, email: 'bad' }), /invalidEmail/);
  assert.throws(() => validateUser({ ...input, role: 'root' }), /invalidUser/);
});
test('administrator can create, edit and delete a record', async () => {
  const { auth, data } = setup();
  await auth.signInAs('admin');
  const user = await data.createUser(input);
  assert.equal((await data.listUsers()).length, 13);
  const updated = await data.updateUser(user.id, { ...input, name: 'Updated Name' });
  assert.equal(updated.name, 'Updated Name');
  await data.deleteUser(user.id);
  assert.equal((await data.listUsers()).length, 12);
  assert.deepEqual(
    (await data.listActivity()).slice(0, 3).map((item) => item.action),
    ['deleted', 'updated', 'created'],
  );
});
test('duplicate email rejected without adding a record', async () => {
  const { auth, data } = setup();
  await auth.signInAs('admin');
  await data.createUser(input);
  await assert.rejects(data.createUser({ ...input, email: 'NEW@example.test' }), /duplicateEmail/);
  assert.equal((await data.listUsers()).length, 13);
});
test('viewer cannot invoke direct mutation methods', async () => {
  const { auth, data } = setup();
  await auth.signInAs('viewer');
  await assert.rejects(data.createUser(input), /forbidden/);
  await assert.rejects(data.updateUser('sample-1', input), /forbidden/);
  await assert.rejects(data.deleteUser('sample-1'), /forbidden/);
});
test('missing record rejects update and deletion', async () => {
  const { auth, data } = setup();
  await auth.signInAs('admin');
  await assert.rejects(data.updateUser('none', input), /notFound/);
  await assert.rejects(data.deleteUser('none'), /notFound/);
});
test('locale keys and error normalization', () => {
  assert.equal(translate('en', 'users'), 'Users');
  assert.equal(translate('ar', 'users'), 'المستخدمون');
  assert.equal(errorKey(new Error('duplicateEmail')), 'duplicateEmail');
  assert.equal(errorKey(new Error('unknown')), 'genericError');
});
