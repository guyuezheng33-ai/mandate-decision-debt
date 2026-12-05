'use strict';

/**
 * 差量的断言：第二份包跟第一份比，动了什么必须说清，
 * 而且"消失了"绝不能写成"修好了"。
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { snapshot, diff, historyLines } = require('../src/engine/handover-history');
const { packText } = require('../src/engine/handover');

function viewOf(rows, projectKey = 'MOBL') {
  const items = rows.map(([issueKey, route]) => ({ issueKey, route }));
  const counts = { total: items.length, pick: 0, ask: 0, file: 0, unsorted: 0 };
  for (const r of items) counts[r.route] += 1;
  return { projectKey, generatedAt: '2026-12-08T01:00:00.000Z', items, pack: { shown: items.length, counts } };
}

test('第一次没有上一份：不编造差量', () => {
  const d = diff(null, snapshot(viewOf([['MOBL-1', 'pick']])));
  assert.equal(d.first, true);
  assert.equal(d.moved.length + d.added.length + d.gone.length, 0);
  assert.match(historyLines(d, {})[0], /First handover pack/);
});

test('同一个页面导出两次：没有换栏，就说没有换栏', () => {
  const a = snapshot(viewOf([['MOBL-1', 'pick'], ['MOBL-2', 'file']]));
  const b = snapshot(viewOf([['MOBL-1', 'pick'], ['MOBL-2', 'file']]));
  const d = diff(a, b);
  assert.equal(d.first, false);
  assert.deepEqual(d.moved, []);
  assert.match(historyLines(d, {})[0], /No item changed route/);
});

test('换栏、新增、消失三件事分开报，且消失不写成"修好了"', () => {
  const prev = snapshot(viewOf([['MOBL-1', 'pick'], ['MOBL-2', 'file'], ['MOBL-9', 'ask']]));
  const next = snapshot(viewOf([['MOBL-1', 'ask'], ['MOBL-2', 'file'], ['MOBL-3', 'file']]));
  const d = diff(prev, next);

  assert.deepEqual(d.moved, [{ key: 'MOBL-1', from: 'pick', to: 'ask' }]);
  assert.deepEqual(d.added, [{ key: 'MOBL-3', route: 'file' }]);
  assert.deepEqual(d.gone, [{ key: 'MOBL-9', route: 'ask' }]);
  assert.deepEqual(d.byRoute.ask, { in: 1, out: 0 });
  assert.deepEqual(d.byRoute.pick, { in: 0, out: 1 });

  const lines = historyLines(d, {}).join('\n');
  assert.match(lines, /1 item\(s\) changed route/);
  assert.match(lines, /MOBL-1: pick up → ask first/);
  assert.match(lines, /1 new since the last pack: MOBL-3/);
  assert.match(lines, /MOBL-9/);
  assert.match(lines, /not the same as fixed/, '消失必须显式说明不等于修好');
});

test('中文措辞走同一份 copy，不在代码里写死', () => {
  const prev = snapshot(viewOf([['MOBL-1', 'pick']]));
  const next = snapshot(viewOf([['MOBL-1', 'ask']]));
  const L = { historyMoved: '{n} 条换了栏', historySince: '对比 {d}' };
  const lines = historyLines(diff(prev, next), L);
  assert.match(lines[0], /1 条换了栏/);
  assert.match(lines.join('\n'), /对比 /);
});

test('差量只出现在有 history 的导出里，页面单份导出不受影响', () => {
  const view = viewOf([['MOBL-1', 'pick']]);
  const plain = packText(view, {});
  assert.equal(plain.includes('Since the last handover'), false);

  view.history = diff(snapshot(viewOf([['MOBL-1', 'file']])), snapshot(view));
  const withHistory = packText(view, {});
  assert.equal(withHistory.includes('Since the last handover'), true);
  // 差量排在放行单之前：接手的人先看"这周变了什么"
  assert.ok(withHistory.indexOf('Since the last handover') < withHistory.indexOf('## Release sheet'));
});