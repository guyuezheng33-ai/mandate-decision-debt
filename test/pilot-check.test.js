'use strict';
// B1 · pilot 校验反例测试。合成数据仅用于证明闸门逻辑，不是真实测评结果。
const { test } = require('node:test');
const assert = require('node:assert');
const { validatePilot } = require('../tools/pilot-check');

const HEAD = 'participant_id,role,order,condition,issue_key,seconds_to_owner,seconds_to_record,seconds_to_validity,seconds_to_all_four,confidence_1_5,correct_owner,correct_record,correct_validity,correct_action,escalation_choice,notes';
const GT_HEAD = 'issue_key,authorized_by,record_title,last_edited,still_valid,correct_action,source_url,source_note';

function fullScorecard(issuePrefix = 'MOBL') {
  const rows = [HEAD];
  const conds = [['baseline', 'mandate', 'mandate', 'baseline'], ['mandate', 'baseline', 'baseline', 'mandate'], ['baseline', 'mandate', 'mandate', 'baseline'], ['mandate', 'baseline', 'baseline', 'mandate'], ['baseline', 'mandate', 'mandate', 'baseline']];
  let n = 1;
  conds.forEach((cs, pi) => cs.forEach((c, oi) => {
    rows.push(`P${pi + 1},role,${oi + 1},${c},${issuePrefix}-${n++},10,20,30,60,4,1,1,1,1,reconfirm,note`);
  }));
  return rows.join('\n');
}
function fullGT() {
  const rows = [GT_HEAD];
  for (let i = 1; i <= 20; i++) rows.push(`MOBL-${i},Alana Grant,Record ${i},2022-03-26,no,reconfirm,https://example.atlassian.net/wiki/x${i},page history line ${i}`);
  return rows.join('\n');
}
const QUOTES_OK = '## Q1\n- quote: "useful"\n- speaker_role: delivery lead\n- consent: yes\n- confirmed_wording: yes\n- used_in: video';
const QUOTES_NO = '## Q1\n- quote: "useful"\n- speaker_role: delivery lead\n- consent: no\n- confirmed_wording: no\n- used_in: video';

test('pilot：20 行全填 + 真实 issue + 有来源 + 引语经同意 → PASS', () => {
  const r = validatePilot({ scorecard: fullScorecard(), groundTruth: fullGT(), quotes: QUOTES_OK });
  assert.equal(r.status, 'PASS');
});

test('pilot：KAN fixture 冒充真实 issue → FAIL（B1 反例）', () => {
  const r = validatePilot({ scorecard: fullScorecard('KAN'), groundTruth: fullGT(), quotes: QUOTES_OK });
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('fixture'));
});

test('pilot：ground truth 缺来源 → FAIL', () => {
  const gt = fullGT().replace('https://example.atlassian.net/wiki/x1,page history line 1', ',');
  const r = validatePilot({ scorecard: fullScorecard(), groundTruth: gt, quotes: QUOTES_OK });
  assert.equal(r.status, 'FAIL');
});

test('pilot：引语无同意 → FAIL（编引语反例）', () => {
  const r = validatePilot({ scorecard: fullScorecard(), groundTruth: fullGT(), quotes: QUOTES_NO });
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('同意'));
});

test('pilot：空模板 → INCOMPLETE（诚实，不冒充完成）', () => {
  const empty = HEAD + '\n' + Array.from({ length: 20 }, (_, i) => `P${(i % 5) + 1},role,${(i % 4) + 1},${i % 2 ? 'mandate' : 'baseline'},,,,,,,,,,,,`).join('\n');
  const r = validatePilot({ scorecard: empty, groundTruth: GT_HEAD, quotes: '' });
  assert.equal(r.status, 'INCOMPLETE');
});