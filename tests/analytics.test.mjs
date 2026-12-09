import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { summarizeUsers, groupUsersByJoinDate } = require('../.test-build/core/analytics.js');
const { APP_VERSION } = require('../.test-build/core/version.js');
const { translate } = require('../.test-build/core/i18n.js');

const now = new Date(2026, 11, 9, 12, 30);
const record = (daysAgo, hour = 10) => {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour);
  return { createdAt: date.toISOString() };
};
const sum = (buckets) => buckets.reduce((total, bucket) => total + bucket.count, 0);

test('dashboard counts are derived from current user status and roles', () => {
  assert.deepEqual(
    summarizeUsers([
      { status: 'active', role: 'admin' },
      { status: 'inactive', role: 'viewer' },
      { status: 'active', role: 'viewer' },
    ]),
    { total: 3, active: 2, inactive: 1, administrators: 1, viewers: 2 },
  );
});
test('empty user collection returns zero metrics', () => {
  assert.deepEqual(summarizeUsers([]), {
    total: 0,
    active: 0,
    inactive: 0,
    administrators: 0,
    viewers: 0,
  });
});
test('seven local days include today and exclude the eighth day', () => {
  const buckets = groupUsersByJoinDate(
    [record(0), record(6), record(7), record(1), record(1)],
    7,
    now,
  );
  assert.deepEqual(
    buckets.map((b) => b.count),
    [1, 0, 0, 0, 0, 2, 1],
  );
  assert.equal(buckets[0].date.getDate(), 3);
  assert.equal(buckets[6].date.getDate(), 9);
});
test('30-day range includes older records and excludes day 31', () => {
  assert.equal(
    sum(groupUsersByJoinDate([record(0), record(10), record(29), record(30)], 30, now)),
    3,
  );
});
test('future, invalid dates and empty inputs are excluded', () => {
  assert.equal(
    sum(groupUsersByJoinDate([record(-1), record(0, 20), { createdAt: 'invalid' }], 7, now)),
    0,
  );
  assert.equal(sum(groupUsersByJoinDate([], 30, now)), 0);
});
test('daily buckets use calendar-day boundaries over month and DST changes', () => {
  const march = new Date(2026, 2, 10, 12);
  const buckets = groupUsersByJoinDate(
    [{ createdAt: new Date(2026, 2, 8, 23, 59).toISOString() }],
    7,
    march,
  );
  assert.deepEqual(
    buckets.map((b) => b.date.getDate()),
    [4, 5, 6, 7, 8, 9, 10],
  );
  assert.deepEqual(
    buckets.map((b) => b.count),
    [0, 0, 0, 0, 1, 0, 0],
  );
  const crossingMonth = groupUsersByJoinDate([], 7, new Date(2026, 0, 2, 12));
  assert.equal(crossingMonth[0].date.getMonth(), 11);
  assert.equal(crossingMonth[0].date.getFullYear(), 2025);
});
test('new chart and sidebar labels exist in both languages', () => {
  for (const key of [
    'joinedAccounts',
    'currentAccountsInPeriod',
    'dateRange',
    'last7Days',
    'last30Days',
    'viewChartData',
    'collapseSidebar',
    'expandSidebar',
  ]) {
    assert.ok(translate('en', key));
    assert.ok(translate('ar', key));
    assert.notEqual(translate('en', key), translate('ar', key));
  }
  assert.equal(APP_VERSION, require('../package.json').version);
});
