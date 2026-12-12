#!/usr/bin/env node
'use strict';

/**
 * Devpost 稿件里的版本号与断言数，是否还对得上仓库的现状。
 *
 *   node tools/devpost-claims.js                      # 默认读 ../07_Devpost提交稿.md
 *   node tools/devpost-claims.js --file <path>
 *
 * 为什么要有它：线上 Devpost 正文改不动（Cloudflare + 需 owner 登录），
 * 于是"正文里的数字"是唯一会悄悄过期、又没人会在意的字段。
 * 一个过期版本号（6.25.0 写着，线上跑 6.30.0）在评委眼里不是笔误，
 * 是"作者自己都不看自己的产物"。
 *
 * 单一口径来源：
 *   - 生产版本 ← docs/STATUS.md 的 "production **X.Y.Z**"
 *   - 断言数   ← docs/verification.md 的 "N assertions"
 * 允许出现的例外：Marketplace 送审版本（写清 "under review" / "送审" 的段落）。
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DEFAULT_FILE = path.join(ROOT, '..', '07_Devpost提交稿.md');

function argOf(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function productionVersion() {
  const status = fs.readFileSync(path.join(ROOT, 'docs', 'STATUS.md'), 'utf8');
  const m = status.match(/production\s*\*\*(\d+\.\d+\.\d+)\*\*/);
  return m ? m[1] : null;
}

function assertionCount() {
  const doc = fs.readFileSync(path.join(ROOT, 'docs', 'verification.md'), 'utf8');
  const m = doc.match(/(\d+)\s+assertions/i);
  return m ? Number(m[1]) : null;
}

function reviewVersions(text) {
  // 送审版本允许与生产不同，但必须是"这一句在讲送审"，而不是顺带提到 review。
  // 同一行里若还写着 production build / 线上版本，那个版本号就是生产版本，不给豁免。
  const allowed = new Set();
  for (const line of text.split(/\r?\n/)) {
    if (!/under review|in review|送审|listing|ECOHELP/i.test(line)) continue;
    if (/production build|current production|线上版本|production\s*\*\*/i.test(line)) continue;
    for (const m of line.matchAll(/\b6\.\d+\.\d+\b/g)) allowed.add(m[0]);
  }
  return allowed;
}

/** 描述"线上正文仍是旧数字"的那几行，本来就该出现旧数字。 */
function isAboutTheLivePage(line) {
  return /线上正文|live page still|still says|已知偏差|deviation/i.test(line);
}

function main() {
  const file = argOf('--file', DEFAULT_FILE);
  const prod = productionVersion();
  const asserts = assertionCount();
  if (!prod || !asserts) {
    console.log('cannot read the source of truth (STATUS.md / verification.md)');
    process.exitCode = 1;
    return;
  }
  if (!fs.existsSync(file)) {
    console.log(`skip: ${file} not found (the exported copy lives outside the repo)`);
    return;
  }
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  const allowed = reviewVersions(text);
  const problems = [];

  const wants = new Set([prod]);
  for (const m of text.matchAll(/\b6\.\d+\.\d+\b/g)) {
    const v = m[0];
    if (wants.has(v)) continue;
    if (allowed.has(v)) continue;
    const lineNo = text.slice(0, m.index).split(/\r?\n/).length;
    if (isAboutTheLivePage(lines[lineNo - 1] || '')) continue;
    problems.push(`line ${lineNo}: version ${v} — production is ${prod}`);
  }

  for (const m of text.matchAll(/(\d{2,4})\s+assertions?/gi)) {
    const n = Number(m[1]);
    if (n === asserts) continue;
    const lineNo = text.slice(0, m.index).split(/\r?\n/).length;
    problems.push(`line ${lineNo}: "${m[0]}" — verification.md says ${asserts}`);
  }

  // 套数 = test/*.test.js 的文件数；写死成 52 的句子会在加测试那天过期。
  const suites = fs.readdirSync(path.join(ROOT, 'test')).filter((f) => f.endsWith('.test.js')).length;
  for (const m of text.matchAll(/(\d{1,3})\s+suites?/gi)) {
    const n = Number(m[1]);
    if (n === suites) continue;
    const lineNo = text.slice(0, m.index).split(/\r?\n/).length;
    problems.push(`line ${lineNo}: "${m[0]}" — there are ${suites} test files`);
  }

  console.log(`devpost claims: production ${prod} · ${asserts} assertions · ${lines.length} lines scanned`);
  if (problems.length) {
    console.log('STALE:\n' + [...new Set(problems)].join('\n'));
    process.exitCode = 1;
    return;
  }
  console.log('all numbers agree');
}

if (require.main === module) main();
module.exports = { productionVersion, assertionCount };