'use strict';
/**
 * B1 · pilot 描述统计（闸门通过后才出数；未跑满/硬违规一律不产对比结论）。
 *
 * 口径（与 docs/IMPACT.md §4–5 一致）：
 * - 只做描述统计：每条件的中位秒数、中位信心、全对行数；不报 p 值、置信区间、效率提升主张。
 * - N=5、20 观察；样本量太小，任何"显著更好"的说法都不允许从本脚本流出。
 * - 合规校验复用 tools/pilot-check.js：fixture 冒充、GT 无来源、引语无同意 → FAIL，stats 为 null。
 *
 * 用法：node tools/pilot-analysis.js [--out pilot/analysis.json]
 *   PILOT_DIR 可覆盖目录（默认仓库 pilot/）。
 */
const fs = require('node:fs');
const path = require('node:path');
const { validatePilot, parseCsv } = require('./pilot-check');

const CONDITIONS = ['baseline', 'mandate'];
const CORRECT_FIELDS = ['correct_owner', 'correct_record', 'correct_validity', 'correct_action'];

function toBool(v) {
  return String(v || '').trim().toLowerCase() === 'yes';
}

function median(nums) {
  const a = nums.map(Number).filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return null;
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

function conditionStats(rows, gtByIssue) {
  const n = rows.length;
  const num = (k) => rows.map((r) => Number(r[k])).filter(Number.isFinite);
  const allCorrect = rows.filter((r) => CORRECT_FIELDS.every((f) => toBool(r[f]))).length;
  const agreed = rows.filter((r) => {
    const gt = gtByIssue.get(r.issue_key);
    return gt && String(r.escalation_choice || '').trim() === String(gt.correct_action || '').trim();
  }).length;
  return {
    n,
    median_seconds_all_four: median(num('seconds_to_all_four')),
    median_seconds_to_owner: median(num('seconds_to_owner')),
    median_seconds_to_record: median(num('seconds_to_record')),
    median_seconds_to_validity: median(num('seconds_to_validity')),
    median_confidence: median(num('confidence_1_5')),
    row_correct: `${allCorrect}/${n}`,
    row_correct_rate: n ? allCorrect / n : null,
    escalation_agreement: `${agreed}/${n}`,
  };
}

/**
 * @param {{scorecard:string, groundTruth:string, quotes:string}} inputs
 * @returns {{status:'PASS'|'INCOMPLETE'|'FAIL', message:string, stats:object|null}}
 */
function analyze({ scorecard, groundTruth, quotes }) {
  if (!String(scorecard || '').trim()) {
    return { status: 'INCOMPLETE', message: 'pilot scorecard 为空：未跑满，不产对比统计', stats: null };
  }
  const check = validatePilot({ scorecard, groundTruth, quotes });
  if (check.status !== 'PASS') {
    return { status: check.status, message: check.detail, stats: null };
  }
  const rows = parseCsv(scorecard);
  const gtByIssue = new Map(parseCsv(groundTruth).map((g) => [g.issue_key, g]));
  const stats = Object.fromEntries(
    CONDITIONS.map((c) => [c, conditionStats(rows.filter((r) => r.condition === c), gtByIssue)]),
  );
  return {
    status: 'PASS',
    message: check.detail,
    stats,
    descriptive_only: true,
    note: 'N=5 描述统计；不报 p 值/置信区间/效率提升主张；样本不足时以 INCOMPLETE 上报。',
  };
}

function main() {
  const dir = process.env.PILOT_DIR || path.join(__dirname, '..', 'pilot');
  const read = (f) => {
    const p = path.join(dir, f);
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  };
  const result = analyze({
    scorecard: read('scorecard.csv'),
    groundTruth: read('ground-truth.csv'),
    quotes: read('quotes.md'),
  });
  const text = JSON.stringify(result, null, 2);
  const outIdx = process.argv.indexOf('--out');
  if (outIdx >= 0 && process.argv[outIdx + 1]) {
    fs.writeFileSync(path.resolve(process.argv[outIdx + 1]), `${text}\n`, 'utf8');
  }
  console.log(text);
  process.exit(result.status === 'FAIL' ? 1 : 0);
}

if (require.main === module) main();
module.exports = { analyze, conditionStats, median };
