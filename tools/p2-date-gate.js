'use strict';

/**
 * P2 日期门现算：只使用 2026-11-28 已经抓到的真实 live 证据。
 *
 * 边界（写在这里，防止被读成全量 live 重跑）：
 *   - 输入的 decidedAt 必须等于 runs/real-audit-mobl-30.json 里某条记录的服务器 editedAt；
 *     对不上直接拒绝，不接受手写日期或常量。
 *   - 本工具只算「漂移门槛是否已过」，不重建 bundle、不重新读取 Jira。
 *     开工早于编辑这一事实来自 docs/mcp-examples.md 的 live 抓包说明，不在本工具里编造具体开工时间。
 *   - 因此输出是 hitIfStartedBeforeEdit，而不是宣称已取得 P2_ASSERT=hit 的 live 样本。
 */

const fs = require('node:fs');
const path = require('node:path');
const { daysBetween, parseDate } = require('../src/engine/rules');
const { getProfile } = require('../src/engine/profiles');

const RUN = path.join(__dirname, '..', 'runs', 'real-audit-mobl-30.json');
const ISSUE = 'MOBL-57';

function readEvidence(runPath = RUN) {
  const run = JSON.parse(fs.readFileSync(runPath, 'utf8'));
  const row = (run.rows || []).find((r) => r.issueKey === ISSUE);
  if (!row || !row.p2) throw new Error(`P2 evidence missing for ${ISSUE}`);
  const decidedAt = row.p2.decidedAt;
  const edited = (row.p2.records || []).some(
    (rec) => rec.editedAt && new Date(rec.editedAt).toISOString() === decidedAt,
  );
  if (!edited) throw new Error('decidedAt is not a real record editedAt — refusing to invent evidence');
  return {
    issueKey: ISSUE,
    decidedAt,
    lastConfirmAt: row.p2.lastConfirmAt ?? null,
    confirmSource: row.p2.confirmSource ?? null,
    capturedAt: run.generatedAt,
  };
}

function compute(evidence, asOf, profile = getProfile('software', 'en')) {
  const asOfMs = parseDate(asOf);
  const decidedMs = parseDate(evidence.decidedAt);
  if (asOfMs == null || decidedMs == null) throw new Error('bad asOf or decidedAt');
  const confirmedMs = parseDate(evidence.lastConfirmAt);
  const gap = daysBetween(asOfMs, decidedMs);
  const dateGateOpen = gap != null && gap >= profile.driftDays;
  const confirmedAfterEdit = confirmedMs != null && confirmedMs >= decidedMs;
  return {
    issueKey: evidence.issueKey,
    decidedAt: new Date(decidedMs).toISOString(),
    asOf: new Date(asOfMs).toISOString(),
    gapDays: gap,
    driftDays: profile.driftDays,
    dateGateOpen,
    confirmedAfterEdit,
    hitIfStartedBeforeEdit: dateGateOpen && !confirmedAfterEdit,
  };
}

function main() {
  const arg = process.argv.slice(2).find((a) => a.startsWith('--asOf='));
  const asOf = arg ? arg.slice('--asOf='.length) : new Date().toISOString().slice(0, 10);
  const evidence = readEvidence();
  const result = compute(evidence, asOf);
  console.log(`live evidence: ${evidence.issueKey} · editedAt ${result.decidedAt} · captured ${evidence.capturedAt}`);
  console.log(`replay asOf:   ${result.asOf} · gap ${result.gapDays} days · threshold ${result.driftDays} days`);
  console.log(`date gate:     ${result.dateGateOpen ? 'OPEN' : 'CLOSED'}`);
  console.log(`confirmation:  ${evidence.lastConfirmAt ? evidence.lastConfirmAt : 'none captured'}${result.confirmedAfterEdit ? ' (after edit → clear)' : ''}`);
  console.log(`P2:            ${result.hitIfStartedBeforeEdit ? 'hit if work started before the edit (documented in docs/mcp-examples.md)' : 'not a hit'}`);
  console.log('scope:         date-gate replay on captured evidence only; not a live re-audit, no P2_ASSERT=hit claim');
  return result;
}

if (require.main === module) main();

module.exports = { readEvidence, compute, ISSUE };
