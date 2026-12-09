import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const {
  sortRows,
  paginate,
  toggleIds,
  selectedRows,
  matchesText,
  filterRows,
  csvCell,
  toCsv,
} = require('../.test-build/core/table/engine.js');
const { translate } = require('../.test-build/core/i18n.js');
const rows = [
  { id: 'a', name: 'Item 10', score: 4 },
  { id: 'b', name: 'Item 2', score: 12 },
  { id: 'c', name: 'Item 1', score: 4 },
];
test('text sorting is numeric-aware, stable and does not mutate input', () => {
  assert.deepEqual(
    sortRows(rows, (r) => r.name, 'asc', 'en').map((r) => r.id),
    ['c', 'b', 'a'],
  );
  assert.deepEqual(
    sortRows(rows, (r) => r.name, 'desc', 'en').map((r) => r.id),
    ['a', 'b', 'c'],
  );
  assert.deepEqual(
    rows.map((r) => r.id),
    ['a', 'b', 'c'],
  );
});
test('numeric sorting preserves tie ordering', () => {
  assert.deepEqual(
    sortRows(rows, (r) => r.score, 'asc', 'en').map((r) => r.id),
    ['a', 'c', 'b'],
  );
  assert.deepEqual(
    sortRows(rows, (r) => r.score, 'desc', 'en').map((r) => r.id),
    ['b', 'a', 'c'],
  );
});
test('localized sorting uses the selected locale', () => {
  const arabic = ['ز', 'أ', 'ب'];
  const expected = [...arabic].sort(
    new Intl.Collator('ar', { numeric: true, sensitivity: 'base' }).compare,
  );
  assert.deepEqual(
    sortRows(arabic, (r) => r, 'asc', 'ar'),
    expected,
  );
});
test('pagination clamps page after deletion and splits rows correctly', () => {
  assert.deepEqual(paginate(rows, 99, 2), { pages: 2, current: 2, rows: [rows[2]] });
  assert.deepEqual(paginate(rows, -1, 2), { pages: 2, current: 1, rows: rows.slice(0, 2) });
});
test('empty pagination and invalid page inputs have defined behavior', () => {
  assert.deepEqual(paginate([], 9, 8), { pages: 1, current: 1, rows: [] });
  assert.equal(paginate(rows, NaN, 2).current, 1);
  for (const size of [0, -1, 1.5, Infinity])
    assert.throws(() => paginate(rows, 1, size), RangeError);
});
test('cross-page selection retains other page IDs and does not mutate inputs', () => {
  const first = new Set(['a']);
  const second = toggleIds(first, ['b', 'c'], true);
  assert.deepEqual([...first], ['a']);
  assert.deepEqual([...second], ['a', 'b', 'c']);
  assert.deepEqual([...toggleIds(second, ['b', 'c'], false)], ['a']);
});
test('selection only exports matching current records, not stale IDs', () => {
  assert.deepEqual(
    selectedRows([rows[2], rows[0]], new Set(['c', 'missing']), (r) => r.id),
    [rows[2]],
  );
});
test('search trims input and matches case-insensitively across provided fields', () => {
  assert.equal(matchesText('  ITEM 2  ', rows[1].name, 'mail@example.test'), true);
  assert.equal(matchesText('EXAMPLE', 'name', 'mail@example.test'), true);
  assert.equal(matchesText('not found', 'name', 'mail@example.test'), false);
  assert.equal(matchesText('  ', 'name'), true);
});
test('filters combine search and field values and support all', () => {
  const field = { selected: '4', value: (r) => String(r.score) };
  assert.deepEqual(
    filterRows(rows, 'Item 1', (r) => [r.name], [field]).map((r) => r.id),
    ['a', 'c'],
  );
  assert.deepEqual(
    filterRows(rows, 'Item 2', (r) => [r.name], [field]),
    [],
  );
  assert.deepEqual(
    filterRows(rows, '', (r) => [r.name], [{ ...field, selected: 'all' }]),
    rows,
  );
});
test('CSV handles commas, quotes, newlines and Unicode', () => {
  assert.equal(csvCell('أحمد, "علي"\nمحمد'), '"أحمد, ""علي""\nمحمد"');
  assert.equal(csvCell(-5), '"-5"');
});
test('CSV neutralizes text formula prefixes and leading controls', () => {
  for (const text of [
    '=1+1',
    '+cmd',
    '-1',
    '@SUM(1)',
    ' \t=1',
    '\rtest',
    '\tfoo',
    '＝1',
    '\u0000@test',
  ])
    assert.ok(csvCell(text).startsWith('"\''), text);
  assert.equal(csvCell('normal@example.test'), '"normal@example.test"');
});
test('CSV exports specified column order with UTF-8 BOM and CRLF', () => {
  assert.equal(
    toCsv(rows.slice(0, 1), [
      { label: 'Score', value: (r) => r.score },
      { label: 'Name', value: (r) => r.name },
    ]),
    '\ufeff"Score","Name"\r\n"4","Item 10"\r\n',
  );
});
test('all table controls have Arabic and English translations', () => {
  for (const key of [
    'columns',
    'exportCsv',
    'csvExportScope',
    'clearFilters',
    'selectedRows',
    'clearSelection',
    'exportSelectedHint',
    'selectPage',
    'selectRow',
    'sortBy',
    'rowsPerPage',
  ]) {
    assert.ok(translate('en', key));
    assert.ok(translate('ar', key));
    assert.notEqual(translate('en', key), translate('ar', key));
  }
});
