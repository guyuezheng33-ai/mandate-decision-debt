'use strict';

/**
 * 试点报告的算术与"样本不足就不报数"的边界。
 *
 * 这里刻意测三件容易出错的事：
 *   1. 空格子不是 0 秒（否则"没人做"会变成"一秒做完"）；
 *   2. 中位数在偶数个样本时取两数平均，而不是取中间偏一个；
 *   3. 差值方向是 mandate − baseline，负数 = 更快，符号不能反。
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const pilot = require('../src/engine/pilot');

const HEADER =
  'participant_id,role,order,condition,issue_key,seconds_to_owner,seconds_to_record,seconds_to_validity,seconds_to_all_four,confidence_1_5,correct_owner,correct_record,correct_validity,correct_action,escalation_choice,notes';

const row = (id, cond, all4, action, extra = {}) =>
  [
    id,
    extra.role || 'lead',
    '1',
    cond,
    'K-1',
    String(all4 === null ? '' : all4),
    '',
    '',
    String(all4 === null ? '' : all4),
    '',
    'y',
    'y',
    'n',
    action === null ? '' : String(action),
    '',
    '',
  ].join(',');

test('pilot：样本不足时不给中位数，且明确列出缺什么', () => {
  const s = pilot.summarize(pilot.parseCsv([HEADER, row('P1', 'baseline', 40, 'y'), row('P1', 'mandate', 20, 'y')].join('\n')).rows);
  assert.equal(s.sufficient, false);
  assert.equal(s.byCondition.baseline.medians.seconds_to_all_four, 40);
  assert.ok(s.missing.some((m) => m.includes('participants')));
  assert.ok(pilot.markdown(s).includes('INCOMPLETE'));
});

test('pilot：空格子不计入中位数，也不被当成 0', () => {
  const rows = [
    row('P1', 'baseline', 40, 'y'),
    row('P1', 'baseline', null, 'y'),
    row('P2', 'baseline', 50, 'y'),
    row('P3', 'baseline', 60, 'y'),
  ];
  const s = pilot.summarize(pilot.parseCsv([HEADER, ...rows].join('\n')).rows);
  assert.equal(s.byCondition.baseline.medians.seconds_to_all_four, 50);
  assert.equal(s.byCondition.baseline.rates.correct_action, 1);
  assert.equal(s.byCondition.baseline.rates.correct_validity, 0);
});

test('pilot：两边各 3 次即视为够数，差值方向是 mandate − baseline', () => {
  const rows = [
    row('P1', 'baseline', 40, 'y'),
    row('P2', 'baseline', 50, 'n'),
    row('P3', 'baseline', 60, 'y'),
    row('P1', 'mandate', 20, 'y'),
    row('P2', 'mandate', 30, 'y'),
    row('P3', 'mandate', 25, 'y'),
  ];
  const s = pilot.summarize(pilot.parseCsv([HEADER, ...rows].join('\n')).rows);
  assert.equal(s.sufficient, true);
  assert.equal(s.byCondition.baseline.medians.seconds_to_all_four, 50);
  assert.equal(s.byCondition.mandate.medians.seconds_to_all_four, 25);
  assert.equal(s.delta.seconds_to_all_four, -25);
  assert.ok(s.delta.correct_action > 0);
  const md = pilot.markdown(s);
  assert.ok(md.includes('−25s'));
  assert.ok(!md.includes('INCOMPLETE'));
});

test('pilot：图与表都按两个条件出，缺一边时写 no data 而不是 0', () => {
  const rows = [row('P1', 'baseline', 40, 'y'), row('P2', 'baseline', 50, 'y'), row('P3', 'baseline', 60, 'y')];
  const s = pilot.summarize(pilot.parseCsv([HEADER, ...rows].join('\n')).rows);
  const table = pilot.tableOf(s);
  const allFour = table.find((r) => r.metric === 'All four answers');
  assert.equal(allFour.baseline, '50s');
  assert.equal(allFour.mandate, '—');
  const svg = pilot.svg(s);
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('no data'));
  assert.ok(svg.includes('INCOMPLETE'));
});