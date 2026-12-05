'use strict';

/**
 * 放行单的九个勾必须有断言：勾是给评委看"这张纸不是装饰"的地方，
 * 一个勾只要读不到字段就必须勾不上——宁可 0/9，不许 9/9 是画出来的。
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { IDS, releaseOf } = require('../src/engine/release');

const good = (n = 2) =>
  Array.from({ length: n }, (_, i) => ({
    issueKey: `A-${i}`,
    authority: {
      verdict: 'current',
      ownerName: 'Ann Lee',
      url: 'https://x.atlassian.net/wiki/spaces/A/pages/1',
      lastConfirmAt: '2026-11-01T00:00:00.000Z',
    },
  }));

const cleanScan = { capped: false, hasMore: false, degraded: false };

test('九条勾，顺序固定，全过才允许放行', () => {
  const r = releaseOf({ items: good(), scan: cleanScan, itemCount: 2, countedCount: 2, unknownCount: 0 });
  assert.deepEqual(
    r.checks.map((c) => c.id),
    [...IDS],
  );
  assert.equal(r.total, 9);
  assert.equal(r.passed, 9);
  assert.equal(r.canRelease, true);
});

test('缺记录就勾不上，并说清楚几条没过', () => {
  const items = [
    ...good(1),
    { issueKey: 'A-9', authority: { verdict: 'missing' } },
    { issueKey: 'A-8', authority: { verdict: 'unknown' } },
  ];
  const r = releaseOf({ items, scan: cleanScan, itemCount: 3, countedCount: 1, unknownCount: 1 });
  const get = (id) => r.checks.find((c) => c.id === id);
  assert.equal(get('record').ok, false);
  assert.equal(get('record').n, 2, '两条没有读到的记录');
  assert.equal(get('known').ok, false);
  assert.equal(get('owner').ok, true, '人名只对读到的记录要求');
  assert.equal(r.canRelease, false);
});

test('扫描被截断、降级，或根本没有扫描信息，scan 都不许打勾', () => {
  const pick = (scan) => releaseOf({ items: good(), scan }).checks.find((c) => c.id === 'scan');
  assert.equal(pick(cleanScan).ok, true);
  assert.equal(pick({ ...cleanScan, capped: true }).ok, false);
  assert.equal(pick({ ...cleanScan, hasMore: true }).ok, false);
  assert.equal(pick({ ...cleanScan, degraded: true }).ok, false);
  assert.equal(pick(null).ok, false, '没扫描信息就不许说"没被截断"');
});

test('过期挡 current，矛盾挡 uncontested，缺确认日挡 dated', () => {
  const items = [
    { authority: { verdict: 'stale', ownerName: 'A', url: 'u', lastConfirmAt: 'x' } },
    { authority: { verdict: 'contested', ownerName: 'B', url: 'u', lastConfirmAt: 'x' } },
    { authority: { verdict: 'current', ownerName: 'C', url: 'u' } },
  ];
  const r = releaseOf({ items, scan: cleanScan, itemCount: 3, countedCount: 3, unknownCount: 0 });
  const get = (id) => r.checks.find((c) => c.id === id);
  assert.equal(get('current').ok, false);
  assert.equal(get('current').n, 1);
  assert.equal(get('uncontested').ok, false);
  assert.equal(get('dated').ok, false);
  assert.equal(get('dated').n, 1);
});

test('计分没覆盖全部条目就勾不上 coverage', () => {
  const r = releaseOf({ items: good(3), scan: cleanScan, itemCount: 3, countedCount: 2, unknownCount: 0 });
  assert.equal(r.checks.find((c) => c.id === 'coverage').ok, false);
  assert.equal(r.checks.find((c) => c.id === 'coverage').n, 1);
});