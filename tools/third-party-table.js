'use strict';

/**
 * 陌生站点对照表：把四份匿名跑批（我们都不拥有）的同一组数字打出来。
 *
 * 为什么要有它：作品里"我们会在别人的项目上也跑"是一句话，而这句话最容易被
 * 评委当成空话。这里把四份已归档的 run 现算成一张表——每个站点都必须是
 * **匿名**（没有 token）、**我们不拥有**、**0 条编造 finding**。
 *
 * 纪律：
 *   - 只读 `runs/` 里已提交的 JSON，不联网、不重跑；
 *   - 站点主机名写在 EXPECT 里并被断言：换错文件会直接报错，而不是安静地出一张好看的表；
 *   - 任何一份 run 只要出现 missing / stale（即"编造了一条 finding"），退出码 1；
 *   - 输出可被 `--check` 与 `docs/THIRD-PARTY.md` 里的表格逐字对比，防止文档漂移。
 *
 * 用法：
 *   node tools/third-party-table.js            # 打印 markdown 表
 *   node tools/third-party-table.js --check    # 与 docs/THIRD-PARTY.md 比对
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DOC = path.join(ROOT, 'docs', 'THIRD-PARTY.md');
const BEGIN = '<!-- third-party:begin -->';
const END = '<!-- third-party:end -->';

// 站点 → 部署形态。Cloud 与 Data Center 的 REST 面不同（v3 search/jql vs v2 search），
// 四份 run 里两种都跑过，这张表就是"换一种部署也照样只读、照样拒绝乱判"的证据。
const RUNS = [
  { label: 'KAFKA', file: 'runs/real-audit-kafka-30.json', host: 'issues.apache.org', deployment: 'Data Center' },
  { label: 'SPARK', file: 'runs/thirdparty-spark-30.json', host: 'issues.apache.org', deployment: 'Data Center' },
  { label: 'CONF', file: 'runs/thirdparty-conf-30.json', host: 'jira.atlassian.com', deployment: 'Cloud' },
  { label: 'JENKINS', file: 'runs/thirdparty-jenkins-30.json', host: 'issues.jenkins.io', deployment: 'Data Center' },
];

// 我们自己拥有的站点，出现在这张表里就是混淆证据，必须拒绝。
const OURS = /one-atlas-ngpq|guyuezheng33\.atlassian\.net/i;

function readRun(entry) {
  const abs = path.join(ROOT, entry.file);
  const j = JSON.parse(fs.readFileSync(abs, 'utf8'));
  const rows = Array.isArray(j.rows) ? j.rows : [];
  const findings = rows.filter((r) => r.verdict === 'missing' || r.verdict === 'stale').length;
  const scored = j.aggregate?.countedCount ?? 0;
  const items = j.sample?.fetched ?? rows.length;
  return {
    label: entry.label,
    host: String(j.site || '').replace(/^https?:\/\//, '').replace(/\/.*$/, ''),
    deployment: entry.deployment,
    items,
    scored,
    findings,
    unknown: rows.length - scored,
    at: j.generatedAt,
  };
}

function build() {
  const rows = RUNS.map(readRun);
  const problems = [];
  rows.forEach((r, i) => {
    const want = RUNS[i];
    if (r.host !== want.host) problems.push(`${r.label}: host is ${r.host}, expected ${want.host}`);
    if (OURS.test(r.host)) problems.push(`${r.label}: ${r.host} is one of our tenants — not third-party evidence`);
    if (r.items !== 30) problems.push(`${r.label}: ${r.items} items, expected 30`);
    if (r.findings !== 0) problems.push(`${r.label}: ${r.findings} findings on a site we do not own — must be 0`);
    if (r.scored !== 0) problems.push(`${r.label}: ${r.scored} scored, expected 0 (no readable records there)`);
    if (!r.at) problems.push(`${r.label}: missing generatedAt — an undated run is not evidence`);
  });

  const hosts = new Set(rows.map((r) => r.host));
  const items = rows.reduce((n, r) => n + r.items, 0);
  const scored = rows.reduce((n, r) => n + r.scored, 0);
  const findings = rows.reduce((n, r) => n + r.findings, 0);

  const lines = [];
  lines.push(BEGIN);
  lines.push('');
  lines.push('| project | host | Jira | items | scored | findings invented |');
  lines.push('|---|---|---|---|---|---|');
  rows.forEach((r) => {
    lines.push(`| ${r.label} | \`${r.host}\` | ${r.deployment} | ${r.items} | ${r.scored} | ${r.findings} |`);
  });
  lines.push('');
  lines.push(
    `**${rows.length} projects · ${hosts.size} Jira deployments · ${items} items · ${scored} scored · ${findings} findings invented.**`
  );
  lines.push('');
  lines.push(END);
  return { text: lines.join('\n'), rows, problems, items, scored, findings, hosts: hosts.size };
}

function main() {
  const r = build();
  if (r.problems.length) {
    console.error('THIRD-PARTY TABLE REFUSED');
    r.problems.forEach((p) => console.error('  ' + p));
    process.exit(1);
  }
  if (!process.argv.includes('--check')) {
    console.log(r.text);
    return;
  }
  const doc = fs.readFileSync(DOC, 'utf8');
  const a = doc.indexOf(BEGIN);
  const b = doc.indexOf(END);
  if (a < 0 || b < 0) {
    console.error(`docs/THIRD-PARTY.md is missing the ${BEGIN} / ${END} markers`);
    process.exit(1);
  }
  const inDoc = doc.slice(a, b + END.length);
  if (inDoc.replace(/\r\n/g, '\n').trim() !== r.text.replace(/\r\n/g, '\n').trim()) {
    console.error('docs/THIRD-PARTY.md drifted from the archived runs');
    console.error('run: node tools/third-party-table.js (and paste the block back in)');
    process.exit(1);
  }
  console.log(
    `third-party table OK  ${r.rows.length} projects · ${r.hosts} hosts · ${r.items} items · ${r.scored} scored · ${r.findings} findings`
  );
}

if (require.main === module) main();

module.exports = { build, RUNS, BEGIN, END };