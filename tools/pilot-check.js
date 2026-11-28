'use strict';
/**
 * B1 · 真人 pilot 数据校验（描述统计前置闸门，不做假显著）。
 * 拒绝：KAN fixture 冒充真实 issue；ground truth 无来源；引语无同意；空行当完成。
 * 状态：FAIL（硬违规）/ INCOMPLETE（未跑满，诚实）/ PASS（20 行全填且合规）。
 * 用法：node tools/pilot-check.js  （PILOT_DIR 可覆盖，默认仓库 pilot/）
 */
const fs = require('node:fs');
const path = require('node:path');

function parseCsv(text) {
  const lines = String(text || '').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  return lines.slice(1).filter((l) => l.trim()).map((l) => {
    const cells = l.split(',');
    const o = {};
    head.forEach((h, i) => { o[h.trim()] = (cells[i] || '').trim(); });
    return o;
  });
}

function parseQuotes(text) {
  const blocks = String(text || '').split(/^## Q\d+/m).slice(1);
  return blocks.map((b) => {
    const get = (k) => { const m = b.match(new RegExp(`- ${k}:\\s*(.*)`)); return m ? m[1].trim() : ''; };
    return { quote: get('quote').replace(/^"|"$/g, ''), consent: get('consent'), confirmed: get('confirmed_wording') };
  });
}

function validatePilot({ scorecard, groundTruth, quotes }) {
  const rows = parseCsv(scorecard);
  const gt = parseCsv(groundTruth);
  const qs = parseQuotes(quotes);
  const problems = [];
  if (rows.length !== 20) problems.push(`scorecard 行数 ${rows.length} ≠ 20`);

  const gtByIssue = new Map(gt.map((g) => [g.issue_key, g]));
  let filled = 0;
  const condCount = { baseline: 0, mandate: 0 };
  for (const r of rows) {
    if (/^KAN-/i.test(r.issue_key)) problems.push(`fixture issue 冒充真实：${r.issue_key}`);
    const complete = r.issue_key && r.seconds_to_all_four && r.confidence_1_5
      && r.correct_owner && r.correct_record && r.correct_validity && r.correct_action;
    if (complete) {
      filled++;
      if (condCount[r.condition] !== undefined) condCount[r.condition]++;
      const g = gtByIssue.get(r.issue_key);
      if (!g) problems.push(`${r.issue_key} 无 ground truth 行`);
      else if (!g.source_url || !g.source_note || !g.authorized_by || !g.last_edited) {
        problems.push(`${r.issue_key} ground truth 缺可回查来源/授权人/修改日`);
      }
    }
  }
  for (const q of qs) {
    if (q.quote && (q.consent !== 'yes' || q.confirmed !== 'yes')) {
      problems.push(`引语无同意或未确认措辞：「${q.quote.slice(0, 20)}…」`);
    }
  }
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · '), filled };
  if (filled < 20 || condCount.baseline < 8 || condCount.mandate < 8) {
    return { status: 'INCOMPLETE', detail: `pilot incomplete：${filled}/20 行填满（baseline ${condCount.baseline}/10, mandate ${condCount.mandate}/10）；不写对比、不写百分比`, filled };
  }
  return { status: 'PASS', detail: `20/20 行填满，issue 全真实且有来源，引语均经同意`, filled };
}

function main() {
  const dir = process.env.PILOT_DIR || path.join(__dirname, '..', 'pilot');
  const read = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; };
  const r = validatePilot({ scorecard: read('scorecard.csv'), groundTruth: read('ground-truth.csv'), quotes: read('quotes.md') });
  console.log(`${r.status}  pilot  ${r.detail}`);
  process.exit(r.status === 'FAIL' ? 1 : 0);
}

if (require.main === module) main();
module.exports = { parseCsv, parseQuotes, validatePilot };