'use strict';

/**
 * F7 · 权重敏感性报告的反例测试。
 * 判据：闸门验的是「证据链如实」，不是「结论好看」。
 * REFUTED 是合法的真实结果，谎称 STABLE 才是 FAIL。
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  run, md, checkReport, perturbations, applyPerturbation, topKeys,
} = require('../tools/weight-sensitivity');
const { PROFILES } = require('../src/engine/profiles');
const { parseCsv, bundleFromRow } = require('../tools/seed-bundles');

const ROOT = path.resolve(__dirname, '..');
const CORPUS = path.resolve(ROOT, 'test', 'fixtures', 'inbox', 'seed-21.csv');
const REPORT = path.resolve(ROOT, 'docs', 'weight-sensitivity.md');

function tmpReport(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mandate-f7-'));
  const p = path.join(dir, 'report.md');
  fs.writeFileSync(p, content, 'utf8');
  return p;
}

test('F7：扰动集合 = 六判据各 ±20% + 全体 ±20%（14 个）', () => {
  const p = perturbations();
  assert.equal(p.length, 14);
  for (const prim of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']) {
    assert.ok(p.some((x) => x.primitive === prim && x.factor === 0.8));
    assert.ok(p.some((x) => x.primitive === prim && x.factor === 1.2));
  }
  assert.equal(p.filter((x) => x.primitive === null).length, 2);
});

test('F7：扰动只改权重，不改阈值（driftDays / conflictSimilarity / goalStaleDays）', () => {
  const base = PROFILES.software;
  const p = perturbations().find((x) => x.primitive === 'P2' && x.factor === 0.8);
  const changed = applyPerturbation(base, p);
  assert.equal(changed.weights.P2, 16);
  assert.notEqual(changed.weights.P2, base.weights.P2);
  for (const k of ['driftDays', 'conflictSimilarity', 'goalStaleDays', 'key', 'hero']) {
    assert.equal(changed[k], base[k], `${k} must not change`);
  }
});

test('F7：真实语料可跑，status 只能是 STABLE/REFUTED，且 flips 计数自洽', () => {
  const r = run(CORPUS);
  assert.ok(['STABLE', 'REFUTED'].includes(r.status));
  assert.ok(r.total === 42, `expected 42 cases, got ${r.total}`);
  assert.equal(r.flips, Object.values(r.profiles).reduce((s, p) => s + p.flips, 0));
  for (const p of Object.values(r.profiles)) {
    assert.equal(p.cases.length, 14);
    assert.equal(p.flips, p.cases.filter((c) => c.flipped).length);
    assert.equal(p.baselineTop.length, 5);
  }
});

test('F7 反例：报告缺失 → FAIL', () => {
  const r = checkReport(path.join(os.tmpdir(), 'no-such-f7-report.md'), run(CORPUS));
  assert.equal(r.status, 'FAIL');
  assert.match(r.detail, /缺失/);
});

test('F7 反例：报告谎称 STABLE（现算 REFUTED）→ FAIL', () => {
  const fresh = run(CORPUS);
  assert.equal(fresh.status, 'REFUTED', 'fixture must actually refute F6 for this counterexample');
  const forged = md(Object.assign({}, fresh, { status: 'STABLE', flips: 0 }))
    .replace('**Result: STABLE** — 0/42', '**Result: STABLE** — 0/42');
  const p = tmpReport(forged);
  const r = checkReport(p, fresh);
  assert.equal(r.status, 'FAIL');
  assert.match(r.detail, /结论与现算不一致/);
});

test('F7 反例：报告删掉 simulated 标注（冒充校准）→ FAIL', () => {
  const fresh = run(CORPUS);
  const forged = md(fresh).replace(/^> This is \*\*simulated shape evidence\*\*.*$/m, '> Calibrated on real data.');
  const r = checkReport(tmpReport(forged), fresh);
  assert.equal(r.status, 'FAIL');
  assert.match(r.detail, /simulated/);
});

test('F7 跨平台：同一语料 CRLF / LF 的指纹必须相同（CI Linux vs 本地 Windows）', () => {
  // 回归测试：曾因直接对原始字节取 sha256，Windows CRLF checkout 与 CI LF checkout
  // 得到不同指纹，导致 Node 20 CI 下报告假 FAIL。指纹必须在换行规范化后取。
  const rows = parseCsv(fs.readFileSync(CORPUS, 'utf8'));
  const original = rows.map((r) => Object.values(r).join(',')).join('\n');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mandate-eol-'));
  const lf = path.join(dir, 'lf.csv');
  const crlf = path.join(dir, 'crlf.csv');
  fs.writeFileSync(lf, original, 'utf8');
  fs.writeFileSync(crlf, original.replace(/\n/g, '\r\n'), 'utf8');
  const { sha256 } = require('../tools/weight-sensitivity');
  assert.equal(sha256(lf), sha256(crlf));
});

test('F7 反例：语料 hash 与报告不符 → FAIL', () => {
  const fresh = run(CORPUS);
  const forged = md(fresh).replace(fresh.corpusSha256.slice(0, 12), '000000000000');
  const r = checkReport(tmpReport(forged), fresh);
  assert.equal(r.status, 'FAIL');
  assert.match(r.detail, /hash/);
});

test('F7：真实报告 + 现算一致 → PASS（即使结论是 REFUTED）', () => {
  const r = checkReport(REPORT, run(CORPUS));
  assert.equal(r.status, 'PASS');
  assert.match(r.detail, /REFUTED.*如实/);
});

test('F7：METHOD.md 已撤回被证伪的 F6，并登记 F7 命令', () => {
  const t = fs.readFileSync(path.resolve(ROOT, 'docs', 'METHOD.md'), 'utf8');
  assert.match(t, /withdrawn/i);
  assert.match(t, /REFUTED/);
  assert.match(t, /weight-sensitivity\.js --check/);
});
