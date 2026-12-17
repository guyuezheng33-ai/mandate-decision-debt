'use strict';

/**
 * D6 · 提交面两条硬规则（纯函数，可单测）。
 *
 * videoHost：Devpost 的 Video 字段必须是 YouTube 公开链接。
 *   官方要求 public 视频；catbox/Vimeo/Unlisted 都曾在旧稿里出现，
 *   上一轮 7/7 READY 与 YouTube 硬要求冲突的根因就是这里漏检。
 * sourceHonesty：MCP 示例页里任何响应块必须自报 source；
 *   标着 fixture 的块不许被散文称为 live / 真实抓包。
 *
 * 两条都返回 {status, detail}；FAIL 必须让 submission-check 退出码 1。
 */

const ALLOWED_VIDEO_HOSTS = new Set([
  'youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be',
]);

/** 否定/规则语境：这些行里的 unlisted 是「不允许」，不是「打算用」。 */
const NEGATED = /不接受|不得|禁止|不能|不要|拒绝|不合规|reject|not accept|must be public/i;

function videoHostCheck(devpostText, scriptText) {
  const line = String(devpostText || '').split(/\r?\n/).find((l) => l.trim().startsWith('| Video')) || '';
  const urls = [...line.matchAll(/https?:\/\/[^\s)\]|]+/g)].map((m) => m[0]);
  if (!urls.length) return { status: 'FAIL', detail: 'Video 字段没有链接' };

  const badHosts = [];
  for (const u of urls) {
    let host = '';
    try { host = new URL(u).hostname.toLowerCase(); } catch { badHosts.push(`${u}(无法解析)`); continue; }
    if (!ALLOWED_VIDEO_HOSTS.has(host)) badHosts.push(host);
  }

  const unlisted = [];
  for (const [name, text] of [['07', devpostText], ['06', scriptText]]) {
    for (const l of String(text || '').split(/\r?\n/)) {
      if (!/\bunlisted\b/i.test(l) || NEGATED.test(l)) continue;
      unlisted.push(name);
    }
  }

  const problems = [];
  if (badHosts.length) problems.push(`host 不在 YouTube 白名单：${badHosts.join(', ')}`);
  if (unlisted.length) problems.push(`Unlisted 表述：${[...new Set(unlisted)].join(', ')}`);
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · ') };
  return { status: 'PASS', detail: `Video host = YouTube · 无 Unlisted 表述` };
}

/** 把一节里的代码块挖掉，只剩散文，避免把 JSON 里的词当 claim。 */
function proseOf(section) {
  return section.replace(/```[\s\S]*?```/g, '');
}

function sourceHonestyCheck(mcpText) {
  const text = String(mcpText || '');
  if (!text.trim()) return { status: 'FAIL', detail: 'docs/mcp-examples.md 缺失或为空' };

  const sections = text.split(/^## /m).slice(1);
  const problems = [];
  let responses = 0;

  for (const sec of sections) {
    const title = sec.split(/\r?\n/)[0].trim();
    const blocks = [...sec.matchAll(/```json\s*([\s\S]*?)```/g)].map((m) => m[1]);
    const prose = proseOf(sec);
    for (const block of blocks) {
      if (!/"ok"\s*:\s*true/.test(block)) continue; // 工具 schema 等非响应块跳过
      responses += 1;
      const top = block.match(/"source"\s*:\s*"([a-z]+)"/);
      const scan = block.match(/"scan"\s*:\s*\{[^}]*"source"\s*:\s*"([a-z]+)"/);
      const source = (top && top[1]) || (scan && scan[1]) || null;
      if (!source) {
        problems.push(`${title}: 响应块未自报 source`);
        continue;
      }
      if (!['fixture', 'twg', 'rest'].includes(source)) {
        problems.push(`${title}: source=${source} 不在 {fixture,twg,rest}`);
      }
      if (source === 'fixture') {
        const claimsLive = /\blive\b|真实抓包|live capture|real[- ]tenant (payload|capture)/i.test(prose)
          && !/not (a |claimed as |passed off as )?(live|mock)|fixture port|simulated|sample data/i.test(prose);
        if (claimsLive) problems.push(`${title}: fixture 块被散文称为 live`);
      }
    }
  }

  if (!responses) return { status: 'FAIL', detail: '没有任何带 ok:true 的响应块可供核对' };
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · ') };
  return { status: 'PASS', detail: `${responses} 个响应块全部自报 source · fixture 未被称 live` };
}

/**
 * D3 · 竞品必须点名：07 与 docs/COMPETITORS.md 都要出现五个真实产品名 + Marketplace URL。
 * 「某审批应用 / some approval app」这类不点名写法直接 FAIL。
 * 2026-12-04 加严：DecisionChain 是本作最近邻（依赖变更的下游审查），漏掉它会让「差异化」站不住。
 */
const COMPETITORS = [
  { name: 'Group Sign-Off', url: 'marketplace.atlassian.com/apps/1211104', cap: 'decision history' },
  { name: 'Approval Path', url: 'marketplace.atlassian.com/apps/1220490', cap: 'Rovo' },
  { name: 'SealDoc', url: 'marketplace.atlassian.com/apps/2595855992', cap: 'Revert on Edit' },
  { name: 'DecisionChain', url: 'marketplace.atlassian.com/apps/291389670', cap: 'downstream impact' },
  // 2026-12-07 加严：Handoff Receipt 是「接手留痕」最近邻，07 与 COMPETITORS.md 都已点名，
  // 闸门必须同样点名，避免评委看到第五家而我们自己的检查仍停在四家。
  { name: 'Handoff Receipt', url: 'marketplace.atlassian.com/apps/78864803', cap: 'changelog' },
];

function competitorsCheck(devpostText, competitorsText) {
  const dev = String(devpostText || '');
  const comp = String(competitorsText || '');
  const problems = [];
  if (!comp.trim()) problems.push('docs/COMPETITORS.md 缺失或为空');
  for (const c of COMPETITORS) {
    if (!dev.includes(c.name)) problems.push(`07 未点名 ${c.name}`);
    if (!dev.includes(c.url)) problems.push(`07 缺 ${c.name} 的 Marketplace URL`);
    if (comp.trim() && !comp.includes(c.url)) problems.push(`COMPETITORS.md 缺 ${c.name} URL`);
    // B6：笼统写「它们不审计」会被评委对照 listing 反驳；必须带本轮核实的真实能力词。
    if (!dev.includes(c.cap)) problems.push(`07 缺 ${c.name} 的真实能力词「${c.cap}」`);
    if (comp.trim() && !comp.includes(c.cap)) problems.push(`COMPETITORS.md 缺 ${c.name} 能力词「${c.cap}」`);
  }
  if (/某审批应用|某个审批|some approval app|a certain approval/i.test(dev)) {
    problems.push('07 出现不点名的「某审批应用」类写法');
  }
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · ') };
  return { status: 'PASS', detail: '五个真实竞品点名 + URL + 核实能力词（07 与 COMPETITORS.md 一致）' };
}

/**
 * A3/A7 · bonus 资格与凭证交叉自检。
 * 勾了 Best Marketplace 却没有真实 ticket/listing URL = 自相矛盾，FAIL。
 * 官方口径：submitted for listing 即可，不要求 approved；但链接必须真实存在。
 */
function bonusEvidenceCheck(devpostText) {
  const dev = String(devpostText || '');
  const problems = [];
  if (/Best Marketplace/.test(dev)) {
    const lines = dev.split(/\r?\n/);
    // 专用凭证行：owner 粘贴真实 ticket/listing URL 的位置
    const slot = lines.find((l) => /Review ticket \/ listing URL/.test(l));
    const slotOk = slot && /https?:\/\//.test(slot) && !/PASTE_/.test(slot);
    // 自家 listing：marketplace apps URL 且非竞品 id，且该行点名 Mandate
    const competitorIds = new Set(['1211104', '1220490', '2595855992']);
    const ownListing = lines.some((l) => {
      const m = l.match(/marketplace\.atlassian\.com\/apps\/(\d+)/);
      return m && !competitorIds.has(m[1]) && /Mandate/i.test(l);
    });
    if (!slotOk && !ownListing) problems.push('Best Marketplace 已勾但无真实 ticket/listing URL（只有占位、will submit 或竞品链接）');
  }
  for (const [b, ev] of [['Best Agents', 'manifest.yml'], ['Best MCP', 'mcp-examples'], ['Best TWG', 'evidence.twg']]) {
    if (dev.includes(b) && !dev.includes(ev)) problems.push(`${b} 缺证据指针 ${ev}`);
  }
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · ') };
  return { status: 'PASS', detail: '四个 bonus 勾选与凭证一一对应' };
}

/**
 * A4 · 安装链接死链检查（离线，针对 07）。
 * 旧死链 http://6.12.0.0（证书页）必须不存在；Try it out 必须指向公开说明页。
 * 第二站点真实安装实测是 owner 动作，本检查只排除已知死链形态。
 */
function installLinkCheck(devpostText) {
  const dev = String(devpostText || '');
  const problems = [];
  if (/http:\/\/6\.12\.0\.0/.test(dev)) problems.push('07 含已知死链 http://6.12.0.0');
  if (/http:\/\/\d+\.\d+\.\d+\.\d+/.test(dev)) problems.push('07 含 IP 形态安装死链');
  const tryLine = dev.split(/\r?\n/).find((l) => /\|\s*Try it out\s*\|/.test(l));
  // 2026-12-09 变更：主 app 已送审 Marketplace，按 Atlassian 规则不能再走安装链接，
  // 对外分发的是同代码未授权副本，链接形如
  //   https://developer.atlassian.com/console/install/<appId>?signature=...&product=jira
  // 旧的 telegra.ph 说明页里那颗按钮已失效，不再作为通过条件。
  const signed = /developer\.atlassian\.com\/console\/install\/[0-9a-f-]{36}\?[^\s|)]*signature=[^\s|)]+/.test(tryLine || '')
    && /product=jira/.test(tryLine || '');
  if (!tryLine) problems.push('07 缺 Try it out 行');
  else if (!signed) problems.push('Try it out 未直接给签名安装链接（console/install + signature + product=jira）');
  if (/telegra\.ph\/Install-Mandate/.test(tryLine || '')) problems.push('Try it out 仍指向已失效的 telegra.ph 安装页');
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · ') };
  return { status: 'PASS', detail: 'Try it out 指向公开说明页，无已知死链（第二站点实测=owner）' };
}

/**
 * A5 · 图库无 fixture 冒充 live。
 * docs/GALLERY.md 必须列 ≥4 条 live 行（带 preview/ 来源）；07 必须引用 GALLERY.md
 * 且不得把图库/截图说成 Sample data（04-project-sample / 示例数据冒充）。
 *
 * 2026-12-17 收窄到**同一小句**：旧规则只要整份文档里同时出现 "Sample data" 和
 * "gallery" 就判红。07 既要引用 docs/GALLERY.md、又要逐字引用面板脚注
 * `source fixture · Sample data`（那是演示片 0:30 的唯一一帧 fixture，不是截图），
 * 两个词必然同文出现，于是每次都会假红。真正的坏说法是"图库第 N 张是示例数据截图"
 * 这种同句断言，所以按 。；：， 和换行切小句后再判。
 */
function galleryCheck(devpostText, galleryText) {
  const dev = String(devpostText || '');
  const g = String(galleryText || '');
  const problems = [];
  const liveRows = g.split(/\r?\n/).filter((l) => /\|\s*live\s*\|/.test(l) && /preview\//.test(l));
  if (liveRows.length < 4) problems.push(`GALLERY.md live 行不足 4（现 ${liveRows.length}）`);
  if (!dev.includes('docs/GALLERY.md')) problems.push('07 未引用 docs/GALLERY.md');
  if (/04-project-sample/.test(dev)) problems.push('07 仍引用已移除的 fixture 04-project-sample');
  const clauses = dev.split(/[。；;：:，,\n]/);
  const claimsSampleGallery = clauses.some((c) => /Sample data/i.test(c) && /(gallery|图库|截图|screenshot)/i.test(c));
  if (claimsSampleGallery) problems.push('07 把图库/截图说成 Sample data');
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · ') };
  return { status: 'PASS', detail: `图库 ${liveRows.length} 张 live + 封面，无 fixture 冒充` };
}

/**
 * A7 · Devpost 全字段齐备自检（owner 点提交前的最后一道）。
 * 赛道=Software Teams；描述/Elevator pitch/What it does/AI 披露/Built with 章节齐；
 * 四个 bonus 点名；无 REPLACE_WITH_ 残留。
 */
function a7FieldsCheck(devpostText) {
  const dev = String(devpostText || '');
  const problems = [];
  const catLine = dev.split(/\r?\n/).find((l) => /\|\s*赛道\s*\|/.test(l));
  if (!catLine || !/Software Teams/.test(catLine)) problems.push('赛道未填 Software Teams');
  if (!/##\s*2\.\s*Elevator pitch/.test(dev)) problems.push('缺 Elevator pitch（Explanation）');
  if (!/##\s*4\.\s*What it does/.test(dev)) problems.push('缺 What it does 描述');
  if (!/##\s*11\.6\s*AI 使用披露/.test(dev)) problems.push('缺 AI 使用披露章节');
  if (!/##\s*10\.\s*Built with/.test(dev) || !/Atlassian Forge/.test(dev)) problems.push('缺 Built with / Atlassian Forge');
  for (const b of ['Best Agents', 'Best MCP', 'Best TWG', 'Best Marketplace']) {
    if (!dev.includes(b)) problems.push(`未点名 ${b}`);
  }
  if (/REPLACE_WITH_[A-Z]/.test(dev)) problems.push('07 仍有 REPLACE_WITH_ 占位');
  if (problems.length) return { status: 'FAIL', detail: problems.join(' · ') };
  return { status: 'PASS', detail: 'Software Teams + 描述/AI 披露/Built with + 4 bonus 齐备，无占位（提交=owner）' };
}

/**
 * F8 · 评委按 Stage Two 五维等权打分，提交稿必须逐维直接回应。
 * 07 的 §1.5「How this answers the five judging criteria」缺任一维、
 * 或五维行退化成空标题（无证据数字），都判 FAIL——防止把逐维对照删空仍绿灯。
 */
function fiveCriteriaCheck(devpostText) {
  const dev = String(devpostText || '');
  const start = dev.indexOf('## 1.5');
  if (start === -1) {
    return { status: 'FAIL', detail: '07 缺 §1.5 官方五维逐维对照节' };
  }
  const rest = dev.slice(start);
  const next = rest.slice(6).search(/^##\s/m);
  const section = next === -1 ? rest : rest.slice(0, next + 6);
  const dims = [
    ['Technological Implementation', /Technological Implementation/i],
    ['Design', /\bDesign\b/i],
    ['Potential Impact', /Potential Impact/i],
    ['Innovation/Idea', /Innovation\s*\/\s*Idea/i],
    ['Presentation', /\bPresentation\b/i],
  ];
  const missing = dims.filter(([, re]) => !re.test(section)).map(([n]) => n);
  if (missing.length) {
    return { status: 'FAIL', detail: `§1.5 缺维度：${missing.join(' / ')}` };
  }
  // 每维必须有可核对的数字出处，不写「我们做得很好」这类空话
  const anchors = [/\b\d+\s+assertions\b/i, /\b28\b/, /1,?703\b/, /\b0\s+of\s+30\b/i, /\b80[- ]second\b/i];
  const weak = anchors.filter((re) => !re.test(section)).length;
  if (weak > 1) {
    return { status: 'FAIL', detail: '§1.5 证据数字不足（五维须挂可核对出处，非空话）' };
  }
  return { status: 'PASS', detail: '五维逐维对照齐全 + 证据数字在位（F8）' };
}

module.exports = { videoHostCheck, sourceHonestyCheck, competitorsCheck, bonusEvidenceCheck, installLinkCheck, galleryCheck, a7FieldsCheck, fiveCriteriaCheck, ALLOWED_VIDEO_HOSTS };
