'use strict';

/**
 * D6 · 提交面硬规则的反例测试。
 * 每条都是一个「如果实现放水就会漏过」的坏输入，必须被拒绝。
 */

const test = require('node:test');
const assert = require('node:assert');
const { videoHostCheck, sourceHonestyCheck, competitorsCheck, bonusEvidenceCheck, installLinkCheck, galleryCheck, a7FieldsCheck, fiveCriteriaCheck } = require('../tools/submission-rules');

const vp = (url) => `| Video | [90-second demo](${url}) — happy path included |\n`;

test('videoHost：catbox 直链必须 FAIL（上一轮漏检的根因）', () => {
  const r = videoHostCheck(vp('https://files.catbox.moe/l0iw16.mp4'), '');
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('catbox'));
});

test('videoHost：Vimeo 必须 FAIL', () => {
  assert.equal(videoHostCheck(vp('https://vimeo.com/123456'), '').status, 'FAIL');
});

test('videoHost：YouTube watch / youtu.be 短链 PASS', () => {
  assert.equal(videoHostCheck(vp('https://www.youtube.com/watch?v=abc123'), '').status, 'PASS');
  assert.equal(videoHostCheck(vp('https://youtu.be/abc123'), '').status, 'PASS');
});

test('videoHost：Video 字段无链接 FAIL', () => {
  assert.equal(videoHostCheck('| Video | 待上传 |\n', '').status, 'FAIL');
});

test('videoHost：肯定语境的 Unlisted 表述 FAIL，否定/规则语境放行', () => {
  const yes = videoHostCheck(vp('https://youtu.be/a'), '8. 上传 YouTube（Unlisted），标题 Mandate');
  assert.equal(yes.status, 'FAIL');
  const no = videoHostCheck(vp('https://youtu.be/a'), '8. 上传 YouTube 并设为 public（不接受 Unlisted 或私有链接）');
  assert.equal(no.status, 'PASS');
});

const sec = (prose, json) => `# page\n\n## Call X\n\n${prose}\n\n\`\`\`json\n${json}\n\`\`\`\n`;
const OK_FIXTURE = '{ "ok": true, "issueKey": "KAN-3", "source": "fixture" }';

test('sourceHonesty：fixture 块被散文称为 live 抓包 → FAIL', () => {
  const r = sourceHonestyCheck(sec('This is a live capture from the tenant.', OK_FIXTURE));
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('live'));
});

test('sourceHonesty：fixture 块如实标注 fixture port → PASS', () => {
  const r = sourceHonestyCheck(sec('Abridged; the real payload from the fixture port, not a mock-up.', OK_FIXTURE));
  assert.equal(r.status, 'PASS');
});

test('sourceHonesty：响应块不自报 source → FAIL', () => {
  const r = sourceHonestyCheck(sec('Response:', '{ "ok": true, "issueKey": "KAN-3" }'));
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('source'));
});

test('sourceHonesty：scan.source 也算自报；twg/rest 放行', () => {
  const scan = '{ "ok": true, "projectKey": "KAN", "scan": { "source": "rest", "cap": 8 } }';
  assert.equal(sourceHonestyCheck(sec('Response:', scan)).status, 'PASS');
  const twg = '{ "ok": true, "issueKey": "MOBL-57", "source": "twg" }';
  assert.equal(sourceHonestyCheck(sec('Live tenant response.', twg)).status, 'PASS');
});

test('sourceHonesty：没有任何响应块 → FAIL（空页不许蒙混）', () => {
  assert.equal(sourceHonestyCheck('# page\n\n## nothing\n\ntext only').status, 'FAIL');
});

const FULL_DEV = [
  'Group Sign-Off https://marketplace.atlassian.com/apps/1211104/group-sign-off-parallel-multi-approvals full decision history',
  'Approval Path https://marketplace.atlassian.com/apps/1220490/approval-path-for-jira Rovo agent',
  'SealDoc https://marketplace.atlassian.com/apps/2595855992/sealdoc-electronic-signatures-audit-trails Revert on Edit',
  'DecisionChain https://marketplace.atlassian.com/apps/291389670/decisionchain downstream impact',
  'Handoff Receipt https://marketplace.atlassian.com/apps/78864803/handoff-receipt-assignee-change-tracking-for-jira changelog',
].join('\n');
const FULL_COMP = FULL_DEV;

test('competitors：五名 + URL + 能力词齐全 → PASS', () => {
  assert.equal(competitorsCheck(FULL_DEV, FULL_COMP).status, 'PASS');
});

test('competitors：漏掉最近邻 DecisionChain → FAIL（2026-12-04 加严）', () => {
  const missing = FULL_DEV.replace(/^DecisionChain.*$/m, '');
  const r = competitorsCheck(missing, missing);
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('DecisionChain'));
});

test('competitors：漏掉接手留痕近邻 Handoff Receipt → FAIL（2026-12-07 加严）', () => {
  const missing = FULL_DEV.replace(/^Handoff Receipt.*$/m, '');
  const r = competitorsCheck(missing, missing);
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('Handoff Receipt'));
});

test('competitors：笼统写「它们不审计」而无真实能力词 → FAIL（B6 反例）', () => {
  const vague = FULL_DEV
    .replace('full decision history', 'they do not audit drift')
    .replace('Rovo agent', 'they do not audit drift')
    .replace('Revert on Edit', 'they do not audit drift')
    .replace('downstream impact', 'they do not audit drift')
    .replace('changelog', 'they do not audit drift');
  const r = competitorsCheck(vague, FULL_COMP);
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('能力词'));
});

test('competitors：07 不点名（某审批应用）→ FAIL', () => {
  const vague = FULL_DEV.replace('SealDoc', '某审批应用');
  const r = competitorsCheck(vague, FULL_COMP);
  assert.equal(r.status, 'FAIL');
});

test('competitors：07 缺任一 Marketplace URL → FAIL', () => {
  const noUrl = FULL_DEV.replace('https://marketplace.atlassian.com/apps/1220490/approval-path-for-jira', '(link)');
  assert.equal(competitorsCheck(noUrl, FULL_COMP).status, 'FAIL');
});

test('competitors：COMPETITORS.md 缺失 → FAIL', () => {
  assert.equal(competitorsCheck(FULL_DEV, '').status, 'FAIL');
});

const BONUS_BASE = 'Best Agents manifest.yml · Best MCP mcp-examples · Best TWG evidence.twg · Best Marketplace ';

test('bonusEvidence：勾 Best Marketplace 只有占位/will submit → FAIL（A7 反例）', () => {
  const r = bonusEvidenceCheck(BONUS_BASE + 'will submit [PASTE_MARKETPLACE_TICKET_OR_LISTING_URL]');
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('ticket'));
});

test('bonusEvidence：真实 listing URL 或 ticket 行带 URL → PASS', () => {
  assert.equal(bonusEvidenceCheck(BONUS_BASE + '\nReview ticket / listing URL: https://marketplace.atlassian.com/apps/1234567/mandate').status, 'PASS');
  assert.equal(bonusEvidenceCheck(BONUS_BASE + '\nReview ticket / listing URL: https://developer.atlassian.com/support/ticket/ABC-123').status, 'PASS');
});

test('bonusEvidence：只有竞品 marketplace 链接不算自家 listing → FAIL', () => {
  const r = bonusEvidenceCheck(BONUS_BASE + '\nGroup Sign-Off https://marketplace.atlassian.com/apps/1211104/x · SealDoc https://marketplace.atlassian.com/apps/2595855992/y');
  assert.equal(r.status, 'FAIL');
});

test('bonusEvidence：勾 Best MCP 却无 mcp-examples 指针 → FAIL', () => {
  const r = bonusEvidenceCheck('Best Agents manifest.yml · Best MCP · Best TWG evidence.twg');
  assert.equal(r.status, 'FAIL');
});

test('installLink：含死链 http://6.12.0.0 → FAIL（A4 反例）', () => {
  const r = installLinkCheck('| Try it out | https://developer.atlassian.com/console/install/af8ffd49-a3a0-4a5f-90ef-6b42f95038d0?signature=abc123&product=jira |\nhttp://6.12.0.0');
  assert.equal(r.status, 'FAIL');
});

// 2026-12-21：Devpost 的 Try it out 字段上限 255 字符，1442 字符的签名串塞不进去，
// 改走自家 Pages 的短链 site/install.html。新通路的边界在这里逐条钉死；
// 刻意**不新增 test() 用例**——对外文案（视频描述 / README / 站点 proofbar）锚定的是
// 47 套 / 470 条测试用例这个数，断言写进已有用例里同样每次运行都会跑到。
const SIGNED_LONG = 'https://developer.atlassian.com/console/install/af8ffd49-a3a0-4a5f-90ef-6b42f95038d0?signature='
  + 'A'.repeat(1400) + '&product=jira';
const SHORT = 'https://guyuezheng33-ai.github.io/mandate-decision-debt/install.html';
const SHORT_HTML = (u) => `<!doctype html><meta http-equiv="refresh" content="0; url=${u.replace(/&/g, '&amp;')}">`
  + `<a id="go" href="${u.replace(/&/g, '&amp;')}">Click here if you are not redirected</a>`
  + `<script>location.replace("${u}");</script>`;

test('installLink：Try it out 直接给副本 app 的签名链接 → PASS', () => {
  const line = '| Try it out | `https://developer.atlassian.com/console/install/af8ffd49-a3a0-4a5f-90ef-6b42f95038d0?signature=abc123&product=jira` |';
  assert.equal(installLinkCheck(line).status, 'PASS');

  // 通路 B：短链进 Try it out + 完整签名串进 Additional info（同一份 07）+ install.html 三保险且落点一致
  const doc = `| Try it out | ${SHORT} (255-limit friendly) |\n\nAdditional info:\n${SIGNED_LONG}\n`;
  assert.equal(installLinkCheck(doc, SHORT_HTML(SIGNED_LONG)).status, 'PASS');

  // 换票没同步：install.html 还指向上一张票 → 必须 FAIL，不能放行一张点不开的短链
  const stale = SHORT_HTML(SIGNED_LONG.replace('af8ffd49', 'bbbbbbbb'));
  assert.match(installLinkCheck(doc, stale).detail, /不一致/);

  // 短链但全文找不到完整签名串（评委拿不到可安装的票）→ FAIL
  assert.match(installLinkCheck(`| Try it out | ${SHORT} |`, SHORT_HTML(SIGNED_LONG)).detail, /找不到完整签名链接/);

  // 三保险缺一（只留 meta refresh，JS 与兜底链接都没有）→ FAIL
  const onlyMeta = `<!doctype html><meta http-equiv="refresh" content="0; url=${SIGNED_LONG.replace(/&/g, '&amp;')}">`;
  assert.match(installLinkCheck(doc, onlyMeta).detail, /三保险/);

  // 通路 A 的体检：签名串原样贴在 Try it out 里 → 1442 字符塞不进 255，必须 FAIL 并指向短链
  const over = installLinkCheck(`| Try it out | ${SIGNED_LONG} |`, '');
  assert.equal(over.status, 'FAIL');
  assert.match(over.detail, /255/);
  assert.match(over.detail, /install\.html/);
  assert.equal(SHORT.length, 68);
});

test('installLink：只剩旧 telegra.ph 说明页 → FAIL（页内按钮已失效）', () => {
  const r = installLinkCheck('| Try it out | https://telegra.ph/Install-Mandate-on-Jira-11-23 |');
  assert.equal(r.status, 'FAIL');
});

test('installLink：Try it out 缺失 → FAIL', () => {
  assert.equal(installLinkCheck('no link here').status, 'FAIL');
});

const GAL_OK = ['| 01 | preview/a.png | x | live |', '| 02 | preview/b.png | x | live |', '| 03 | preview/c.png | x | live |', '| 04 | preview/d.png | x | live |'].join('\n');

test('gallery：4 张 live + 07 引用 GALLERY.md → PASS', () => {
  assert.equal(galleryCheck('见 docs/GALLERY.md', GAL_OK).status, 'PASS');
  // 演示片里那一帧 fixture 面板的脚注逐字是 `source fixture · Sample data`，
  // 与图库同处一份文档不算"把截图说成示例数据"——这是 2026-12-17 收窄规则的原因。
  const v7 = '按 docs/GALLERY.md 的六槽清单上传；0:30 唯一一帧 fixture 面板 KAN-3（`Sample data`）';
  assert.equal(galleryCheck(v7, GAL_OK).status, 'PASS');
});

test('gallery：live 行不足 4 → FAIL（A5 反例）', () => {
  const r = galleryCheck('见 docs/GALLERY.md', GAL_OK.split('\n').slice(0, 3).join('\n'));
  assert.equal(r.status, 'FAIL');
  // 收窄不等于放宽：同一小句里"图库第 4 张是 Sample data 截图"仍然要红。
  assert.equal(galleryCheck('图库第 4 张：Sample data 示例项目截图。', GAL_OK).status, 'FAIL');
});

test('gallery：07 仍含 fixture 04-project-sample → FAIL', () => {
  assert.equal(galleryCheck('docs/GALLERY.md 04-project-sample.png', GAL_OK).status, 'FAIL');
});

const A7_OK = ['| 赛道 | Software Teams |', '## 2. Elevator pitch', '## 4. What it does', '## 11.6 AI 使用披露', '## 10. Built with', 'Atlassian Forge', 'Best Agents Best MCP Best TWG Best Marketplace'].join('\n');

test('a7Fields：赛道+描述+AI披露+Built with+4 bonus 齐 → PASS', () => {
  assert.equal(a7FieldsCheck(A7_OK).status, 'PASS');
});

test('a7Fields：赛道非 Software Teams → FAIL（A7 反例）', () => {
  const r = a7FieldsCheck(A7_OK.replace('Software Teams', 'Solo'));
  assert.equal(r.status, 'FAIL');
});

test('a7Fields：缺 AI 披露 → FAIL', () => {
  const r = a7FieldsCheck(A7_OK.replace('## 11.6 AI 使用披露', '## 11.6 other'));
  assert.equal(r.status, 'FAIL');
});

test('a7Fields：勾 Best Marketplace 但 REPLACE_WITH_ 残留 → FAIL', () => {
  const r = a7FieldsCheck(A7_OK + '\nREPLACE_WITH_X');
  assert.equal(r.status, 'FAIL');
});

const FIVE_OK = [
  '## 1.5 How this answers the five judging criteria',
  '1. Technological Implementation — 329 assertions across 43 suites',
  '2. Design — count band',
  '3. Potential Impact — 28 with no record, 1,703-day-old approval',
  '4. Innovation/Idea — 0 of 30',
  '5. Presentation — 80-second demo',
  '',
  '## 2. Elevator pitch',
].join('\n');

test('fiveCriteria：五维齐全 + 证据数字 → PASS', () => {
  assert.equal(fiveCriteriaCheck(FIVE_OK).status, 'PASS');
});

test('fiveCriteria：缺 §1.5 整节 → FAIL（F8 反例）', () => {
  assert.equal(fiveCriteriaCheck('## 2. Elevator pitch\nno criteria section').status, 'FAIL');
});

test('fiveCriteria：删掉 Potential Impact 一维 → FAIL', () => {
  const r = fiveCriteriaCheck(FIVE_OK.replace(/3\. Potential Impact.*\n/, ''));
  assert.equal(r.status, 'FAIL');
  assert.ok(r.detail.includes('Potential Impact'));
});

test('fiveCriteria：五维只剩空标题、无证据数字 → FAIL（防退化）', () => {
  const empty = ['## 1.5 five criteria', '1. Technological Implementation', '2. Design', '3. Potential Impact', '4. Innovation/Idea', '5. Presentation', '', '## 2. next'].join('\n');
  assert.equal(fiveCriteriaCheck(empty).status, 'FAIL');
});

test('fiveCriteria：维度写在 §2 之后不算（只认 §1.5 节内）', () => {
  const misplaced = '## 2. Elevator pitch\nTechnological Design Potential Impact Innovation/Idea Presentation 28 1,703 0 of 30 80-second 329 assertions';
  assert.equal(fiveCriteriaCheck(misplaced).status, 'FAIL');
});
