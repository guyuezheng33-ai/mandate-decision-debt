'use strict';
// B1 · pilot 描述统计：合规通过才出数；未跑满/硬违规 stats 为 null；结果确定。
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze, median } = require('../tools/pilot-analysis');

const SCORE_HEADER = 'participant_id,role,order,condition,issue_key,seconds_to_owner,seconds_to_record,seconds_to_validity,seconds_to_all_four,confidence_1_5,correct_owner,correct_record,correct_validity,correct_action,escalation_choice,notes';
const GT_HEADER = 'issue_key,authorized_by,record_title,last_edited,still_valid,correct_action,source_url,source_note';

function gtRow(key) {
  return [key, 'Alana Grant', 'Approval record', '2022-03-26', 'no', 're-confirm', `https://one-atlas-ngpq.atlassian.net/browse/${key}`, 'timeline checked'].join(',');
}

function scoreRow(pid, cond, key, sec, conf, action) {
  return [pid, 'delivery_lead', '1', cond, key, sec, sec, sec, sec, conf, 'yes', 'yes', 'yes', 'yes', action, ''].join(',');
}

function validDataset({ baselineSec = 20, mandateSec = 10 } = {}) {
  const issues = Array.from({ length: 10 }, (_, i) => `I${i + 1}`);
  const gt = [GT_HEADER, ...issues.map(gtRow)].join('\n');
  const score = [SCORE_HEADER];
  issues.forEach((k, i) => {
    score.push(scoreRow(`P${(i % 5) + 1}`, 'baseline', k, baselineSec, 4, 're-confirm'));
    score.push(scoreRow(`P${(i % 5) + 1}`, 'mandate', k, mandateSec, 5, 're-confirm'));
  });
  const quotes = [
    '## Q1',
    '- quote: "Need to check who approved this."',
    '- speaker_role: "delivery lead"',
    '- consent: yes',
    '- confirmed_wording: yes',
    '- used_in: devpost',
  ].join('\n');
  return { scorecard: score.join('\n'), groundTruth: gt, quotes };
}

test('median：奇数 / 偶数 / 空值', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
});

test('空 scorecard → INCOMPLETE，不出统计', () => {
  const r = analyze({ scorecard: '', groundTruth: '', quotes: '' });
  assert.equal(r.status, 'INCOMPLETE');
  assert.equal(r.stats, null);
});

test('fixture issue 冒充真实 → FAIL，不出统计', () => {
  const d = validDataset();
  d.scorecard = d.scorecard.replace('I1', 'KAN-3');
  const r = analyze(d);
  assert.equal(r.status, 'FAIL');
  assert.equal(r.stats, null);
});

test('合规 20 行 → 两条件中位秒数与全对行数正确', () => {
  const r = analyze(validDataset());
  assert.equal(r.status, 'PASS');
  assert.equal(r.stats.baseline.median_seconds_all_four, 20);
  assert.equal(r.stats.mandate.median_seconds_all_four, 10);
  assert.equal(r.stats.baseline.row_correct, '10/10');
  assert.equal(r.stats.mandate.row_correct, '10/10');
  assert.equal(r.stats.baseline.escalation_agreement, '10/10');
  assert.equal(r.descriptive_only, true);
});

test('同一输入两次分析结果一致（确定性）', () => {
  const d = validDataset();
  assert.deepEqual(analyze(d), analyze(d));
});
