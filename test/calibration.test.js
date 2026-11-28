'use strict';
// B2 · 权重校准闸门反例测试。
const { test } = require('node:test');
const assert = require('node:assert');
const { calibrationCheck } = require('../tools/doc-structure');
const { buildCalibration } = require('../tools/calibration');

const HEAD = 'issue_key,project,summary,status,status_category,created,updated,status_changed_at,reopened_count,reopen_events,decision_page_ids,decision_page_urls,decision_page_updated,decision_page_author,decision_page_contributor_count,goal_id,goal_status,goal_updated,reviewer_ids,review_event_dates,human_label,human_note';
// 真实站点样本（非 SITE_ID），每类问题各一条，覆盖 P1–P6。
const REAL_SEED = [
  HEAD,
  'MOBL-1,MOBL,a,In Progress,indeterminate,2026-01-01,2026-11-01,2026-02-01,0,,,,,,,,,,,,无依据,零入边：没有依据页也没有目标',
  'MOBL-2,MOBL,b,In Progress,indeterminate,2026-01-01,2026-11-01,2026-02-01,0,,page-1,https://x.atlassian.net/wiki/p1,2026-09-02,user-a,2,G-1,in_progress,2026-10-02,user-f,2026-09-03,依据过时,依据页 2026-09-02 改过，执行侧此后无确认',
  'MOBL-3,MOBL,c,In Progress,indeterminate,2026-01-01,2026-11-01,2026-02-01,0,,page-2;page-3,https://x.atlassian.net/wiki/p2;https://x.atlassian.net/wiki/p3,2026-07-14;2026-07-30,user-a;user-d,2;2,G-1,in_progress,2026-10-02,user-f,2026-07-15,依据冲突,两份页同主题、两个 owner、结论不同',
  'MOBL-4,MOBL,d,In Progress,indeterminate,2026-01-01,2026-11-01,2026-02-01,0,,page-4,https://x.atlassian.net/wiki/p4,2026-07-01,user-d,2,G-2,closed,2026-09-30,user-g,2026-07-03,目标漂移,目标 2026-09-30 已关闭，工作项仍在推进',
  'MOBL-5,MOBL,e,In Progress,indeterminate,2026-01-01,2026-11-01,2026-02-01,3,2026-06-02;2026-08-19;2026-10-27,page-5,https://x.atlassian.net/wiki/p5,2026-04-02,user-c,2,G-1,in_progress,2026-10-02,user-f,2026-04-05,反复翻案,重开 3 次，最后一次重开之后再无新增依据',
  'MOBL-6,MOBL,f,In Progress,indeterminate,2026-01-01,2026-11-01,2026-02-01,0,,page-6,https://x.atlassian.net/wiki/p6,2026-07-20,user-a,1,G-2,in_progress,2026-09-30,,,单人无复核,唯一作者，页面无第二人编辑或评论',
].join('\n');

test('calibration：真实 seed + 六权重各带样本编号与原句 → PASS', () => {
  const cal = buildCalibration(REAL_SEED).text;
  const r = calibrationCheck(cal, REAL_SEED);
  assert.equal(r.status, 'PASS');
});

test('calibration：合成 SITE_ID seed → FAIL（B2 反例）', () => {
  const synth = REAL_SEED.replace(/x\.atlassian\.net/g, 'SITE_ID.atlassian.net');
  const cal = buildCalibration(synth).text;
  const r = calibrationCheck(cal, synth);
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('合成'));
});

test('calibration：某权重行无样本编号 → FAIL', () => {
  const cal = buildCalibration(REAL_SEED).text.replace(/\| MOBL-5 \|/, '| 无样本 |');
  const r = calibrationCheck(cal, REAL_SEED);
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('P5'));
});

test('calibration：含「作者判断」字样 → FAIL', () => {
  const cal = buildCalibration(REAL_SEED).text + '\n作者判断：权重合理\n';
  const r = calibrationCheck(cal, REAL_SEED);
  assert.equal(r.status, 'FAIL');
});