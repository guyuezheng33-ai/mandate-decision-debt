'use strict';
/**
 * B2 · 真实站点 seed 拉取（骨架）。从 live Jira 拉 21 条真实 issue 的客观字段，
 * 写 data-inbox/site/seed-21-real.csv；human_label / human_note 留空，由研究者（owner）
 * 对照页面历史与 Jira 时间线填写——不来自产品输出，不预填。
 *
 * 不覆盖合成 seed-21.csv。**也不要用真实文件去替换它**：data-inbox/manifest.json 对它登记了
 * sha256，替换后 `npm run check` 的 probe 会红，`npm run corpus` 会把 docs/corpus-report.md
 * 改写成另一份语料的报告。真实标签走独立目录：
 *
 *   1. 拉取（会覆盖上一份 seed-21-real.csv，已填的标签先备份）：
 *        $env:JIRA_TOKEN="…"; node tools/pull-seed.js        # PowerShell
 *        JIRA_TOKEN=… node tools/pull-seed.js                 # bash
 *      （或自动读 ../../API.txt 第 9 行；LIMIT=21 可改条数）
 *   2. owner 只填最后两列 human_label / human_note（取值与模板见 ../seed-kit/README.md）。
 *   3. 重跑：powershell -File ../seed-kit/run-real-corpus.ps1
 *      → 在临时 inbox 上跑 `node tools/corpus-report.js <inbox> <out>`，报告写到
 *        ../outputs/corpus-report-real.md，不碰 docs/ 与 data-inbox/。
 *
 * 已知限制：本脚本只拉 summary/status/created/updated/issuelinks，不拉授权记录的日期与 owner，
 * 所以 MOBL-57 这类 Jira 原生授权记录在 seed 行里只剩一个 issue key（写进 decision_page_urls），
 * 引擎在这份 CSV 上会把它当「无依据」——与 live 跑批（stale）不同。比对标签时以
 * runs/real-audit-mobl-30.json 的 verdict 为准，run-real-corpus.ps1 会并列打印。
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'one-atlas-ngpq.atlassian.net';
const EMAIL = 'guyuezheng33@gmail.com';
const OUT = path.resolve(ROOT, '..', 'data-inbox', 'site', 'seed-21-real.csv');
const LIMIT = Number(process.env.LIMIT || 21);

function token() {
  if (process.env.JIRA_TOKEN) return process.env.JIRA_TOKEN.trim();
  if (process.env.JIRA_TOKEN_FILE) return fs.readFileSync(process.env.JIRA_TOKEN_FILE, 'utf8').trim();
  const api = path.resolve(ROOT, '..', '..', 'API.txt');
  if (fs.existsSync(api)) {
    const l = fs.readFileSync(api, 'utf8').split(/\r?\n/)[8] || '';
    return (l.replace(/^AtlassianAPI\s*[:=]?\s*/, '')).trim();
  }
  return '';
}

const COLS = ['issue_key', 'project', 'summary', 'status', 'status_category', 'created', 'updated', 'status_changed_at', 'reopened_count', 'reopen_events', 'decision_page_ids', 'decision_page_urls', 'decision_page_updated', 'decision_page_author', 'decision_page_contributor_count', 'goal_id', 'goal_status', 'goal_updated', 'reviewer_ids', 'review_event_dates', 'human_label', 'human_note'];
const esc = (v) => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

async function main() {
  const tk = token();
  if (!tk) { console.error('pull-seed FAIL：无 JIRA_TOKEN（env / JIRA_TOKEN_FILE / API.txt 第 9 行）'); process.exit(2); }
  const auth = 'Basic ' + Buffer.from(`${EMAIL}:${tk}`).toString('base64');
  const jql = encodeURIComponent('project = MOBL ORDER BY updated DESC');
  const url = `https://${SITE}/rest/api/3/search/jql?jql=${jql}&maxResults=${LIMIT}&fields=summary,status,created,updated,statuscategory,issuelinks`;
  const res = await fetch(url, { headers: { Authorization: auth, Accept: 'application/json' } });
  if (!res.ok) { console.error(`pull-seed FAIL：REST ${res.status} ${await res.text()}`); process.exit(1); }
  const data = await res.json();
  const issues = data.issues || [];
  const rows = [COLS.join(',')];
  for (const it of issues) {
    const f = it.fields || {};
    const links = (f.issuelinks || []).map((l) => (l.outwardIssue && l.outwardIssue.key) || '').filter(Boolean);
    const row = {
      issue_key: it.key, project: 'MOBL', summary: f.summary || '', status: (f.status && f.status.name) || '',
      status_category: (f.status && f.status.statusCategory && f.status.statusCategory.key) || '',
      created: f.created || '', updated: f.updated || '', decision_page_urls: links.join(';'),
      human_label: '', human_note: '',
    };
    rows.push(COLS.map((c) => esc(row[c])).join(','));
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, rows.join('\n') + '\n', 'utf8');
  console.log(`pull-seed PASS：${issues.length} 条真实 MOBL issue → ${path.relative(ROOT, OUT)}（human_label 留空待 owner）`);
}
main().catch((e) => { console.error('pull-seed FAIL：' + e.message); process.exit(1); });