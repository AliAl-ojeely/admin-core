import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const {
  accentIds,
  accentPalettes,
  accentTokens,
  isAccent,
  resolveAccent,
  accentStorageKey,
  readAccent,
  saveAccent,
} = require('../.test-build/core/branding/palette.js');
const {
  brandName,
  brandShortName,
  logoPath,
  publicAsset,
  defaultTheme,
} = require('../.test-build/core/branding/identity.js');
const { resolveConfig } = require('../.test-build/core/config.js');
const { translate } = require('../.test-build/core/i18n.js');
function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}
function luminance(hex) {
  const values = hex
    .slice(1)
    .match(/.{2}/g)
    .map((x) => parseInt(x, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}
function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
test('default branding retains prior identity, theme and indigo colors', () => {
  const c = resolveConfig({});
  assert.equal(c.name, 'AdminCore');
  assert.equal(c.shortName, 'AC');
  assert.equal(c.logoPath, null);
  assert.equal(c.theme, 'system');
  assert.equal(c.defaultAccent, 'indigo');
  assert.equal(c.allowAccentCustomization, true);
  assert.equal(accentTokens('indigo', 'dark')['--accent'], '#a79bff');
});
test('deployment branding accepts name, short name, logo, theme, accent and lock', () => {
  const c = resolveConfig({
    VITE_APP_NAME: ' Atlas Operations ',
    VITE_APP_SHORT_NAME: 'ao',
    VITE_APP_LOGO: 'branding/logo.webp',
    VITE_DEFAULT_THEME: 'dark',
    VITE_DEFAULT_ACCENT: 'teal',
    VITE_ALLOW_ACCENT_CUSTOMIZATION: 'false',
  });
  assert.equal(c.name, 'Atlas Operations');
  assert.equal(c.shortName, 'AO');
  assert.equal(c.logoPath, 'branding/logo.webp');
  assert.equal(c.theme, 'dark');
  assert.equal(c.defaultAccent, 'teal');
  assert.equal(c.allowAccentCustomization, false);
});
test('brand labels are bounded, Unicode-aware and recover from malformed input', () => {
  assert.equal(brandName('  لوحة الإدارة  '), 'لوحة الإدارة');
  assert.equal(brandName('x'.repeat(81)), 'AdminCore');
  assert.equal(brandName('A\nB'), 'AdminCore');
  assert.equal(brandShortName(undefined, 'Atlas Operations'), 'AO');
  assert.equal(brandShortName('لو', 'Atlas Operations'), 'لو');
  assert.equal(brandShortName('too long', '!!!'), 'AC');
});
test('logo accepts public relative image paths and rejects URL, traversal and unsupported types', () => {
  for (const p of ['logo.svg', 'branding/my-logo.png', 'LOGO.JPG', 'brand/icon.ico', 'photo.webp'])
    assert.equal(logoPath(p), p);
  for (const p of [
    'https://example.test/logo.svg',
    '//example.test/logo.svg',
    '/logo.svg',
    '../logo.svg',
    'a/../logo.svg',
    'a\\b.png',
    'logo.svg?x=1',
    'logo.svg#id',
    '%2e%2e/logo.svg',
    'data:image/svg+xml,x',
    'file.html',
    'logo.js',
    'a//b.png',
  ])
    assert.equal(logoPath(p), null);
});
test('public image paths support root, deployment subpaths and Vite relative base', () => {
  assert.equal(publicAsset('/', 'logo.svg'), '/logo.svg');
  assert.equal(publicAsset('/dashboard/', 'brand/logo.png'), '/dashboard/brand/logo.png');
  assert.equal(publicAsset('./', 'logo.svg'), './logo.svg');
  assert.equal(publicAsset('/dashboard', 'logo.svg'), '/dashboard/logo.svg');
});
test('unsupported themes, accents and inherited property names safely fall back', () => {
  for (const v of [null, undefined, '__proto__', 'constructor', 'toString', 'red', '<style>']) {
    assert.equal(isAccent(v), false);
    assert.equal(resolveAccent(v, 'blue'), 'blue');
  }
  assert.equal(defaultTheme('dark'), 'dark');
  assert.equal(defaultTheme('broken'), 'system');
  assert.equal(
    resolveConfig({ VITE_DEFAULT_ACCENT: 'broken', VITE_DEFAULT_THEME: 'x' }).defaultAccent,
    'indigo',
  );
});
test('all six palettes provide valid hex colors and accessible text/button contrast in both themes', () => {
  assert.equal(accentIds.length, 6);
  for (const id of accentIds)
    for (const mode of ['light', 'dark']) {
      const p = accentPalettes[id][mode];
      for (const color of Object.values(p)) assert.match(color, /^#[0-9a-f]{6}$/i);
      const foreground = mode === 'dark' ? '#111111' : '#ffffff';
      assert.ok(contrast(foreground, p.primary) >= 4.5, `${id} ${mode} primary`);
      assert.ok(contrast(foreground, p.hover) >= 4.5, `${id} ${mode} hover`);
      assert.ok(contrast(p.text, p.soft) >= 4.5, `${id} ${mode} selected`);
      assert.notEqual(p.primary, p.secondary);
    }
});
test('palette token output matches chart colors without altering black or neutral surfaces', () => {
  for (const id of accentIds)
    for (const mode of ['light', 'dark']) {
      const tokens = accentTokens(id, mode);
      assert.equal(tokens['--accent'], accentPalettes[id][mode].primary);
      assert.equal(tokens['--chart-secondary'], accentPalettes[id][mode].secondary);
      assert.equal(tokens['--brand-bg'], accentPalettes[id].light.primary);
      assert.deepEqual(
        Object.keys(tokens).sort(),
        [
          '--accent',
          '--accent-hover',
          '--accent-soft',
          '--accent-text',
          '--brand-bg',
          '--chart-secondary',
        ].sort(),
      );
    }
});
test('accent persistence is scoped by deployment name and provider, not by mutable user records', () => {
  const s = storage();
  const a = accentStorageKey('A', 'demo', '/api'),
    b = accentStorageKey('B', 'demo', '/api'),
    r = accentStorageKey('A', 'rest', '/api'),
    r2 = accentStorageKey('A', 'rest', '/v2');
  assert.equal(new Set([a, b, r, r2]).size, 4);
  assert.equal(a, accentStorageKey('A', 'demo', '/different'));
  assert.equal(
    saveAccent(() => s, a, 'rose'),
    true,
  );
  assert.equal(
    readAccent(() => s, a, 'indigo', true),
    'rose',
  );
  assert.equal(
    readAccent(() => s, b, 'indigo', true),
    'indigo',
  );
  assert.equal(
    readAccent(() => s, r, 'teal', true),
    'teal',
  );
});
test('reset removes the local override, and deployment lock ignores stored preferences', () => {
  const s = storage();
  saveAccent(() => s, 'key', 'blue');
  assert.equal(
    readAccent(() => s, 'key', 'teal', false),
    'teal',
  );
  assert.equal(
    saveAccent(() => s, 'key', null),
    true,
  );
  assert.equal(s.getItem('key'), null);
  assert.equal(
    readAccent(() => s, 'key', 'emerald', true),
    'emerald',
  );
});
test('corrupt preference, forbidden storage and invalid writes are safe', () => {
  const s = storage();
  s.setItem('key', 'constructor');
  assert.equal(
    readAccent(() => s, 'key', 'rose', true),
    'rose',
  );
  assert.equal(
    saveAccent(() => s, 'key', 'not-an-accent'),
    false,
  );
  const blocked = () => {
    throw Error('blocked');
  };
  assert.equal(readAccent(blocked, 'key', 'blue', true), 'blue');
  assert.equal(saveAccent(blocked, 'key', 'blue'), false);
  assert.equal(saveAccent(blocked, 'key', null), false);
});
test('branding controls and six colors are available in Arabic and English', () => {
  for (const key of [
    ...accentIds,
    'brandingTitle',
    'accentColor',
    'resetAccent',
    'accentLocked',
    'accentStorageFailed',
  ]) {
    assert.ok(translate('en', key));
    assert.ok(translate('ar', key));
    assert.notEqual(translate('en', key), translate('ar', key));
  }
});
