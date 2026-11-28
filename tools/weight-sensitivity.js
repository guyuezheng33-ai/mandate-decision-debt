'use strict';

/**
 * F7 · 权重敏感性（可自动化、可证伪）。
 *
 * claim：在构造语料上，六权重各自 ±20% 扰动不翻转 top-5 排序。
 * refuting observation：任一扰动下 top-5 的 issueKey 序列变化。
 *
 * 口径必须写在代码旁，否则会被读成校准：
 * 1. 输入是 test/fixtures/inbox/seed-21.csv —— simulated shape evidence，
 *    human_label 是生成器同源标签。本脚本只测「排序对权重是否稳定」，
 *    不测「权重是否正确」。权重正确性仍需真实标签（B2，owner 项）。
 * 2. 扰动只在六权重上做；阈值（driftDays / conflictSimilarity / goalStaleDays）
 *    不动——否则测的就不是权重敏感性。
 * 3. top-5 用 aggregate().items 的 debt 降序序列（引擎既有排序），
 *    同分时保持引擎顺序，不引入自定义 tie-break。
 *
 * 用法：
 *   node tools/weight-sensitivity.js                 # 写 docs/weight-sensitivity.md
 *   node tools/weight-sensitivity.js --check         # 闸门：报告存在且与现算一致
 *   node tools/weight-sensitivity.js --check <report>
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { parseCsv, bundleFromRow } = require('./seed-bundles');
const { score_project } = require('../src/engine/score');
const { PROFILES } = require('../src/engine/profiles');

const ROOT = path.resolve(__dirname, '..');
const CORPUS = path.resolve(ROOT, 'test', 'fixtures', 'inbox', 'seed-21.csv');
const REPORT = path.resolve(ROOT, 'docs', 'weight-sensitivity.md');
const DELTA = 0.2;
const TOP_N = 5;
const PRIMS = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];

/**
 * 语料指纹必须跨平台一致：Windows checkout 是 CRLF、Linux CI（工作流）是 LF。
 * 若直接对原始字节取哈希，同一份 CSV 在两个平台得到不同值，报告在 CI 上假 FAIL。
 * 因此先把 CRLF / CR 统一成 LF 再哈希；这仍绑定内容，不绑定换行风格。
 */
function sha256(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function perturbedProfile(profile, primitive, factor) {
  const weights = Object.assign({}, profile.weights);
  weights[primitive] = Math.round(weights[primitive] * factor * 100) / 100;
  return Object.assign({}, profile, { weights });
}

function topKeys(profile, bundles) {
  const agg = score_project(bundles, profile);
  return agg.items.slice(0, TOP_N).map((i) => i.issueKey);
}

/** 生成所有扰动：六判据 × ±20% + 全体 ×0.8 / ×1.2。 */
function perturbations() {
  const out = PRIMS.flatMap((p) => [
    { id: `${p}-20%`, primitive: p, factor: 1 - DELTA },
    { id: `${p}+20%`, primitive: p, factor: 1 + DELTA },
  ]);
  out.push({ id: 'ALL-20%', primitive: null, factor: 1 - DELTA });
  out.push({ id: 'ALL+20%', primitive: null, factor: 1 + DELTA });
  return out;
}

function applyPerturbation(profile, p) {
  if (!p.primitive) {
    const weights = {};
    for (const k of PRIMS) weights[k] = Math.round(profile.weights[k] * p.factor * 100) / 100;
    return Object.assign({}, profile, { weights });
  }
  return perturbedProfile(profile, p.primitive, p.factor);
}

function run(corpusPath = CORPUS) {
  const rows = parseCsv(fs.readFileSync(corpusPath, 'utf8'));
  const bundles = rows.map((r) => bundleFromRow(r));
  const report = {
    generatedAt: null,
    corpus: path.relative(ROOT, corpusPath).replace(/\\/g, '/'),
    corpusSha256: sha256(corpusPath),
    delta: DELTA,
    topN: TOP_N,
    note: 'simulated shape evidence; tests weight sensitivity only, NOT weight correctness (needs real labels)',
    profiles: {},
  };
  const perts = perturbations();
  for (const key of Object.keys(PROFILES)) {
    const base = PROFILES[key];
    const baseline = topKeys(base, bundles);
    const cases = perts.map((p) => {
      const keys = topKeys(applyPerturbation(base, p), bundles);
      return {
        id: p.id,
        flipped: keys.join('|') !== baseline.join('|'),
        top: keys,
      };
    });
    report.profiles[key] = {
      baselineTop: baseline,
      cases,
      flips: cases.filter((c) => c.flipped).length,
      total: cases.length,
    };
  }
  report.flips = Object.values(report.profiles).reduce((s, p) => s + p.flips, 0);
  report.total = Object.values(report.profiles).reduce((s, p) => s + p.total, 0);
  // 这是 F6 的证伪实验：flips>0 就是「权重不稳健」的真实观察，
  // 不能为了让闸门变绿而改判据。status 如实记录，闸门只验「报告与现算一致」。
  report.status = report.flips === 0 ? 'STABLE' : 'REFUTED';
  report.claim = report.flips === 0
    ? 'top-5 ranking is stable under ±20% weight perturbation'
    : 'top-5 ranking is NOT stable under ±20% weight perturbation — F6 claim refuted';
  return report;
}

function md(report) {
  const l = [];
  l.push('# Weight sensitivity · F7');
  l.push('');
  l.push(`Corpus: \`${report.corpus}\` · sha256 \`${report.corpusSha256.slice(0, 12)}…\` · ${report.topN}-item top rank`);
  l.push('');
  l.push(`Perturbation: each of P1–P6 × (1 ± ${report.delta}) and all six together × (1 ± ${report.delta}). Thresholds unchanged.`);
  l.push('');
  l.push('> This is **simulated shape evidence**. It tests whether ranking is stable under weight perturbation; it does **not** test whether the weights are correct. Real labels are still required (B2, owner action).');
  l.push('');
  l.push('| Profile | Baseline top-5 | Flips | Cases | Status |');
  l.push('|---|---|---:|---:|---|');
  for (const [key, p] of Object.entries(report.profiles)) {
    l.push(`| \`${key}\` | ${p.baselineTop.join(' > ') || '—'} | ${p.flips} | ${p.total} | ${p.flips ? 'FAIL' : 'PASS'} |`);
  }
  l.push('');
  l.push('## Case detail');
  l.push('');
  l.push('| Profile | Perturbation | Flipped | Top-5 |');
  l.push('|---|---|---|---|');
  for (const [key, p] of Object.entries(report.profiles)) {
    for (const c of p.cases) {
      l.push(`| \`${key}\` | ${c.id} | ${c.flipped ? '**yes**' : 'no'} | ${c.top.join(' > ') || '—'} |`);
    }
  }
  l.push('');
  l.push(`**Result: ${report.status}** — ${report.flips}/${report.total} perturbations flip top-5.`);
  l.push('');
  if (report.status === 'REFUTED') {
    l.push('## Interpretation');
    l.push('');
    l.push('This **refutes** the claim that the six weights are defensible under ±20% perturbation:');
    l.push('small weight changes reorder the top-5. The weights are therefore **not** presented as');
    l.push('calibrated or robust. No precision claim rests on them. This does **not** mean the grades');
    l.push('are wrong — it means the ranking is sensitive to the chosen weights, which is exactly why');
    l.push('real labels (B2) are required before calling any weight defensible.');
    l.push('');
    l.push('The falsifiable claim F6 in `docs/METHOD.md` is withdrawn on this evidence; the runner');
    l.push('is the refuting command. Report truthfulness is gated by `node tools/weight-sensitivity.js --check`.');
    l.push('');
  }
  return l.join('\n');
}

/** 闸门口径：报告存在、结构齐全、status=PASS、与现算结果一致。 */
function checkReport(reportPath = REPORT, fresh = run()) {
  const problems = [];
  if (!fs.existsSync(reportPath)) return { status: 'FAIL', detail: 'weight-sensitivity.md 缺失' };
  const text = fs.readFileSync(reportPath, 'utf8');
  if (!/^# Weight sensitivity · F7/m.test(text)) problems.push('报告缺 F7 标题');
  if (!/simulated shape evidence/i.test(text)) problems.push('报告未标注 simulated，可能冒充校准');
  if (!/\*\*Result: (STABLE|REFUTED)\*\*/.test(text)) problems.push('报告缺 Result 行');
  // 闸门验的是「证据链如实」：status 为 REFUTED 也是合法结果，只要报告写明且与现算一致。
  // 若在此要求 status===STABLE，就是把失败结论改称提示，违反 F6 的可证伪口径。
  if (!fresh) problems.push('现算失败');
  if (fresh && !text.includes(`**Result: ${fresh.status}** — ${fresh.flips}/${fresh.total}`)) {
    problems.push('报告结论与现算不一致');
  }
  if (fresh && !text.includes(fresh.corpusSha256.slice(0, 12))) problems.push('报告语料 hash 与现算不一致');
  if (fresh && fresh.status === 'REFUTED' && !/F6 claim refuted|F6[\s\S]{0,80}withdrawn/i.test(text + (fs.existsSync(path.resolve(ROOT, 'docs', 'METHOD.md')) ? fs.readFileSync(path.resolve(ROOT, 'docs', 'METHOD.md'), 'utf8') : ''))) {
    problems.push('F6 被证伪但 METHOD.md 未撤回该 claim');
  }
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · ') };
  return {
    status: 'PASS',
    detail: `F7 ${fresh.status} · ${fresh.flips}/${fresh.total} 扰动翻转 top-5（${fresh.status === 'REFUTED' ? 'F6 已撤回，报告如实' : '排序稳定'}）`,
  };
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const custom = args.find((a) => !a.startsWith('--'));
  const report = run();
  report.generatedAt = `${new Date().toISOString().slice(0, 10)} (deterministic content)`;
  if (check) {
    const r = checkReport(custom ? path.resolve(custom) : REPORT, report);
    process.stdout.write(`${r.status}  ${r.detail}\n`);
    process.exit(r.status === 'PASS' ? 0 : 1);
  }
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, md(report), 'utf8');
  process.stdout.write(`${report.status}  ${report.flips}/${report.total} perturbations flip top-5 → ${path.relative(ROOT, REPORT)}\n`);
  // 退出码 0 表示「实验成功执行并如实落盘」，不表示 claim 成立；REFUTED 是有效结果。
  process.exit(0);
}

if (require.main === module) main();
module.exports = { sha256, run, md, checkReport, perturbations, applyPerturbation, topKeys };
