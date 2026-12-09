import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const {
  defineModules,
  modules,
  parseEnabledModules,
  moduleAccess,
  accessibleModules,
  homePath,
  moduleForPath,
} = require('../.test-build/core/modules/registry.js');
const { resolveConfig } = require('../.test-build/core/config.js');
const { can, roleCan } = require('../.test-build/core/model.js');
const { translate } = require('../.test-build/core/i18n.js');
const admin = { id: 'a', name: 'Admin', email: 'a@example.test', role: 'admin' };
const viewer = { ...admin, role: 'viewer' };
const scope = (identity = admin, enabled = modules.map((m) => m.id), mode = 'demo') => ({
  identity,
  enabled,
  mode,
});
const item = (id) => modules.find((module) => module.id === id);
const example = {
  id: 'test',
  path: '/example',
  label: 'users',
  permission: 'users:read',
  defaultEnabled: true,
};

test('default modules preserve existing pages and add activity, but not opt-in access overview', () => {
  const expected = ['dashboard', 'users', 'activity', 'settings'];
  assert.deepEqual(parseEnabledModules(undefined).enabled, expected);
  assert.deepEqual(parseEnabledModules(' * ').enabled, expected);
  assert.deepEqual(resolveConfig({}).enabledModules, expected);
});
test('explicit module selection removes duplicates and follows registry order', () => {
  assert.deepEqual(parseEnabledModules('settings, users,settings,access').enabled, [
    'users',
    'access',
    'settings',
  ]);
  assert.deepEqual(resolveConfig({ VITE_ENABLED_MODULES: 'activity' }).enabledModules, [
    'activity',
  ]);
});
test('explicit blank configuration enables no modules', () => {
  assert.deepEqual(parseEnabledModules('  ').enabled, []);
  assert.deepEqual(parseEnabledModules(' , , ').unknown, []);
  assert.deepEqual(resolveConfig({ VITE_ENABLED_MODULES: '' }).enabledModules, []);
});
test('unknown module IDs fail closed without silently enabling defaults', () => {
  assert.deepEqual(parseEnabledModules('users, missing,missing'), {
    enabled: [],
    unknown: ['missing'],
  });
  assert.deepEqual(resolveConfig({ VITE_ENABLED_MODULES: 'USERS' }).unknownModules, ['USERS']);
  assert.deepEqual(parseEnabledModules('*,activity').enabled, []);
});
test('registry rejects duplicate IDs and paths', () => {
  assert.throws(
    () => defineModules([example, { ...example, path: '/other' }]),
    /duplicate module id/,
  );
  assert.throws(
    () => defineModules([example, { ...example, id: 'other' }]),
    /duplicate module path/,
  );
});
test('registry rejects reserved, dynamic, noncanonical and malformed routes', () => {
  for (const path of [
    '/login',
    '/login/help',
    '/Users',
    '/users/',
    '/users/:id',
    'users',
    '/x/*',
    '//x',
    '/x/../y',
  ])
    assert.throws(() => defineModules([{ ...example, path }]), /module path/);
  for (const id of ['', 'UPPER', 'a/b', 'a b'])
    assert.throws(() => defineModules([{ ...example, id }]), /module id/);
});
test('registry rejects invalid permission and provider metadata', () => {
  assert.throws(() => defineModules([{ ...example, permission: 'root' }]), /module policy/);
  assert.throws(() => defineModules([{ ...example, modes: [] }]), /provider modes/);
  assert.throws(() => defineModules([{ ...example, modes: ['other'] }]), /provider modes/);
});
test('valid nested static routes are allowed and paths resolve with trailing slash', () => {
  const nested = { ...example, path: '/catalog/products' };
  const catalog = defineModules([nested]);
  assert.equal(moduleForPath(catalog, '/catalog/products/'), nested);
  assert.equal(moduleForPath(catalog, '/catalog/Products'), undefined);
  assert.equal(moduleForPath(modules, '/'), item('dashboard'));
});
test('disabled modules are inaccessible even for administrators', () => {
  assert.equal(moduleAccess(item('users'), scope(admin, ['settings'])), 'disabled');
  assert.equal(moduleAccess(item('users'), scope(admin)), 'allowed');
});
test('enabled modules enforce their permissions in both provider modes', () => {
  for (const mode of ['demo', 'rest']) {
    assert.equal(moduleAccess(item('access'), scope(viewer, ['access'], mode)), 'forbidden');
    assert.equal(moduleAccess(item('access'), scope(admin, ['access'], mode)), 'allowed');
    assert.equal(moduleAccess(item('activity'), scope(null, ['activity'], mode)), 'forbidden');
  }
});
test('provider-limited modules are hidden outside their declared mode', () => {
  const demoOnly = { ...example, modes: ['demo'] };
  assert.equal(moduleAccess(demoOnly, scope(admin, ['test'], 'demo')), 'allowed');
  assert.equal(moduleAccess(demoOnly, scope(admin, ['test'], 'rest')), 'disabled');
});
test('navigation and home share the same module-access policy', () => {
  assert.deepEqual(
    accessibleModules(modules, scope(viewer)).map((m) => m.id),
    ['dashboard', 'users', 'activity', 'settings'],
  );
  assert.equal(homePath(modules, scope(admin)), '/');
  assert.equal(homePath(modules, scope(viewer, ['access', 'settings'])), '/settings');
  assert.equal(homePath(modules, scope(admin, ['activity', 'settings'])), '/activity');
  assert.equal(homePath(modules, scope(viewer, ['access'])), null);
  assert.equal(homePath(modules, scope(admin, [])), null);
  assert.equal(homePath(modules, scope(null)), null);
});
test('invalid runtime roles including inherited keys cannot grant permission', () => {
  for (const role of ['root', 'constructor', '__proto__', 'toString']) {
    assert.equal(roleCan(role, 'users:write'), false);
    assert.equal(can({ ...admin, role }, 'users:write'), false);
  }
  assert.equal(roleCan('viewer', 'users:write'), false);
  assert.equal(roleCan('admin', 'users:write'), true);
});
test('all module navigation and new module-specific messages exist in both languages', () => {
  for (const key of [
    ...modules.map((m) => m.label),
    'activitySubject',
    'activityAction',
    'activityTime',
    'allActivityActions',
    'searchActivity',
    'refreshActivity',
    'viewAllActivity',
    'accessOverviewDesc',
    'permission',
    'permissionAllowed',
    'permissionDenied',
    'permissionDashboardRead',
    'permissionUsersRead',
    'permissionUsersWrite',
    'permissionSettingsRead',
    'workspaceHome',
    'noModules',
    'noModulesDesc',
    'invalidModules',
    'invalidModulesDesc',
  ]) {
    assert.ok(translate('en', key), key);
    assert.ok(translate('ar', key), key);
    assert.notEqual(translate('en', key), translate('ar', key), key);
  }
});
