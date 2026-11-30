'use strict';
// T3 · 陌生人跑通包：离线 fixture 报告结构与锁定数字（与 EXPECTED-OUTPUT.md 一致）。
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildReport, renderText, loadBundles } = require('../tools/trial/run');

test('离线加载：5 条 fixture，不联网、不读环境变量', () => {
  const bundles = loadBundles();
  assert.equal(bundles.length, 5);
  for (const b of bundles) assert.ok(b.issueKey);
});

test('项目汇总：4 计入 / 1 不可知 / 债务 24 / watch / 3 条带缺口', () => {
  const { agg } = buildReport();
  assert.equal(agg.itemCount, 5);
  assert.equal(agg.countedCount, 4);
  assert.equal(agg.unknownCount, 1);
  assert.equal(agg.debt, 24);
  assert.equal(agg.grade, 'watch');
  assert.equal(agg.flaggedCount, 3);
  assert.equal(agg.severeCount, 3);
});

test('逐条收据：五条 issueKey 齐全，unknown 条目不出分', () => {
  const { agg } = buildReport();
  const keys = agg.items.map((i) => i.issueKey).sort();
  assert.deepEqual(keys, ['KAN-11', 'KAN-20', 'KAN-3', 'KAN-7', 'KAN-9']);
  const blind = agg.items.find((i) => i.issueKey === 'KAN-11');
  assert.equal(blind.grade, 'unknown');
});

test('文本报告：含边界声明与六条驱动判据，不含真实站点链接', () => {
  const { agg } = buildReport();
  const text = renderText({ agg });
  assert.match(text, /fixture 演示数据/);
  assert.match(text, /未经真实标签校准/);
  for (const p of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']) assert.match(text, new RegExp(p + '\\('));
  assert.doesNotMatch(text, /one-atlas-ngpq\.atlassian\.net/);
});
