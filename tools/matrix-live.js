'use strict';

/**
 * A6 · live 四端矩阵的默认入口：npm run matrix:live
 *
 * 默认 ISSUE=MOBL-57、MODE=live、OUT=docs/surface-matrix-live.md。
 * token 来源（按序）：
 *   1. 环境变量 JIRA_TOKEN
 *   2. JIRA_TOKEN_FILE 指向的文件
 *   3. API.txt two directories above the repo (owner-local convention: line 9, `AtlassianAPI<token>`)
 * 三者皆无 → 结构化报错退出码 2，绝不静默退回 fixture。
 *
 * 反例守卫：MODE 被改成 fixture 时本入口拒绝运行（live 可复现性不许被偷换）。
 */

const fs = require('node:fs');
const path = require('node:path');
const { runMatrix, render } = require('./surface-matrix');

const ROOT = path.resolve(__dirname, '..');

function readToken() {
  if (process.env.JIRA_TOKEN) return process.env.JIRA_TOKEN;
  const candidates = [
    process.env.JIRA_TOKEN_FILE,
    path.resolve(ROOT, '..', '..', 'API.txt'),
  ].filter(Boolean);
  for (const f of candidates) {
    if (!fs.existsSync(f)) continue;
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    for (const l of lines) {
      const m = l.match(/^AtlassianAPI\s*[:=]?\s*(\S+)/);
      if (m) return m[1];
    }
  }
  return null;
}

async function main() {
  if ((process.env.MODE || 'live') !== 'live') {
    console.error('matrix:live 拒绝 MODE!=live：live 可复现性不许被偷换为 fixture');
    process.exit(2);
  }
  const token = readToken();
  if (!token) {
    console.error('matrix:live needs JIRA_TOKEN (or JIRA_TOKEN_FILE, or API.txt two levels above the repo: line 9, AtlassianAPI<token>)');
    process.exit(2);
  }
  process.env.JIRA_TOKEN = token;
  const issueKey = process.env.ISSUE || 'MOBL-57';
  const out = process.env.OUT || path.join(ROOT, 'docs', 'surface-matrix-live.md');
  const result = await runMatrix({ issueKey, mode: 'live' });
  fs.writeFileSync(out, render(result), 'utf8');
  console.log(`matrix:live ${result.ok ? 'PASS' : 'FAIL'} · ${result.issueKey} · 四端全等=${result.ok} → ${path.relative(ROOT, out)}`);
  if (!result.ok) {
    console.error(`diffs: ${result.diffs.join(', ') || '(none)'} · errors: ${JSON.stringify(result.errors)}`);
    process.exit(1);
  }
}

main().catch((err) => { console.error(err && err.message ? err.message : err); process.exit(1); });
