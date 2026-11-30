'use strict';
/**
 * T1 · seed 标注台（离线，零外部模型）。
 *
 * 每条样本展示：Jira key / 标题 / 引擎判定 + 分数拆解 / 缺失证据项 /
 * 与引擎判定不一致的候选标签 / 一行"凭什么这么判"。
 *
 * 交互：1 同意引擎判定 · 2 分歧另选标签 · 3 无法判断（留空）；可写 human_note。
 * 硬约束：
 * - 只写 human_label / human_note 两个字段，其余字段逐字保留，不改写引擎字段。
 * - 不自动填默认值：未选择就是空字符串。
 * - 中断后重跑自动从第一条未填样本继续；已填记录原样保留。
 *
 * 用法：
 *   node tools/label-ui/label.js                          # 交互，默认 seed-21.csv
 *   node tools/label-ui/label.js --seed <csv> --out <dir>
 *   node tools/label-ui/label.js --answers answers.json  # 非交互（自测/脚本化）
 *   node tools/label-ui/label.js --redo                   # 忽略已填记录重标
 */
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { parseCsv, bundleFromRow } = require('../seed-bundles');
const { getProfile } = require('../../src/engine/profiles');
const { summarize } = require('../../src/engine/score');

const ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_SEED = path.resolve(ROOT, '..', 'data-inbox', 'site', 'seed-21.csv');
const DEFAULT_OUT = path.join(__dirname, 'out');

const P_TO_LABEL = {
  P1: '无依据',
  P2: '依据过时',
  P3: '依据冲突',
  P4: '目标漂移',
  P5: '反复翻案',
  P6: '单人无复核',
};
const LABELS = Object.values(P_TO_LABEL);
const LABEL_TO_P = Object.fromEntries(LABELS.map((l, i) => [l, Object.keys(P_TO_LABEL)[i]]));

/** 与 pull-seed.js 同一套列顺序。 */
const COLS = [
  'issue_key', 'project', 'summary', 'status', 'status_category', 'created', 'updated',
  'status_changed_at', 'reopened_count', 'reopen_events', 'decision_page_ids',
  'decision_page_urls', 'decision_page_updated', 'decision_page_author',
  'decision_page_contributor_count', 'goal_id', 'goal_status', 'goal_updated', 'reviewer_ids',
  'review_event_dates', 'human_label', 'human_note',
];

const esc = (v) => {
  const s = String(v == null ? '' : v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** 跑引擎，产出标注台需要的只读视图（不回写任何引擎字段）。 */
function analyze(row, { profileKey = 'software', asOf } = {}) {
  const profile = getProfile(profileKey, 'zh');
  const bundle = bundleFromRow(row, { asOf });
  const s = summarize(bundle, profile);
  const hitPs = new Set(s.flags.map((f) => f.primitive));
  const engineLabel = s.topFlag ? P_TO_LABEL[s.topFlag.primitive] : '';
  const candidates = LABELS.filter((l) => !hitPs.has(LABEL_TO_P[l]));
  const missing = s.skipped.map((k) => `${k.primitive} ${k.label} (${k.reason})`);
  const rationale = s.flags.length
    ? s.flags[0].detail
    : s.coverage.known === 0
      ? '三条必需边都不可知，引擎不下结论'
      : '依据链可见，六条判据均未命中';
  return {
    issueKey: s.issueKey,
    summary: s.summary,
    status: s.status,
    verdict: s.authority.verdict,
    debt: s.debt,
    grade: s.grade,
    certainty: s.certainty,
    coverage: s.coverage,
    engineLabel,
    flags: s.flags.map((f) => ({
      p: f.primitive, label: f.label, weight: f.weight, severity: f.severity, detail: f.detail,
    })),
    criteria: s.criteria.map((c) => ({ p: c.p, w: c.w, state: c.state, label: c.label, why: c.why })),
    missing,
    candidates,
    rationale,
  };
}

/** 只覆盖 human_label / human_note；其余字段逐字保留。 */
function applyAnswer(row, answer) {
  const out = { ...row };
  out.human_label = answer.label || '';
  out.human_note = answer.note || '';
  return out;
}

function validateAnswer(answer, engineLabel) {
  if (!answer || ![1, 2, 3].includes(answer.choice)) {
    throw new Error(`choice 必须是 1/2/3：${JSON.stringify(answer)}`);
  }
  if (answer.choice === 1) return { label: engineLabel || '', note: answer.note || '' };
  if (answer.choice === 3) return { label: '', note: answer.note || '' };
  if (!LABELS.includes(answer.label)) {
    throw new Error(`分歧标签必须是 ${LABELS.join('/')} 之一：${answer.label}`);
  }
  return { label: answer.label, note: answer.note || '' };
}

function buildReport(records, analysisByKey, timingsMs) {
  let agree = 0;
  let disagree = 0;
  let blank = 0;
  const byLabel = {};
  for (const r of records) {
    const label = r.human_label || '';
    if (!label) { blank += 1; continue; }
    byLabel[label] = (byLabel[label] || 0) + 1;
    const engineLabel = analysisByKey.get(r.issue_key)?.engineLabel || '';
    if (label === engineLabel) agree += 1; else disagree += 1;
  }
  const answered = records.length - blank;
  const avgMs = timingsMs.length
    ? Math.round((timingsMs.reduce((a, b) => a + b, 0) / timingsMs.length) * 10) / 10
    : 0;
  return {
    total: records.length,
    answered,
    agree,
    disagree,
    blank,
    byLabel,
    avgSeconds: Math.round(avgMs) / 1000,
    timingsMs,
  };
}

function readExisting(outDir) {
  const p = path.join(outDir, 'labels.json');
  if (!fs.existsSync(p)) return [];
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return []; }
}

function writeOutputs(outDir, records, analysis, report) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'labels.json'), JSON.stringify(records, null, 2) + '\n', 'utf8');
  const head = COLS.join(',');
  const lines = [head, ...records.map((r) => COLS.map((c) => esc(r[c])).join(','))];
  fs.writeFileSync(path.join(outDir, 'labels.csv'), lines.join('\n') + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'analysis.json'), JSON.stringify(analysis, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

function parseArgs(argv) {
  const opt = { seed: DEFAULT_SEED, out: DEFAULT_OUT, answers: null, profile: 'software', asOf: null, redo: false };
  for (let i = 2; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--seed') opt.seed = path.resolve(argv[++i]);
    else if (a === '--out') opt.out = path.resolve(argv[++i]);
    else if (a === '--answers') opt.answers = argv[++i];
    else if (a === '--profile') opt.profile = argv[++i];
    else if (a === '--asOf') opt.asOf = argv[++i];
    else if (a === '--redo') opt.redo = true;
    else throw new Error(`未知参数：${a}`);
  }
  return opt;
}

function renderView(v) {
  const lines = [];
  lines.push(`\n=== ${v.issueKey} · ${v.summary} ===`);
  lines.push(`引擎判定：verdict=${v.verdict}  debt=${v.debt}  grade=${v.grade}  certainty=${v.certainty}  coverage=${v.coverage.known}/${v.coverage.total}`);
  for (const c of v.criteria) {
    lines.push(`  ${c.p} [${c.state}] w=${c.w} ${c.label}${c.why ? ` — ${c.why}` : ''}`);
  }
  if (v.missing.length) lines.push(`缺失证据：${v.missing.join('；')}`);
  if (v.candidates.length) lines.push(`候选分歧标签：${v.candidates.join(' / ')}`);
  lines.push(`凭什么这么判：${v.rationale}`);
  return lines.join('\n');
}

function askChoice(rl, v) {
  return new Promise((resolve) => {
    const prompt = v.engineLabel
      ? `\n[1] 同意引擎（${v.engineLabel}）  [2] 分歧另选  [3] 无法判断（留空）  > `
      : `\n[1] 同意引擎（无命中，留空）  [2] 分歧另选  [3] 无法判断（留空）  > `;
    rl.question(prompt, (raw) => {
      const choice = Number(String(raw).trim());
      if (choice === 2) {
        rl.question(`标签（1-${LABELS.length}）：${LABELS.map((l, i) => `${i + 1}=${l}`).join('，')}  > `, (n) => {
          const idx = Number(String(n).trim()) - 1;
          if (!LABELS[idx]) return resolve({ choice: 3, note: '' });
          rl.question('备注 human_note（可空，回车跳过）  > ', (note) => resolve({ choice: 2, label: LABELS[idx], note: note.trim() }));
        });
      } else if (choice === 3) {
        rl.question('备注 human_note（可空，回车跳过）  > ', (note) => resolve({ choice: 3, note: note.trim() }));
      } else {
        rl.question('备注 human_note（可空，回车跳过）  > ', (note) => resolve({ choice: 1, note: note.trim() }));
      }
    });
  });
}

async function main() {
  const opt = parseArgs(process.argv);
  if (!fs.existsSync(opt.seed)) { console.error(`找不到 seed：${opt.seed}`); process.exit(2); }
  const rows = parseCsv(fs.readFileSync(opt.seed, 'utf8'));

  const existing = opt.redo ? [] : readExisting(opt.out);
  const doneByKey = new Map(existing.map((r) => [r.issue_key, r]));
  let answers = null;
  if (opt.answers) {
    if (opt.answers.trim().startsWith('{')) {
      answers = JSON.parse(opt.answers);
    } else {
      const ansPath = path.resolve(opt.answers);
      if (!fs.existsSync(ansPath)) { console.error(`answers 不存在：${ansPath}`); process.exit(2); }
      answers = JSON.parse(fs.readFileSync(ansPath, 'utf8'));
    }
  }

  const records = [];
  const analysis = [];
  const analysisByKey = new Map();
  const timingsMs = [];
  const rl = answers ? null : readline.createInterface({ input: process.stdin, output: process.stdout });

  for (const row of rows) {
    const v = analyze(row, { profileKey: opt.profile, asOf: opt.asOf });
    analysis.push(v);
    analysisByKey.set(v.issueKey, v);
    const prior = doneByKey.get(v.issueKey);
    if (prior) {
      records.push(prior);
      continue;
    }
    const t0 = Date.now();
    let answer;
    if (answers) {
      answer = answers[row.issue_key] || { choice: 3 };
    } else {
      console.log(renderView(v));
      answer = await askChoice(rl, v);
    }
    const clean = validateAnswer(answer, v.engineLabel);
    timingsMs.push(Date.now() - t0);
    records.push(applyAnswer(row, clean));
  }

  if (rl) rl.close();
  const report = buildReport(records, analysisByKey, timingsMs);
  writeOutputs(opt.out, records, analysis, report);
  console.log(`\n标注完成：${report.answered}/${report.total} 已填 · 同意 ${report.agree} · 分歧 ${report.disagree} · 留空 ${report.blank} · 平均 ${report.avgSeconds} 秒/条`);
  console.log(`输出目录：${opt.out}`);
}

if (require.main === module) {
  main().catch((e) => { console.error('label-ui FAIL：' + e.message); process.exit(1); });
}

module.exports = { analyze, applyAnswer, validateAnswer, buildReport, LABELS, P_TO_LABEL, LABEL_TO_P, COLS };
