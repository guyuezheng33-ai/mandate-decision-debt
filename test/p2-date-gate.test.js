'use strict';

/** 日期门现算的反例守卫：日期未到不许开、证据被改不许过、复核晚于编辑必须清。 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { readEvidence, compute, ISSUE } = require('../tools/p2-date-gate');

const evidence = readEvidence();

test('decidedAt 必须是已抓到记录的服务器 editedAt，不接受手写日期', () => {
  assert.equal(evidence.lastConfirmAt, null);
  const tampered = JSON.parse(JSON.stringify(require('../runs/real-audit-mobl-30.json')));
  const row = tampered.rows.find((r) => r.issueKey === ISSUE);
  row.p2.decidedAt = '2026-12-01T00:00:00.000Z';
  const tmp = path.join(os.tmpdir(), `p2-tampered-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify(tampered));
  try {
    assert.throws(() => readEvidence(tmp), /not a real record editedAt/);
  } finally {
    fs.unlinkSync(tmp);
  }
});

test('2026-11-28 抓包当天：gap 5 天 < 14，日期门关闭', () => {
  const r = compute(evidence, '2026-11-28T08:46:14Z');
  assert.equal(r.gapDays, 5);
  assert.equal(r.dateGateOpen, false);
  assert.equal(r.hitIfStartedBeforeEdit, false);
});

test('2026-12-06：gap 13 天，仍未过门', () => {
  const r = compute(evidence, '2026-12-06T09:16:22Z');
  assert.equal(r.gapDays, 13);
  assert.equal(r.dateGateOpen, false);
});

test('2026-12-07：gap 14 天 >= 14，日期门打开且无复核留痕', () => {
  const r = compute(evidence, '2026-12-07T09:16:22Z');
  assert.equal(r.gapDays, 14);
  assert.equal(r.dateGateOpen, true);
  assert.equal(r.confirmedAfterEdit, false);
  assert.equal(r.hitIfStartedBeforeEdit, true);
});

test('若出现晚于编辑的复核留痕，则即使过门也不得判 hit', () => {
  const confirmed = { ...evidence, lastConfirmAt: '2026-12-01T00:00:00Z' };
  const r = compute(confirmed, '2026-12-07T09:16:22Z');
  assert.equal(r.dateGateOpen, true);
  assert.equal(r.confirmedAfterEdit, true);
  assert.equal(r.hitIfStartedBeforeEdit, false);
});
