'use strict';

/**
 * 权限口径自洽：代码要用什么、manifest 声明了什么、差的那一条为什么允许差。
 *
 * 2026-11-24 的教训：decisions 边要求 `read:graph:page:confluence`，而 Jira 托管的
 * Forge app 拿不到跨产品 Confluence 令牌（401 / 500 UNAVAILABLE_TOKEN_ERROR，整条链
 * 跟着报错）。撤掉这条 scope 之后 app 才稳定，代价是 decisions 边永久 scope-missing。
 *
 * 于是这里守的不是"零差异"，而是"差异必须被说清楚"：
 *   - 少声明一条 → 只有在 KNOWN_GAPS 里登记过的才放行，其余一律红；
 *   - 多声明一条 → 没有边消费的 scope 也一律红（评审会问“你要它干什么”）；
 *   - KNOWN_GAPS 与实际差异必须完全相等 → 谁把 scope 加回去、或把登记删掉，都红。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { EDGE_SCOPE, capabilitiesOf } = require('../src/ports/evidence.twg');

const ROOT = path.join(__dirname, '..');
const MANIFEST = fs.readFileSync(path.join(ROOT, 'manifest.yml'), 'utf8');

/**
 * 已知且已接受的缺口。每一条都必须能指向真实现场证据，否则它就只是"懒得改"。
 * 改动这里等于改产品承诺：同时要改 manifest.yml 注释、07 的 Best TWG 段、
 * docs/ARCHITECTURE.md §权限。
 */
const KNOWN_GAPS = [
  {
    edge: 'decisions',
    scope: 'read:graph:page:confluence',
    why: 'Jira 托管的 Forge app 拿不到跨产品 Confluence 令牌（2026-11-24 真站点 401 / 500 UNAVAILABLE_TOKEN_ERROR）',
  },
];

// scope 列表在 permissions.scopes 下，形如 `    - read:jira-work`；注释行不算声明。
function declaredScopes() {
  const lines = MANIFEST.split('\n');
  const start = lines.findIndex((l) => /^permissions:\s*$/.test(l));
  assert.notEqual(start, -1, 'manifest.yml 里找不到 permissions 段');
  const out = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break; // 回到顶层键，permissions 段结束
    const m = line.match(/^\s*-\s+([a-z][\w:.-]*)\s*$/);
    if (m) out.push(m[1]);
  }
  return out;
}

function edgeRequirements() {
  const rows = [];
  for (const [edge, required] of Object.entries(EDGE_SCOPE)) {
    for (const scope of required) rows.push({ edge, scope });
  }
  return rows;
}

test('未被登记的 scope 缺口一条都不许有', () => {
  const declared = new Set(declaredScopes());
  const known = new Set(KNOWN_GAPS.map((g) => `${g.edge}|${g.scope}`));
  const unexpected = edgeRequirements()
    .filter((r) => !declared.has(r.scope) && !known.has(`${r.edge}|${r.scope}`))
    .map((r) => `${r.edge} 需要 ${r.scope}，manifest 里没有，也没在 KNOWN_GAPS 登记`);
  assert.deepEqual(unexpected, [], `权限缺口没有交代：\n${unexpected.join('\n')}`);
});

test('KNOWN_GAPS 必须与真实差异完全相等（加回去、删登记都红）', () => {
  const declared = new Set(declaredScopes());
  const actual = edgeRequirements()
    .filter((r) => !declared.has(r.scope))
    .map((r) => `${r.edge}|${r.scope}`)
    .sort();
  const documented = KNOWN_GAPS.map((g) => `${g.edge}|${g.scope}`).sort();
  assert.deepEqual(
    actual,
    documented,
    '声明与登记不一致：若 manifest 已加上该 scope，请同时删掉 KNOWN_GAPS 条目并更新 07 / ARCHITECTURE 的措辞'
  );
});

test('声明了没人消费的 scope 为 0', () => {
  const consumed = new Set(Object.values(EDGE_SCOPE).flat());
  const idle = declaredScopes().filter((s) => s.startsWith('read:graph:') && !consumed.has(s));
  assert.deepEqual(idle, [], `manifest 声明了没有边消费的 graph scope：\n${idle.join('\n')}`);
});

test('缺口的后果是"诚实降级"，不是"整条链报错"', () => {
  const caps = capabilitiesOf(declaredScopes().filter((s) => s.startsWith('read:graph:')));
  assert.equal(caps.decisions, false, 'decisions 边在没有 page scope 时必须判为不可用');
  assert.equal(caps.goals, true, 'goals 边只依赖 issue scope，必须可用');
  assert.equal(caps.reviewTraces, true, 'reviewTraces 边只依赖 user scope，必须可用');
});

test('REST 降级路径需要的 read:jira-work 仍在', () => {
  assert.ok(declaredScopes().includes('read:jira-work'), 'read:jira-work 是降级路径的地基，不能删');
});

test('写入 scope 仍未打开（v1 只读承诺）', () => {
  const writes = declaredScopes().filter((s) => s.startsWith('write:'));
  assert.deepEqual(writes, [], `v1 声明了写入 scope，与 README 的只读承诺冲突：${writes.join(', ')}`);
});