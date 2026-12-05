#!/usr/bin/env node
'use strict';

/**
 * 试点统计：只算描述量，不够样本就拒绝开口。
 *
 * 为什么写死在工具里而不是写在文档里：
 *   文档里"样本不足就别报数字"靠人自觉；这里把它变成 exit 码和一句 INCOMPLETE。
 *   一旦有人想提前写"快了 40%"，这条命令会先拒绝，再谈措辞。
 *
 *   node tools/pilot-stats.js            # 读 pilot/scorecard.csv
 *   node tools/pilot-stats.js <csv>      # 读指定文件
 *
 * 判定门槛（与 docs/IMPACT.md §5 的 stop rule 一致）：
 *   两个条件各至少 3 条填完的记录，且至少 3 个不同参与者。少于这个数，
 *   只打印缺多少，不打印任何中位数、不打印任何百分比。
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const MIN_PER_CONDITION = 3;
const MIN_PARTICIPANTS = 3;

const NUMERIC = ['seconds_to_owner', 'seconds_to_record', 'seconds_to_validity', 'seconds_to_all_four', 'confidence_1_5'];
const CORRECT = ['correct_owner', 'correct_record', 'correct_validity', 'correct_action'];

function parseCsv(text) {
  const lines = String(text || '').split(/\r?\n/).filter((l) => l.trim().length);
  if (!lines.length) return { header: [], rows: [] };
  const header = lines[0].split(',').map((h) => h.trim());
  const rows = [];
  for (const line of lines.slice(1)) {
    const cells = line.split(',');
    // 列数不对的行直接跳过：notes 里带逗号的行不该把统计带歪，也不该被静默当成数据。
    if (cells.length !== header.length) continue;
    const row = {};
    header.forEach((h, i) => {
      row[h] = (cells[i] || '').trim();
    });
    rows.push(row);
  }
  return { header, rows };
}

function isFilled(row) {
  return NUMERIC.some((k) => row[k] !== '' && row[k] != null)
    || CORRECT.some((k) => row[k] !== '' && row[k] != null);
}

function number(v) {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function truthy(v) {
  const s = String(v || '').toLowerCase();
  return s === '1' || s === 'y' || s === 'yes' || s === 'true' || s === 't';
}

function median(values) {
  const xs = values.filter((x) => x != null).slice().sort((a, b) => a - b);
  if (!xs.length) return null;
  const mid = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2;
}

function summarize(rows, condition) {
  const mine = rows.filter((r) => (r.condition || '').toLowerCase() === condition && isFilled(r));
  const out = { condition, n: mine.length, seconds: {}, correct: {}, participants: new Set() };
  for (const key of NUMERIC) out.seconds[key] = median(mine.map((r) => number(r[key])));
  for (const key of CORRECT) out.correct[key] = mine.filter((r) => truthy(r[key])).length;
  for (const r of mine) if (r.participant_id) out.participants.add(r.participant_id);
  return out;
}

/**
 * @returns {{ready:boolean, reason?:string, missing?:object, baseline?:object, mandate?:object}}
 */
function analyse(text) {
  const { rows } = parseCsv(text);
  const filled = rows.filter(isFilled);
  const baseline = summarize(filled, 'baseline');
  const mandate = summarize(filled, 'mandate');
  const participants = new Set(filled.map((r) => r.participant_id).filter(Boolean));

  const missing = {
    baseline: Math.max(0, MIN_PER_CONDITION - baseline.n),
    mandate: Math.max(0, MIN_PER_CONDITION - mandate.n),
    participants: Math.max(0, MIN_PARTICIPANTS - participants.size),
  };
  if (missing.baseline || missing.mandate || missing.participants) {
    return {
      ready: false,
      reason: 'INCOMPLETE',
      missing,
      counts: { filled: filled.length, rows: rows.length, participants: participants.size },
    };
  }
  return { ready: true, baseline, mandate, counts: { filled: filled.length, rows: rows.length, participants: participants.size } };
}

function sentences(result) {
  if (!result.ready) return [];
  const b = result.baseline;
  const m = result.mandate;
  const fmt = (v) => (v == null ? '—' : String(Math.round(v * 10) / 10));
  const out = [];
  out.push(
    `Time to a correct four-part answer (median of ${b.n} baseline / ${m.n} Mandate observations): `
      + `${fmt(b.seconds.seconds_to_all_four)}s baseline vs ${fmt(m.seconds.seconds_to_all_four)}s with Mandate.`,
  );
  out.push(
    `Answers right: owner ${b.correct.correct_owner}/${b.n} vs ${m.correct.correct_owner}/${m.n}; `
      + `record ${b.correct.correct_record}/${b.n} vs ${m.correct.correct_record}/${m.n}; `
      + `still valid ${b.correct.correct_validity}/${b.n} vs ${m.correct.correct_validity}/${m.n}.`,
  );
  out.push('Descriptive only: no p-values, no percentages, N is printed with every number.');
  return out;
}

function main(argv) {
  const src = argv[2] || path.join(ROOT, 'pilot', 'scorecard.csv');
  const text = fs.readFileSync(src, 'utf8');
  const result = analyse(text);
  if (!result.ready) {
    process.stdout.write(
      `${result.reason} · ${result.counts.filled}/${result.counts.rows} 行已填 · 参与者 ${result.counts.participants}\n`
        + `还缺：baseline ${result.missing.baseline} 条、mandate ${result.missing.mandate} 条、参与者 ${result.missing.participants} 人\n`
        + '样本不够就不出数：没有中位数，也没有百分比。\n',
    );
    return;
  }
  for (const line of sentences(result)) process.stdout.write(`${line}\n`);
}

if (require.main === module) main(process.argv);

module.exports = { parseCsv, analyse, sentences, median, MIN_PER_CONDITION, MIN_PARTICIPANTS };