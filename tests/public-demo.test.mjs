import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { resolveConfig, resolveDeploymentConfig } = require('../.test-build/core/config.js');
const { publicDemoStorage } = require('../.test-build/core/publicDemo.js');
const { createProviders } = require('../.test-build/core/providers/index.js');
const { DATA_KEY, SESSION_KEY } = require('../.test-build/core/demo.js');
const { translate } = require('../.test-build/core/i18n.js');
const memory = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
};
const cfg = () => resolveDeploymentConfig({}, 'public-demo');
function setup(tab = memory(), pathname = '/admin-core/') {
  const provider = createProviders(cfg(), {
    sessionStorage: () => tab,
    localStorage: () => {
      throw new Error('local storage must not be accessed');
    },
    origin: 'https://example.test',
    pathname,
    fetcher: () => {
      throw new Error('network must not be accessed');
    },
  });
  return { tab, provider };
}
const input = { name: 'Sample New', email: 'new@example.test', role: 'viewer', status: 'active' };
test('public build ignores all external deployment settings and enables the full catalog', () => {
  const config = resolveDeploymentConfig(
    {
      VITE_DATA_MODE: 'rest',
      VITE_APP_NAME: 'Other project',
      VITE_API_BASE_PATH: '/private',
      VITE_ENABLED_MODULES: 'bad',
      VITE_DEFAULT_LOCALE: 'ar',
      VITE_DEFAULT_THEME: 'light',
      VITE_DEFAULT_ACCENT: 'rose',
      VITE_ALLOW_ACCENT_CUSTOMIZATION: 'false',
    },
    'public-demo',
  );
  assert.equal(config.dataMode, 'demo');
  assert.equal(config.publicDemo, true);
  assert.equal(config.apiBasePath, '/api');
  assert.equal(config.name, 'AdminCore');
  assert.equal(config.locale, 'en');
  assert.equal(config.theme, 'dark');
  assert.equal(config.defaultAccent, 'indigo');
  assert.equal(config.allowAccentCustomization, true);
  assert.deepEqual(config.enabledModules, ['dashboard', 'users', 'activity', 'access', 'settings']);
  assert.deepEqual(config.unknownModules, []);
});
test('normal builds retain explicit deployment settings and are not public demo', () => {
  const env = { VITE_DATA_MODE: 'rest', VITE_APP_NAME: 'Other project' };
  assert.deepEqual(resolveDeploymentConfig(env, 'production'), resolveConfig(env));
  assert.equal(resolveDeploymentConfig(env, 'development').publicDemo, false);
});
test('public storage namespaces preserve ordinary keys and isolate deployment paths', () => {
  const tab = memory();
  tab.setItem(DATA_KEY, 'ordinary');
  tab.setItem(SESSION_KEY, 'viewer');
  const a = publicDemoStorage(tab, '/a/');
  const b = publicDemoStorage(tab, '/b/');
  a.setItem(DATA_KEY, 'public');
  assert.equal(b.getItem(DATA_KEY), null);
  assert.equal(publicDemoStorage(tab, '/a/index.html').getItem(DATA_KEY), 'public');
  a.removeItem(DATA_KEY);
  assert.equal(tab.getItem(DATA_KEY), 'ordinary');
  assert.equal(tab.getItem(SESSION_KEY), 'viewer');
});
test('public demo uses session storage only and reload restores records and role', async () => {
  const { tab, provider } = setup();
  await provider.auth.signInAs('admin');
  await provider.data.createUser(input);
  const reloaded = setup(tab).provider;
  assert.equal((await reloaded.auth.getSession()).role, 'admin');
  assert.equal((await reloaded.data.listUsers()).length, 13);
  assert.equal(tab.getItem(DATA_KEY), null);
});
test('independent tab and path have independent records and login', async () => {
  const a = setup();
  const b = setup();
  const c = setup(a.tab, '/other/');
  await a.provider.auth.signInAs('admin');
  await a.provider.data.createUser(input);
  for (const target of [b.provider, c.provider]) {
    assert.equal(await target.auth.getSession(), null);
    await target.auth.signInAs('admin');
    assert.equal((await target.data.listUsers()).length, 12);
  }
});
test('reset restores seed users and activity while retaining session and preferences', async () => {
  const { tab, provider } = setup();
  await provider.auth.signInAs('admin');
  await provider.data.createUser(input);
  const scoped = publicDemoStorage(tab, '/admin-core/');
  scoped.setItem('theme', 'light');
  tab.setItem(DATA_KEY, 'ordinary');
  await provider.resetSampleData();
  assert.equal((await provider.data.listUsers()).length, 12);
  assert.equal((await provider.data.listActivity()).length, 5);
  assert.equal((await provider.auth.getSession()).role, 'admin');
  assert.equal(scoped.getItem('theme'), 'light');
  assert.equal(tab.getItem(DATA_KEY), 'ordinary');
});
test('anonymous and viewer reset attempts fail closed', async () => {
  const { provider } = setup();
  await assert.rejects(provider.resetSampleData(), /forbidden/);
  await provider.auth.signInAs('viewer');
  await assert.rejects(provider.resetSampleData(), /forbidden/);
  assert.equal((await provider.data.listUsers()).length, 12);
});
test('normal demo has no public reset and contradictory public REST config fails closed', () => {
  const env = { sessionStorage: memory, localStorage: memory, origin: 'https://example.test' };
  assert.equal(createProviders(resolveConfig({}), env).resetSampleData, undefined);
  assert.throws(
    () => createProviders({ ...cfg(), dataMode: 'rest' }, env),
    /invalidProviderConfig/,
  );
});
test('public demo strings are available in both languages', () => {
  for (const key of [
    'publicDemoTitle',
    'publicDemoNotice',
    'resetDemoData',
    'resetDemoConfirm',
    'resetDemoDone',
  ]) {
    assert.ok(translate('en', key));
    assert.ok(translate('ar', key));
    assert.notEqual(translate('en', key), translate('ar', key));
  }
});
