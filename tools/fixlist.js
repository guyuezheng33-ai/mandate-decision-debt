'use strict';

/**
 * fixlist —— 把一次运行变成一张能导入 Jira 的待办表。
 *
 *   node tools/fixlist.js runs/real-audit-mobl-30.json --out preview/fixlist-mobl.csv
 *   node tools/fixlist.js runs/real-audit-mobl-30.json --out site/fixlist-mobl.csv --base https://one-atlas-ngpq.atlassian.net
 *
 * 不联网、不写 Jira：它只输出 CSV，由人决定要不要导入。
 * 这样"只读"不是一句文案，而是这个产品能做到写操作之前必须跨过的一道人手。
 *
 * 退出码：0 生成了清单 / 2 输入读不出条目。
 */

const fs = require('node:fs');
const path = require('node:path');
const { fixRowsOf, fixCsv } = require('../src/engine/fixlist');

function argOf(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function main() {
  const input = process.argv[2];
  if (!input || input.startsWith('--')) {
    console.error('usage: node tools/fixlist.js <run.json> [--out file.csv] [--base https://site.atlassian.net]');
    process.exit(2);
  }
  const doc = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8'));
  const items = Array.isArray(doc.rows) ? doc.rows : Array.isArray(doc.items) ? doc.items : null;
  if (!items) {
    console.error(`${input}: no rows[] or items[] — nothing to build a fix list from`);
    process.exit(2);
  }

  const projectKey = doc.project && (doc.project.key || doc.project.projectKey);
  const built = fixRowsOf(items, {
    base: argOf('--base', ''),
    at: argOf('--at', doc.generatedAt ? String(doc.generatedAt).slice(0, 10) : ''),
    projectKey: projectKey || '',
  });

  const csv = fixCsv(built.rows);
  const out = argOf('--out', '');
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(path.resolve(out), csv, 'utf8');
  } else {
    process.stdout.write(csv);
  }

  const byAction = {};
  for (const r of built.rows) byAction[r.verdict] = (byAction[r.verdict] || 0) + 1;
  const parts = Object.entries(byAction).map(([k, v]) => `${k} ${v}`);
  console.error(
    `fix list: ${built.rows.length} tasks from ${built.total} items (${parts.join(' · ') || 'none'})` +
      `${built.skipped ? ` · ${built.skipped} not actionable` : ''}` +
      `${out ? ` → ${out}` : ''}`,
  );
}

main();