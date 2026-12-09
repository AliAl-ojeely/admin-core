import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const {
  widgetCatalog,
  defaultLayout,
  normalizeLayout,
  setWidgetVisible,
  visibleWidgets,
  moveWidget,
  shiftWidget,
  layoutStorageKey,
  readWidgetLayout,
  saveWidgetLayout,
} = require('../.test-build/core/widgets/layout.js');
const { translate } = require('../.test-build/core/i18n.js');
const expected = ['total', 'active', 'inactive', 'administrators', 'joined', 'roles', 'activity'];
const storage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
};
test('default layout includes all seven widgets with unique IDs and valid spans', () => {
  assert.deepEqual(visibleWidgets(defaultLayout()), expected);
  assert.deepEqual(
    widgetCatalog.map((item) => item.id),
    expected,
  );
  assert.deepEqual(
    widgetCatalog.map((item) => item.span),
    ['stat', 'stat', 'stat', 'stat', 'wide', 'narrow', 'full'],
  );
});
test('default layout returns independent arrays', () => {
  const a = defaultLayout();
  a.order.pop();
  a.hidden.push('roles');
  assert.deepEqual(defaultLayout(), { version: 1, order: expected, hidden: [] });
});
test('malformed and unsupported layouts fall back to safe defaults', () => {
  for (const value of [null, 0, [], 'bad', {}, { version: 2 }, { version: '1' }])
    assert.deepEqual(normalizeLayout(value), defaultLayout());
});
test('stored layout removes unknown and duplicate IDs and appends newly registered widgets', () => {
  assert.deepEqual(
    normalizeLayout({
      version: 1,
      order: ['roles', 'roles', 'other', 'total', null],
      hidden: ['joined', 'joined', 'constructor', false],
    }),
    {
      version: 1,
      order: ['roles', 'total', 'active', 'inactive', 'administrators', 'joined', 'activity'],
      hidden: ['joined'],
    },
  );
});
test('invalid order and hidden fields are normalized without throwing', () => {
  assert.deepEqual(
    normalizeLayout({ version: 1, order: 'roles', hidden: { roles: true } }),
    defaultLayout(),
  );
});
test('hide and restore a widget does not modify the original or discard its order', () => {
  const a = defaultLayout();
  const b = setWidgetVisible(a, 'roles', false);
  assert.deepEqual(a.hidden, []);
  assert.deepEqual(
    visibleWidgets(b),
    expected.filter((id) => id !== 'roles'),
  );
  assert.deepEqual(setWidgetVisible(b, 'roles', true), a);
});
test('all widgets may be hidden and defaults can recover the layout', () => {
  let value = defaultLayout();
  for (const id of expected) value = setWidgetVisible(value, id, false);
  assert.deepEqual(visibleWidgets(value), []);
  assert.deepEqual(visibleWidgets(defaultLayout()), expected);
});
test('drag reorders both forwards and backwards without mutating input', () => {
  const base = defaultLayout();
  const moved = moveWidget(base, 'roles', 'total');
  assert.deepEqual(moved.order, [
    'roles',
    'total',
    'active',
    'inactive',
    'administrators',
    'joined',
    'activity',
  ]);
  assert.deepEqual(moveWidget(moved, 'roles', 'joined').order, expected);
  assert.deepEqual(base.order, expected);
});
test('keyboard ordering handles first and last boundaries and hidden entries', () => {
  const base = setWidgetVisible(defaultLayout(), 'active', false);
  assert.deepEqual(shiftWidget(base, 'total', -1), base);
  assert.deepEqual(shiftWidget(base, 'activity', 1), base);
  const moved = shiftWidget(base, 'inactive', -1);
  assert.deepEqual(moved.order, [
    'total',
    'inactive',
    'active',
    'administrators',
    'joined',
    'roles',
    'activity',
  ]);
  assert.deepEqual(moved.hidden, ['active']);
});
test('invalid move or visibility input does not introduce a widget', () => {
  const base = defaultLayout();
  assert.deepEqual(moveWidget(base, 'unknown', 'roles'), base);
  assert.deepEqual(moveWidget(base, 'roles', 'unknown'), base);
  assert.deepEqual(moveWidget(base, 'roles', 'roles'), base);
  assert.deepEqual(setWidgetVisible(base, 'unknown', false), base);
});
test('stored preferences are isolated by account, provider, app name and REST path', () => {
  const keys = [
    layoutStorageKey('demo', 'a', 'GA', '/api'),
    layoutStorageKey('demo', 'b', 'GA', '/api'),
    layoutStorageKey('rest', 'a', 'GA', '/api'),
    layoutStorageKey('rest', 'a', 'GA', '/v2'),
    layoutStorageKey('demo', 'a', 'Different', '/api'),
  ];
  assert.equal(new Set(keys).size, keys.length);
  const s = storage();
  assert.ok(saveWidgetLayout(() => s, keys[0], setWidgetVisible(defaultLayout(), 'roles', false)));
  assert.deepEqual(readWidgetLayout(() => s, keys[0]).hidden, ['roles']);
  for (const key of keys.slice(1))
    assert.deepEqual(
      readWidgetLayout(() => s, key),
      defaultLayout(),
    );
});
test('storage access and corrupt JSON fail safely and failed writes return false', () => {
  const bad = () => {
    throw new Error('blocked');
  };
  assert.deepEqual(readWidgetLayout(bad, 'key'), defaultLayout());
  assert.equal(saveWidgetLayout(bad, 'key', defaultLayout()), false);
  const s = storage();
  s.setItem('key', 'not json');
  assert.deepEqual(
    readWidgetLayout(() => s, 'key'),
    defaultLayout(),
  );
});
test('all widget controls and titles have Arabic and English translations', () => {
  for (const key of [
    ...widgetCatalog.map((item) => item.title),
    'customizeDashboard',
    'widgetEditorHint',
    'resetWidgetLayout',
    'moveWidgetEarlier',
    'moveWidgetLater',
    'saveWidgetLayout',
    'widgetSaveFailed',
    'dragWidgetHint',
    'noVisibleWidgets',
    'noVisibleWidgetsDesc',
  ]) {
    assert.ok(translate('en', key), key);
    assert.ok(translate('ar', key), key);
    assert.notEqual(translate('en', key), translate('ar', key), key);
  }
});
