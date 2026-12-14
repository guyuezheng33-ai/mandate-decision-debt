'use strict';

/**
 * 站点台账：一张榜的四条硬规则。
 *
 * 这些错都能在本地"看起来对"，到真站点才出事：
 *   - 判不了的项目混进平均值，整张榜的分数就被拉低了；
 *   - 请求失败的项目显示成 0 债，读的人以为它最干净；
 *   - 只扫了 6 个项目却印"站点 6 个项目"，把下界说成全量；
 *   - 两次刷新顺序不同，读的人以为数据在变。
 */

const test = require('node:test');
const assert = require('node:assert');

const { rankRows, ledgerBounds, worstOf, rowOf, capCount } = require('../src/engine/ledger');
const { createActions } = require('../src/resolvers/action');

const row = (projectKey, debt, extra = {}) => ({ ok: true, projectKey, debt, ...extra });

test('ledger：有分的按债降序，判不了的与失败的分列其后', () => {
  const ranked = rankRows([
    row('A', 12),
    { ok: true, projectKey: 'B', debt: null },
    { ok: false, projectKey: 'C', code: 'E_PARTIAL' },
    row('D', 40),
  ]);
  assert.deepStrictEqual(ranked.map((r) => r.projectKey), ['D', 'A', 'B', 'C']);
});

test('ledger：同分按 key 排，两次刷新顺序一致', () => {
  const once = rankRows([row('ZZ', 9), row('AA', 9)]).map((r) => r.projectKey);
  const twice = rankRows([row('AA', 9), row('ZZ', 9)]).map((r) => r.projectKey);
  assert.deepStrictEqual(once, ['AA', 'ZZ']);
  assert.deepStrictEqual(twice, once);
});

test('ledger：债都是 0 时，榜按"待补记录条数"排——否则整张榜读不出谁压着最多没上纸的工作', () => {
  const light = row('AAA', 0, { counts: { total: 8, file: 0 } });
  const heavy = row('ZZZ', 0, { counts: { total: 8, file: 5 } });
  // 债更高仍然优先，待补条数只在债相同时起作用
  const debt = row('MID', 12, { counts: { total: 8, file: 0 } });
  assert.deepStrictEqual(rankRows([light, heavy]).map((r) => r.projectKey), ['ZZZ', 'AAA']);
  assert.deepStrictEqual(rankRows([light, heavy, debt]).map((r) => r.projectKey), ['MID', 'ZZZ', 'AAA']);
  // 缺 counts 的行不许当成有 5 条待补：没有就是 0，排在同债的最后
  assert.deepStrictEqual(rankRows([row('BBB', 0), heavy]).map((r) => r.projectKey), ['ZZZ', 'BBB']);
});

test('ledger：请求失败的行不算"扫到了"，边界数字分开数', () => {
  const rows = [row('A', 3), { ok: false, projectKey: 'B' }];
  const b = ledgerBounds({ rows, listed: 12, perProject: 8 });
  assert.strictEqual(b.scanned, 1);
  assert.strictEqual(b.failed, 1);
  assert.strictEqual(b.truncated, true, '站点有 12 个、只碰了 2 个，必须说这是下界');
  assert.strictEqual(b.itemBound, true);
});

test('ledger：站点项目数正好等于扫到的个数时，不谎报还有更多', () => {
  const b = ledgerBounds({ rows: [row('A', 3), row('B', 5)], listed: 2, perProject: 8 });
  assert.strictEqual(b.truncated, false);
});

test('ledger：榜首先看哪一个是"有分里债最高的"，不是第一条未知', () => {
  const worst = worstOf([{ ok: true, projectKey: 'X', debt: null }, row('Y', 22, { grade: 'at_risk' })]);
  assert.strictEqual(worst.projectKey, 'Y');
  assert.strictEqual(worst.debt, 22);
  assert.strictEqual(worstOf([{ ok: true, projectKey: 'X', debt: null }]), null);
});

test('ledger：行形状不把"判不了"写成 0', () => {
  const unknown = rowOf({ ok: true, projectKey: 'K', debt: null, itemCount: 8, countedCount: 0 });
  assert.strictEqual(unknown.debt, null);
  const broken = rowOf({ ok: false, projectKey: 'K', code: 'E_TIMEOUT' }, { key: 'K' });
  assert.strictEqual(broken.debt, null);
  assert.strictEqual(broken.code, 'E_TIMEOUT');
});

test('ledger：项目数上限夹在 1..20，缺省 6', () => {
  assert.strictEqual(capCount(undefined), 6);
  assert.strictEqual(capCount(0), 6);
  assert.strictEqual(capCount(999), 20);
  assert.strictEqual(capCount(4), 4);
});

test('siteProjects：只回清单（key/name），按 key 排序并去重', async () => {
  const actions = createActions({
    evidencePort: {
      listProjects: async () => [
        { key: 'MOBL', name: 'Mobile Dev' },
        { key: 'AUTH', name: 'Auth' },
        { key: 'MOBL', name: 'Mobile Dev' },
      ],
    },
  });
  const out = await actions.siteProjects({ inputs: { limit: 5 } });
  assert.strictEqual(out.ok, true);
  assert.deepStrictEqual(out.projects.map((p) => p.key), ['AUTH', 'MOBL']);
  assert.strictEqual(out.truncated, false, '3 条去重成 2 条、没拿满 5 条，不该说还有更多');
});

test('siteProjects：拿满上限时明说这是前 N 个，不是全站清单', async () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ key: `P${i}`, name: `P${i}` }));
  const actions = createActions({ evidencePort: { listProjects: async () => many } });
  const out = await actions.siteProjects({ inputs: { limit: 3 } });
  assert.strictEqual(out.projects.length, 3);
  assert.strictEqual(out.truncated, true);
});

test('siteProjects：列不出来时说"列不出来"，不说"这个站点没有项目"', async () => {
  const actions = createActions({ evidencePort: { listProjects: async () => null } });
  const out = await actions.siteProjects({ inputs: {} });
  assert.strictEqual(out.ok, false);
  assert.strictEqual(out.code, 'E_SCOPE');
});

test('siteProjects：端口没有这个能力时给 E_SCOPE，而不是崩', async () => {
  const actions = createActions({ evidencePort: {} });
  const out = await actions.siteProjects({ inputs: {} });
  assert.strictEqual(out.ok, false);
  assert.strictEqual(out.code, 'E_SCOPE');
});