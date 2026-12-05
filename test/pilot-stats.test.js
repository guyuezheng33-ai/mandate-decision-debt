'use strict';

/**
 * 试点统计的断言：样本不够时必须拒绝出数。
 * 这条断言存在的理由很具体——报告里最容易被写坏的一句话是
 * "快了 X%"，而 X 往往来自两三条记录。
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { analyse, sentences, median, MIN_PER_CONDITION } = require('../tools/pilot-stats');

const HEADER = 'participant_id,role,order,condition,issue_key,seconds_to_owner,seconds_to_record,seconds_to_validity,seconds_to_all_four,confidence_1_5,correct_owner,correct_record,correct_validity,correct_action,escalation_choice,notes\n';

function row(p, order, condition, secs, right = '1', ok = '1') {
  return `${p},delivery_lead,${order},${condition},I${order},${secs},${secs},${secs},${secs},4,${right},${right},${right},${ok},ask,`;
}

test('空白记分卡：INCOMPLETE，且不产出一句话', () => {
  const text = HEADER + 'P1,delivery_lead,1,baseline,,,,,,,,,,,,\n';
  const r = analyse(text);
  assert.equal(r.ready, false);
  assert.equal(r.reason, 'INCOMPLETE');
  assert.ok(r.missing.baseline >= 1);
  assert.deepEqual(sentences(r), [], '样本不够时不许有句子');
});

test('只有基线没有 Mandate：仍然是 INCOMPLETE', () => {
  const text = HEADER
    + row('P1', 1, 'baseline', 120) + '\n'
    + row('P2', 1, 'baseline', 100) + '\n'
    + row('P3', 1, 'baseline', 140) + '\n';
  const r = analyse(text);
  assert.equal(r.ready, false);
  assert.equal(r.missing.mandate, 3);
});

test('3 人 × 2 条件填满：给出中位数与答对数，并声明只做描述', () => {
  const text = HEADER
    + [row('P1', 1, 'baseline', 120, '0'), row('P1', 2, 'mandate', 40)].join('\n') + '\n'
    + [row('P2', 1, 'baseline', 100, '0'), row('P2', 2, 'mandate', 60)].join('\n') + '\n'
    + [row('P3', 1, 'baseline', 140, '1'), row('P3', 2, 'mandate', 50)].join('\n') + '\n';

  const r = analyse(text);
  assert.equal(r.ready, true);
  assert.equal(r.baseline.n, 3);
  assert.equal(r.mandate.n, 3);
  assert.equal(r.baseline.seconds.seconds_to_all_four, 120);
  assert.equal(r.mandate.seconds.seconds_to_all_four, 50);
  assert.equal(r.baseline.correct.correct_owner, 1);
  assert.equal(r.mandate.correct.correct_owner, 3);

  const lines = sentences(r).join('\n');
  assert.match(lines, /120s baseline vs 50s with Mandate/);
  assert.match(lines, /owner 1\/3 vs 3\/3/);
  assert.match(lines, /no p-values, no percentages/);
});

test('列数不对的行被跳过，不会把 notes 里的逗号算成数据', () => {
  const text = HEADER
    + row('P1', 1, 'baseline', 120) + ',extra,commas\n'
    + row('P1', 2, 'mandate', 40) + '\n';
  const r = analyse(text);
  assert.equal(r.counts.filled, 1);
  assert.equal(r.ready, false);
});

test('median 对偶数个样本取中间两数均值', () => {
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([5]), 5);
  assert.equal(median([null, 2]), 2);
  assert.ok(MIN_PER_CONDITION >= 3, '门槛不许降到 3 以下：那正是"两条记录就下结论"的起点');
});