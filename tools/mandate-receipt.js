'use strict';

/**
 * mandate —— 决策收据的命令行：build / verify / gate。
 *
 *   node tools/mandate-receipt.js build  --input runs/real-audit-mobl-30.json --out receipts/mobl.json
 *   node tools/mandate-receipt.js verify receipts/mobl.json
 *   node tools/mandate-receipt.js gate   --now receipts/this-week.json --since receipts/last-week.json
 *
 * 三个动作都不联网。verify 不需要 Jira、不需要 token、不需要这个仓库的依赖：
 * 它只重算文件里的算术、等级规则和内容哈希 —— 所以任何人都能在自己的机器上跑。
 *
 * 退出码：0 通过 / 1 不通过（CI 直接拿它当门禁）。
 */

const fs = require('node:fs');
const path = require('node:path');
const { normalizeBundle } = require('../src/engine/normalize');
const { getProfile } = require('../src/engine/profiles');
const { aggregate } = require('../src/engine/score');
const { buildReceipt, verifyReceipt, deltaOf, gate, releaseCall, releaseLine } = require('../src/engine/receipt');

function parseArgs(argv) {
  const [cmd, ...rest] = argv;
  const opt = { cmd, maxNew: 0, maxWorse: 0, json: false, out: null, at: null, profile: 'software' };
  for (let i = 0; i < rest.length; i += 1) {
    const a = rest[i];
    if (a === '--input') opt.input = path.resolve(rest[++i]);
    else if (a === '--out') opt.out = path.resolve(rest[++i]);
    else if (a === '--at') opt.at = rest[++i];
    else if (a === '--profile') opt.profile = rest[++i];
    else if (a === '--now') opt.now = path.resolve(rest[++i]);
    else if (a === '--since') opt.since = path.resolve(rest[++i]);
    else if (a === '--max-new') opt.maxNew = Number(rest[++i]);
    else if (a === '--max-worse') opt.maxWorse = Number(rest[++i]);
    else if (a === '--json') opt.json = true;
    else if (a.startsWith('--')) throw new Error(`unknown option: ${a}`);
    else if (!opt.file) opt.file = path.resolve(a);
    else throw new Error(`unexpected argument: ${a}`);
  }
  return opt;
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

/** 输入可以是：已聚合的扫描记录（含 aggregate）、bundle 数组、或单条 bundle。 */
function projectFromFile(p, profileKey) {
  const data = readJson(p);
  const profile = getProfile(profileKey, 'en');
  if (data && data.aggregate && Array.isArray(data.aggregate.items)) {
    const key = data.aggregate.projectKey || data.project || null;
    return { project: { ...data.aggregate, projectKey: key, profile: data.aggregate.profile || profile.key }, profile, scannedAt: data.generatedAt || null };
  }
  const raw = Array.isArray(data) ? data : Array.isArray(data?.issues) ? data.issues : Array.isArray(data?.items) ? data.items : [data];
  const bundles = raw.map((b) => normalizeBundle(b));
  return { project: aggregate(bundles, profile), profile, scannedAt: data?.generatedAt || null };
}

function printVerify(r, file) {
  const s = r.summary;
  const lines = [];
  lines.push(`${r.ok ? 'PASS' : 'FAIL'}  ${path.basename(file)}  ${s.projectKey ?? '?'} · ${s.profile ?? '?'} · ${s.at ?? '?'}`);
  lines.push(`      receipt ${r.id ?? '(none)'}`);
  lines.push(`      debt ${s.debt ?? 'null'} · grade ${s.grade ?? '?'} · ${s.counted}/${s.items} scored · ${s.unknown} unread`);
  if (r.warnings.length) for (const w of r.warnings) lines.push(`  note  ${w}`);
  if (r.problems.length) for (const p of r.problems) lines.push(`  bad   ${p}`);
  return lines.join('\n');
}

function printDelta(d) {
  const lines = [];
  if (d.comparable === false) return `NOT COMPARABLE: ${d.reason}`;
  lines.push(`from ${d.from.id ?? '(none)'} (${d.from.grade ?? '?'} · debt ${d.from.debt ?? 'null'})`);
  lines.push(`  to ${d.to.id ?? '(none)'} (${d.to.grade ?? '?'} · debt ${d.to.debt ?? 'null'})`);
  lines.push(`  added ${d.added.length} (carrying ${d.newDebt}) · worse ${d.worse.length} · better ${d.better.length} · removed ${d.removed.length}`);
  for (const a of d.added) lines.push(`    + ${a.key} ${a.grade} debt=${a.debt}${a.carrying ? '' : ' (clean)'}`);
  for (const w of d.worse) lines.push(`    ↑ ${w.key} ${w.fromGrade}→${w.toGrade} debt ${w.from}→${w.to}`);
  for (const b of d.better) lines.push(`    ↓ ${b.key} ${b.fromGrade}→${b.toGrade} debt ${b.from}→${b.to}`);
  for (const r of d.removed) lines.push(`    - ${r.key} (was ${r.grade} ${r.debt})`);
  return lines.join('\n');
}

function main() {
  const opt = parseArgs(process.argv.slice(2));

  if (opt.cmd === 'build') {
    if (!opt.input) throw new Error('build needs --input <scan.json>');
    const { project, profile, scannedAt } = projectFromFile(opt.input, opt.profile);
    const receipt = buildReceipt(project, profile, { at: opt.at || scannedAt || undefined });
    const text = JSON.stringify(receipt, null, 2) + '\n';
    if (opt.out) {
      fs.mkdirSync(path.dirname(opt.out), { recursive: true });
      fs.writeFileSync(opt.out, text, 'utf8');
      process.stdout.write(`${receipt.receiptId}  ${receipt.result.grade} · debt ${receipt.result.debt} · ${receipt.result.items?.length ?? receipt.items.length} items → ${path.relative(process.cwd(), opt.out)}\n`);
    } else {
      process.stdout.write(text);
    }
    return 0;
  }

  if (opt.cmd === 'verify') {
    if (!opt.file) throw new Error('verify needs a receipt file path');
    const r = verifyReceipt(readJson(opt.file));
    process.stdout.write((opt.json ? JSON.stringify(r, null, 2) : printVerify(r, opt.file)) + '\n');
    return r.ok ? 0 : 1;
  }

  if (opt.cmd === 'gate') {
    if (!opt.now) throw new Error('gate needs --now <this receipt>');
    const now = readJson(opt.now);
    if (!opt.since) {
      // 第一份收据是基线：没有可比的过去，就不该判"新增"。它只负责把今天钉住。
      process.stdout.write(`BASELINE  ${path.basename(opt.now)}  ${now.projectKey ?? '?'} · ${now.result?.grade ?? '?'} · debt ${now.result?.debt ?? 'null'} · ${now.receiptId ?? '(none)'}\n`);
      process.stdout.write('GATE PASS  first receipt recorded as the baseline (no --since, nothing to compare). The next handover needs --since before the gate means anything.\n');
      return 0;
    }
    const since = readJson(opt.since);
    const delta = deltaOf(now, since);
    const g = gate(delta, { maxNew: opt.maxNew, maxWorse: opt.maxWorse });
    if (opt.json) {
      process.stdout.write(JSON.stringify({ ...delta, gate: g }, null, 2) + '\n');
    } else {
      process.stdout.write(printDelta(delta) + '\n');
      // 两份收据不可比时，绝不能打出"new debt 28/0"这种数字：那是把两套项目强行相减的幻觉。
      process.stdout.write(
        delta.comparable === false
          ? 'GATE FAIL  not comparable — nothing was subtracted\n'
          : `${g.ok ? 'GATE PASS' : 'GATE FAIL'}  new debt ${delta.newDebt}/${g.limits.maxNew} · worse ${delta.worsened}/${g.limits.maxWorse}\n`,
      );
      for (const f of g.failures) process.stdout.write(`  ${f}\n`);
    }
    return g.ok ? 0 : 1;
  }

  if (opt.cmd === 'verdict') {
    // 一个文件一行，退出码是这条判决本身：SHIP 0 / BLOCK 1 / NO CALL 3。
    // 放在 CI 里，它比任何注解都直白——发布前跑一次，红就是红。
    if (!opt.file) throw new Error('verdict needs a receipt file path');
    const receipt = readJson(opt.file);
    const v = releaseCall(receipt);
    if (opt.json) {
      process.stdout.write(JSON.stringify({ file: path.basename(opt.file), project: receipt.projectKey ?? null, receiptId: receipt.receiptId ?? null, ...v }, null, 2) + '\n');
    } else {
      process.stdout.write(`${releaseLine(v)}  ${receipt.projectKey ?? '?'} · ${receipt.receiptId ?? '(none)'}\n`);
    }
    if (v.call === 'SHIP') return 0;
    return v.call === 'BLOCK' ? 1 : 3;
  }

  throw new Error(`unknown command: ${opt.cmd ?? '(none)'}; use build / verify / verdict / gate`);
}

if (require.main === module) {
  try {
    process.exitCode = main();
  } catch (e) {
    process.stderr.write('mandate FAIL：' + e.message + '\n');
    process.exitCode = 2;
  }
}

module.exports = { parseArgs, projectFromFile, printVerify, printDelta };