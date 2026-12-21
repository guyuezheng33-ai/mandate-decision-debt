'use strict';

/**
 * submission-check · 提交面自检
 *
 * 工程闸门（full-check）证明代码能跑；这个脚本只回答一个问题：
 * **把这份材料原样交上去，评审会不会看到自相矛盾、占位符、或兑现不了的 claim。**
 *
 * 它不检查代码，只检查提交面：
 *   1. counts      文档里的断言数必须与 docs/verification.md 一致
 *   2. placeholders 提交稿/listing/manifest 里不能有未填的账号项
 *   3. fields      Devpost 必填字段与非空值
 *   4. bonuses     四个 bonus 的模块与材料逐一对得上
 *   5. banned      没有样本支撑的百分比、或"真实客户"类说法
 *   6. video       脚本时长 ≤ 5:00，且首帧在 Jira
 *   7. access      评审真的点得开（安装链接不是占位符）
 *   8. videoHost   Video 字段必须是 YouTube 公开链接（拒 catbox/Vimeo/Unlisted）
 *   9. sourceHonesty MCP 示例响应块必须自报 source；fixture 不许被称 live
 *  10. competitors  07 与 COMPETITORS.md 点名三个真实竞品 + Marketplace URL
 *
 * 退出码：0 = PASS 或只剩账号项（TODO）；1 = 有自相矛盾/假 claim（FAIL）
 *   干净 clone（07 不在仓库上一级）：输出 OWNER-DOCS-ABSENT 并退出 0，full-check 记 SKIP
 *   node tools/submission-check.js
 *   node tools/submission-check.js --strict   # TODO 也算失败（临提交前用）
 */

const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.resolve(ROOT, '..');
const STRICT = process.argv.includes('--strict');

const rows = [];
const record = (name, status, detail) => rows.push({ name, status, detail });

const read = (rel) => {
  const p = path.isAbsolute(rel) ? rel : path.join(ROOT, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
};
const readDoc = (name) => read(path.join(DOCS, name));

const devpost = readDoc('07_Devpost提交稿.md');
// 视频脚本的权威来源：06 原稿在 12-01 清理中被移除；12-01 重剪后的
// 唯一权威分镜是 repo 内 docs/VIDEO-CUT.md（10 镜头时间码 + 0:00 真实 Jira 首帧）。
// 06 若存在仍优先读它；缺失时回退 VIDEO-CUT，避免把「文件被删」误判成「脚本不合规」。
const script = (() => {
  const legacy = readDoc('06_视频脚本_90秒.md');
  if (legacy.trim()) return legacy;
  return read('docs/VIDEO-CUT.md');
})();
const listing = read('marketplace/listing.md');
const privacy = read('marketplace/privacy-policy.md');
const manifest = read('manifest.yml');
const verification = read('docs/verification.md');

// 0) 提交面材料（07/06）住在仓库上一级的 owner 工作区，干净 clone 上必然不在。
//    与 full-check 对 probe 的 SKIP 同一原则：缺的是材料，不是代码——
//    不能把「找不到文件」打扮成「材料不合规」。owner 工作区里 07 在，走完整 15 项。
if (!devpost.trim()) {
  process.stdout.write('SKIP  submission-docs  07_Devpost提交稿.md 在仓库外（owner 工作区）；干净 clone 跳过提交面检查\n');
  process.stdout.write('\nsubmission check  OWNER-DOCS-ABSENT · 提交面材料在 owner 工作区；在那里跑 npm run submission 得到完整 15 项\n');
  process.exit(0);
}

const countMatch = verification.match(/(\d+)\s+assertions\s+·\s+all passing/);
const VERIFY = countMatch ? Number(countMatch[1]) : null;

const { videoHostCheck, sourceHonestyCheck, competitorsCheck, bonusEvidenceCheck, installLinkCheck, galleryCheck, a7FieldsCheck, fiveCriteriaCheck } = require('./submission-rules');

// 1) 断言数：提交面文档里任何 "N assertions / N 条断言" 都必须等于证明文件的数字
{
  if (!VERIFY) {
    record('counts', 'FAIL', 'docs/verification.md 里找不到 "N assertions · all passing"');
  } else {
    const sources = [
      ['07', devpost],
      ['README', read('README.md')],
      ['README.zh', read('README.zh.md')],
      ['06', script],
      ['listing', listing],
    ];
    const bad = [];
    let seen = 0;
    for (const [name, text] of sources) {
      for (const m of text.matchAll(/(\d+)\s+(?:offline\s+)?assertions?|(\d+)\s*条断言/gi)) {
        seen += 1;
        const n = Number(m[1] || m[2]);
        if (n !== VERIFY) bad.push(`${name}:${n}`);
      }
    }
    record(
      'counts',
      bad.length ? 'FAIL' : 'PASS',
      bad.length ? `与 ${VERIFY} 不一致 → ${bad.join(', ')}` : `${seen} 处引用全部 = ${VERIFY}`
    );
  }
}

// 2) 账号类占位符：只扫会被评审看到的文件；作战文档（00/04/05）允许保留说明性占位
{
  const checks = [
    ['07 video', /\[YouTube[^\]]*\]|\[PASTE_YOUTUBE_WATCH_URL\]/.test(devpost)],
    ['07 marketplace ticket', /\[PASTE_MARKETPLACE_TICKET_OR_LISTING_URL\]/.test(devpost)],
    ['07 try-it-out', /\[Marketplace listing URL[^\]]*\]/.test(devpost)],
    ['07 repo', /\[GitHub[^\]]*\]/.test(devpost)],
    ['07 tester quote', /\{quote\}/.test(script)],
    ['manifest app.id', /REPLACE_AFTER_FORGE_REGISTER/.test(manifest)],
    ['manifest icon', /REPLACE_WITH_ICON_URL/.test(manifest)],
    ['listing email', /REPLACE_WITH_SUPPORT_EMAIL/.test(listing)],
    ['listing privacy URL', /REPLACE_WITH_PRIVACY_URL/.test(listing)],
    ['privacy email', /REPLACE_WITH_SUPPORT_EMAIL/.test(privacy)],
  ];
  const open = checks.filter(([, missing]) => missing).map(([name]) => name);
  record(
    'placeholders',
    open.length ? 'TODO' : 'PASS',
    open.length ? `${open.length} 项待账号/托管后填：${open.join(' · ')}` : '无占位符'
  );
}

// 3) Devpost 必填字段：值不能为空，也不能是模板括号
{
  // 07 的字段名是给人看的（Tagline 带长度说明、Category 叫"赛道"），按前缀匹配。
  const need = ['Project name', 'Tagline', '赛道', 'Bonus prizes', 'Video', 'Try it out', 'Repo'];
  const missing = [];
  const lines = devpost.split(/\r?\n/);
  for (const field of need) {
    const line = lines.find((l) => l.trim().startsWith(`| ${field}`));
    if (!line) missing.push(`${field}: 缺行`);
    else {
      const value = (line.split('|')[2] || '').trim();
      if (!value) missing.push(`${field}: 空`);
    }
  }
  record('fields', missing.length ? 'FAIL' : 'PASS', missing.length ? missing.join(' · ') : `${need.length} 个必填字段有值`);
}

// 4) 四个 bonus：模块在 manifest，材料在提交稿
{
  const moduleOk =
    /\n\s+rovo:agent:/.test(manifest) && /\n\s+rovo:mcp:/.test(manifest) && /-\s*read:graph:/.test(manifest);
  const named = ['Best Agents', 'Best MCP', 'Best TWG', 'Best Marketplace'].filter((b) => devpost.includes(b));
  const ok = moduleOk && named.length === 4;
  record(
    'bonuses',
    ok ? 'PASS' : 'FAIL',
    `${moduleOk ? 'agent+mcp+graph 在位' : '模块缺失'} · 提交稿点名 ${named.length}/4`
  );
}

// 5) 没有样本支撑的说法：只拦会被评审抓住的那几类
{
  // banned 只扫会被评审看到的提交文案。06 原稿被移除后 script 回退到内部制作
  // 文档 docs/VIDEO-CUT.md，其中的「禁止说所有行业/真实客户站点」是规则而非 claim，
  // 不应进入 banned 扫描；07 与 listing 才是评审可见面。
  const files = [['07', devpost], ['listing', listing]];
  const negated = /不能|不要|禁止|不得|never|don't|do not|avoid/i;
  const hits = [];
  for (const [name, text] of files) {
    for (const line of text.split(/\r?\n/)) {
      if (negated.test(line)) continue; // "不能说所有行业" 是规则，不是 claim
      const pct = /(\b\d{1,3}\s*%\s*(faster|less|fewer|reduction|improvement|increase)|效率\s*提升\s*\d+\s*%|返工\s*减少\s*\d+\s*%)/i;
      if (pct.test(line)) hits.push(`${name}: ${line.trim().slice(0, 60)}`);
      for (const phrase of ['all industries', '所有行业', 'real customer site', '真实客户站点']) {
        if (line.toLowerCase().includes(phrase.toLowerCase())) hits.push(`${name}: ${phrase}`);
      }
    }
  }
  record('banned', hits.length ? 'FAIL' : 'PASS', hits.length ? `无样本 claim：${hits.join(' | ')}` : '无百分比/全行业/真实客户类说法');
}

// 6) 视频：脚本必须 ≤ 5:00，且 0:00 在 Jira（评审第一眼要看出这是 Atlassian 平台）
{
  const times = [...script.matchAll(/(\d{1,2}):(\d{2})/g)].map((m) => Number(m[1]) * 60 + Number(m[2]));
  const max = times.length ? Math.max(...times) : null;
  const opensInJira = /0:00[^\n]*Jira|Jira[^\n]*0:00/.test(script);
  const ok = max !== null && max <= 300 && opensInJira;
  record(
    'video',
    ok ? 'PASS' : 'FAIL',
    `${max === null ? '脚本无时间码' : `最长 ${Math.floor(max / 60)}:${String(max % 60).padStart(2, '0')}（上限 5:00）`}` +
      ` · 首帧 ${opensInJira ? 'Jira' : '未见 Jira'}`
  );
}

// 7) 访问：Stage One 是 pass/fail —— 评审点不开，后面四项都不算分
{
  const row = devpost.split(/\r?\n/).find((l) => l.trim().startsWith('| Try it out |')) || '';
  const usable = /https?:\/\/\S+/.test(row) && !/\[/.test(row);
  record('access', usable ? 'PASS' : 'TODO', usable ? '安装/试用链接已填' : '安装链接仍是占位符（Stage One 风险）');
}

// 8) 视频托管：官方要 public 视频；catbox/Vimeo/Unlisted 一律拒绝（D6）
{
  const r = videoHostCheck(devpost, script);
  record('videoHost', r.status, r.detail);
}

// 9) 来源诚实：MCP 示例的每个响应块自报 source；fixture 不许被散文称 live（D6）
{
  const r = sourceHonestyCheck(read('docs/mcp-examples.md'));
  record('sourceHonesty', r.status, r.detail);
}

// 10) 竞品点名：07 与 COMPETITORS.md 必须出现五个真实产品 + Marketplace URL（D3；含最近邻 DecisionChain / Handoff Receipt）
{
  const r = competitorsCheck(devpost, read('docs/COMPETITORS.md'));
  record('competitors', r.status, r.detail);
}

// 11) bonus 凭证：勾选与真实 ticket/listing/证据指针一一对应（A3/A7）
{
  const r = bonusEvidenceCheck(devpost);
  record('bonusEvidence', r.status, r.detail);
}

// 12) 安装链接：排除已知死链；Try it out 走签名链接或自家短链 install.html（A4 · 2026-12-21）
{
  let shortlinkHtml = '';
  try { shortlinkHtml = read('site/install.html'); } catch { /* 缺文件时由规则判 FAIL */ }
  const r = installLinkCheck(devpost, shortlinkHtml);
  record('installLink', r.status, r.detail);
}

// 13) 图库：≥4 张 live，无 fixture 冒充（A5）
{
  const r = galleryCheck(devpost, read('docs/GALLERY.md'));
  record('gallery', r.status, r.detail);
}

// 14) Devpost 全字段齐备（A7，提交动作=owner）
{
  const r = a7FieldsCheck(devpost);
  record('a7Fields', r.status, r.detail);
}

// 15) 官方五维逐维对照（F8：评委按五维等权打分，07 必须逐维直接回应）
{
  const r = fiveCriteriaCheck(devpost);
  record('fiveCriteria', r.status, r.detail);
}

const width = Math.max(...rows.map((r) => r.name.length));
for (const r of rows) process.stdout.write(`${r.status.padEnd(4)}  ${r.name.padEnd(width)}  ${r.detail}\n`);

const fail = rows.filter((r) => r.status === 'FAIL');
const todo = rows.filter((r) => r.status === 'TODO');
process.stdout.write(
  `\nsubmission check  ${fail.length ? 'BLOCKED' : todo.length ? 'PENDING-PLACEHOLDERS' : 'READY'}` +
    `  · 通过 ${rows.length - fail.length - todo.length}/${rows.length} · 待填 ${todo.length} · 失败 ${fail.length}\n`
);
if (fail.length) process.exit(1);
if (STRICT && todo.length) {
  process.stdout.write('--strict：待填项也必须清零才允许提交\n');
  process.exit(1);
}
process.exit(0);
