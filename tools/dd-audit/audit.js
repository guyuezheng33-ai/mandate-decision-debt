'use strict';
/**
 * T2 · Decision Debt 独立审计 CLI（零外部模型、确定性、同输入同输出）。
 *
 * 吃一份归一化 bundle（JSON）或 seed 同款 CSV，按指定口径吐出分数与六行解释。
 * 不联网、不引入新依赖；判断全部复用 src/engine 纯函数，保证与应用内引擎逐条一致。
 *
 * 用法：
 *   node tools/dd-audit/audit.js --input <bundle.json|seed.csv> [--profile software]
 *        [--asOf 2026-11-28T00:00:00.000Z] [--format text|json] [--out file]
 *
 * 确定性口径：
 * - 条目按 issueKey 排序；输出字段顺序固定；不写运行时刻时间戳。
 * - asOf 必须显式给出（--asOf 或 bundle.asOf）；两者都缺时权威时间退回运行时刻，
 *   该输出不保证字节级复现（SPEC 第 9 节说明）。
 */
const fs = require('node:fs');
const path = require('node:path');
const { normalizeBundle } = require('../../src/engine/normalize');
const { getProfile } = require('../../src/engine/profiles');
const { summarize } = require('../../src/engine/score');
const { parseCsv, bundleFromRow } = require('../seed-bundles');

const PROFILES = ['software', 'launch', 'portfolio'];

function parseArgs(argv) {
  const opt = { input: null, profile: 'software', asOf: null, format: 'text', out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--input') opt.input = path.resolve(argv[++i]);
    else if (a === '--profile') opt.profile = argv[++i];
    else if (a === '--asOf') opt.asOf = argv[++i];
    else if (a === '--format') opt.format = argv[++i];
    else if (a === '--out') opt.out = path.resolve(argv[++i]);
    else throw new Error(`未知参数：${a}`);
  }
  if (!opt.input) throw new Error('必须提供 --input <json|csv>');
  if (!PROFILES.includes(opt.profile)) throw new Error(`profile 必须是 ${PROFILES.join('/')}`);
  if (!['text', 'json'].includes(opt.format)) throw new Error('format 必须是 text/json');
  return opt;
}

/** 把任意 JSON 出参拆成 bundle 数组。 */
function bundlesFromJson(text) {
  const data = JSON.parse(text);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.issues)) return data.issues;
  if (Array.isArray(data.items)) return data.items;
  return [data];
}

function loadBundles(inputPath, asOf) {
  const text = fs.readFileSync(inputPath, 'utf8');
  if (path.extname(inputPath).toLowerCase() === '.csv') {
    return parseCsv(text).map((row) => bundleFromRow(row, { asOf }));
  }
  return bundlesFromJson(text).map((raw) => normalizeBundle({ ...raw, asOf: raw.asOf ?? asOf }));
}

function trimSummary(s) {
  return {
    issueKey: s.issueKey,
    summary: s.summary,
    status: s.status,
    profile: s.profile,
    debt: s.debt,
    grade: s.grade,
    certainty: s.certainty,
    partial: s.partial,
    unknownWeight: s.unknownWeight,
    flagCount: s.flagCount,
    authority: {
      verdict: s.authority.verdict,
      owner: s.authority.owner,
      title: s.authority.title,
      url: s.authority.url,
      updatedAt: s.authority.updatedAt,
      daysSinceUpdate: s.authority.daysSinceUpdate,
    },
    flags: s.flags.map((f) => ({ primitive: f.primitive, severity: f.severity, weight: f.weight, label: f.label, detail: f.detail })),
    criteria: s.criteria.map((c) => ({ p: c.p, w: c.w, state: c.state, label: c.label, why: c.why })),
    coverage: s.coverage,
    source: s.source,
    degraded: s.degraded,
  };
}

function explainLine(c, flagByP) {
  const flag = flagByP.get(c.p);
  const detail = flag ? flag.detail : (c.why ? c.why : '');
  return `${c.p} ${c.label} [${c.state}] w=${c.w}${detail ? `: ${detail}` : ''}`;
}

function renderText(items) {
  const out = [];
  for (const s of items) {
    const flagByP = new Map(s.flags.map((f) => [f.primitive, f]));
    out.push(`${s.issueKey}  debt=${s.debt}  grade=${s.grade}  verdict=${s.authority.verdict}  coverage=${s.coverage.known}/${s.coverage.total}  certainty=${s.certainty}`);
    for (const c of s.criteria) out.push('  ' + explainLine(c, flagByP));
  }
  return out.join('\n') + '\n';
}

function audit(bundles, profileKey, asOf) {
  const profile = getProfile(profileKey, 'zh');
  const items = bundles.map((b) => trimSummary(summarize(b, profile)));
  items.sort((a, b) => a.issueKey.localeCompare(b.issueKey));
  return items;
}

async function main() {
  const opt = parseArgs(process.argv.slice(2));
  const bundles = loadBundles(opt.input, opt.asOf);
  const items = audit(bundles, opt.profile, opt.asOf);
  const rendered = opt.format === 'json' ? JSON.stringify(items, null, 2) + '\n' : renderText(items);
  if (opt.out) {
    fs.mkdirSync(path.dirname(opt.out), { recursive: true });
    fs.writeFileSync(opt.out, rendered, 'utf8');
  } else {
    process.stdout.write(rendered);
  }
}

if (require.main === module) {
  main().catch((e) => { console.error('dd-audit FAIL：' + e.message); process.exit(1); });
}

module.exports = { audit, loadBundles, trimSummary, explainLine, parseArgs, PROFILES };
