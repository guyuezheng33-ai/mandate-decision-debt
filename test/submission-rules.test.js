'use strict';

/**
 * D6 · 提交面硬规则的反例测试。
 * 每条都是一个「如果实现放水就会漏过」的坏输入，必须被拒绝。
 */

const test = require('node:test');
const assert = require('node:assert');
const { videoHostCheck, sourceHonestyCheck, competitorsCheck, bonusEvidenceCheck, installLinkCheck, galleryCheck, a7FieldsCheck } = require('../tools/submission-rules');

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
  const r = installLinkCheck('| Try it out | https://telegra.ph/Install-Mandate-on-Jira-11-23 |\nhttp://6.12.0.0');
  assert.equal(r.status, 'FAIL');
});

test('installLink：Try it out 指向公开说明页且无死链 → PASS', () => {
  assert.equal(installLinkCheck('| Try it out | https://telegra.ph/Install-Mandate-on-Jira-11-23 |').status, 'PASS');
});

test('installLink：Try it out 缺失 → FAIL', () => {
  assert.equal(installLinkCheck('no link here').status, 'FAIL');
});

const GAL_OK = ['| 01 | preview/a.png | x | live |', '| 02 | preview/b.png | x | live |', '| 03 | preview/c.png | x | live |', '| 04 | preview/d.png | x | live |'].join('\n');

test('gallery：4 张 live + 07 引用 GALLERY.md → PASS', () => {
  assert.equal(galleryCheck('见 docs/GALLERY.md', GAL_OK).status, 'PASS');
});

test('gallery：live 行不足 4 → FAIL（A5 反例）', () => {
  const r = galleryCheck('见 docs/GALLERY.md', GAL_OK.split('\n').slice(0, 3).join('\n'));
  assert.equal(r.status, 'FAIL');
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
