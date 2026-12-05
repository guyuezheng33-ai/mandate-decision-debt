'use strict';

/**
 * 接手包的三栏是给评委看的第一屏，所以它必须有断言：
 * 1) 分栏只许搬引擎的判决，不许自己加判据——落在 pick 的条目必须有一条 CURRENT；
 * 2) 判不了的条目（NO SCORE）必须落在 unsorted，绝不能出现在"能接着干"里；
 * 3) 三栏加起来必须等于总数，少一条就说明有条目被悄悄吞了；
 * 4) 「先问谁」只从 ask 栏出名字，且同名只列一次。
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { ROUTES, ORDER, routeOf, packOf } = require('../src/engine/handover');

const item = (over = {}) => ({ debt: 28, grade: 'watch', authorityVerdict: 'current', ...over });

test('四种判决各自落在唯一一栏', () => {
  assert.equal(routeOf(item({ authorityVerdict: 'current' })), ROUTES.PICK);
  assert.equal(routeOf(item({ authorityVerdict: 'stale' })), ROUTES.ASK);
  assert.equal(routeOf(item({ authorityVerdict: 'contested' })), ROUTES.ASK);
  assert.equal(routeOf(item({ authorityVerdict: 'missing' })), ROUTES.FILE);
});

test('判不了的条目落在 unsorted，不进 pick', () => {
  assert.equal(routeOf(item({ grade: 'unknown', debt: null, authorityVerdict: 'current' })), ROUTES.UNSORTED);
  assert.equal(routeOf(item({ debt: null })), ROUTES.UNSORTED);
  assert.equal(routeOf(item({ authorityVerdict: null })), ROUTES.UNSORTED);
  assert.equal(routeOf(item({ authorityVerdict: 'something-new' })), ROUTES.UNSORTED);
  assert.equal(routeOf(null), ROUTES.UNSORTED);
});

test('pick 栏里的每一条都能指回一条 CURRENT 判决', () => {
  const rows = [
    item({ issueKey: 'A-1' }),
    item({ issueKey: 'A-2', authorityVerdict: 'stale' }),
    item({ issueKey: 'A-3', authorityVerdict: 'missing' }),
    item({ issueKey: 'A-4', grade: 'unknown', debt: null }),
    item({ issueKey: 'A-5', authorityVerdict: 'current' }),
  ];
  const pack = packOf(rows);
  assert.equal(pack.routes.pick.length, 2);
  for (const row of pack.routes.pick) assert.equal(row.authorityVerdict, 'current');
  // 反方向同样要成立：所有 CURRENT 都必须出现在 pick，不许凭空少一条
  const currents = rows.filter((r) => r.authorityVerdict === 'current' && r.grade !== 'unknown' && r.debt != null);
  assert.equal(pack.routes.pick.length, currents.length);
});

test('三栏加总数守恒，绝不吞条目', () => {
  const rows = [
    item({ issueKey: 'A-1' }),
    item({ issueKey: 'A-2', authorityVerdict: 'stale' }),
    item({ issueKey: 'A-3', authorityVerdict: 'contested' }),
    item({ issueKey: 'A-4', authorityVerdict: 'missing' }),
    item({ issueKey: 'A-5', authorityVerdict: 'missing' }),
    item({ issueKey: 'A-6', grade: 'unknown', debt: null }),
  ];
  const pack = packOf(rows);
  assert.equal(pack.counts.total, rows.length);
  assert.equal(ORDER.reduce((n, key) => n + pack.counts[key], 0), rows.length);
  assert.equal(pack.complete, true);
  assert.deepEqual(
    { pick: pack.counts.pick, ask: pack.counts.ask, file: pack.counts.file, unsorted: pack.counts.unsorted },
    { pick: 1, ask: 2, file: 2, unsorted: 1 },
  );
});

test('「先问谁」只从 ask 栏出名字，同名只列一次', () => {
  const rows = [
    item({ issueKey: 'A-1', authorityVerdict: 'stale', authorityOwner: 'Alana Grant' }),
    item({ issueKey: 'A-2', authorityVerdict: 'contested', authorityOwner: 'Alana Grant' }),
    item({ issueKey: 'A-3', authorityVerdict: 'missing', authorityOwner: 'Nobody Here' }),
    item({ issueKey: 'A-4', authorityVerdict: 'current', authorityOwner: 'Not Asked' }),
  ];
  const pack = packOf(rows);
  assert.deepEqual(pack.askWho, ['Alana Grant']);
});

test('空项目：四栏都空，complete 为真，不抛错', () => {
  for (const input of [[], null, undefined]) {
    const pack = packOf(input);
    assert.equal(pack.counts.total, 0);
    assert.equal(pack.complete, true);
    assert.deepEqual(pack.askWho, []);
  }
});
test('计数按全部条目数，不按页内截断数（否则 ask 栏会被截成 0）', () => {
  const { compactProject } = require('../src/io/compact');
  const agg = {
    projectKey: 'MOBL',
    profile: 'software',
    debt: 20,
    grade: 'watch',
    itemCount: 3,
    countedCount: 3,
    unknownCount: 0,
    coverageRatio: 1,
    items: [
      { issueKey: 'A-1', grade: 'watch', debt: 20, authority: { verdict: 'stale', ownerName: 'Alana Grant', title: 'x' } },
      { issueKey: 'A-2', grade: 'watch', debt: 20, authority: { verdict: 'missing' } },
      { issueKey: 'A-3', grade: 'watch', debt: 20, authority: { verdict: 'current' } },
    ],
  };
  const v = compactProject(agg, { maxItems: 1 });
  assert.equal(v.items.length, 1, '页里只放 1 条');
  assert.equal(v.pack.shown, 1);
  assert.equal(v.pack.counts.total, 3, '计数仍按 3 条');
  assert.equal(v.pack.counts.ask, 1);
  assert.equal(v.pack.counts.file, 1);
  assert.equal(v.pack.counts.pick, 1);
  assert.deepEqual(v.pack.askWho, ['Alana Grant'], '名字只能从 ask 栏出');
});
test('导出的接手包只搬页上条目，三张纸各有落点，且不带审计词', () => {
  const { packText } = require('../src/engine/handover');
  const view = {
    projectKey: 'MOBL',
    generatedAt: '2026-11-28T08:46:14Z',
    items: [
      { issueKey: 'MOBL-57', route: 'ask', authorityOwner: 'Alana Grant', authorityAgeDays: 1703 },
      { issueKey: 'MOBL-9', route: 'file' },
      { issueKey: 'MOBL-27', route: 'unsorted' },
    ],
    pack: { counts: { total: 30, pick: 0, ask: 1, file: 28, unsorted: 1 }, askWho: ['Alana Grant'], complete: true, shown: 3 },
    release: {
      passed: 1,
      total: 9,
      canRelease: false,
      checks: [
        { id: 'record', ok: false, n: 29 },
        { id: 'owner', ok: true, n: 0 },
      ],
    },
  };
  const txt = packText(view, {
    title: '接手包',
    askList: '问询名单',
    signTitle: '放行单',
    relLabels: { record: '每条都有记录', owner: '每条记录都有一个人名' },
  });
  assert.ok(txt.includes('Page shows 3 of 30'), '页上 3 条 / 共 30 条要说出来');
  assert.ok(txt.includes('MOBL-57') && txt.includes('Alana Grant'), '名单要有人和条');
  assert.ok(txt.includes('1703'), '名单要带上次动这页多久');
  assert.ok(txt.includes('(1/9)'), '放行单要印几个勾过了');
  assert.ok(txt.includes('[ ] 每条都有记录 (29)'), '勾不上的要带几条没过');
  assert.ok(txt.includes('[x] 每条记录都有一个人名'), '勾上的打 x');
  assert.ok(txt.includes('_____'), '签名位要留空');
  assert.ok(!/审计|核验|信任|Authority|Audit/.test(txt), '导出的纸不出现审计词');
});