'use strict';
// T2 · Decision Debt 公开契约 + 独立 CLI 对照测试。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { audit, loadBundles, explainLine, parseArgs } = require('../tools/dd-audit/audit');
const { normalizeBundle } = require('../src/engine/normalize');
const { summarize } = require('../src/engine/score');
const { getProfile } = require('../src/engine/profiles');

const FIXTURES = path.join(__dirname, '..', 'src', 'fixtures');
const FIXTURE_SEED = path.join(__dirname, 'fixtures', 'inbox', 'seed-21.csv');
const AS_OF = '2026-11-20T00:00:00.000Z';

function fixtureBundles() {
  return fs.readdirSync(FIXTURES)
    .filter((f) => f.endsWith('.json'))
    .map((f) => normalizeBundle(JSON.parse(fs.readFileSync(path.join(FIXTURES, f), 'utf8'))));
}

test('schema：JSON 可解析，且声明 input / output 两段', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'schemas', 'decision-debt.schema.json'), 'utf8'));
  assert.ok(schema.definitions.criterion);
  assert.ok(schema.properties.input && schema.properties.output);
  assert.deepEqual(schema.definitions.criterion.properties.p.enum, ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']);
});

test('对照：CLI 审计结果与引擎 summarize 逐字段一致（debt / grade / 六条判据状态）', () => {
  const bundles = fixtureBundles();
  const items = audit(bundles, 'software', AS_OF);
  const soft = getProfile('software');
  assert.equal(items.length, bundles.length);
  for (const item of items) {
    const direct = summarize(bundles.find((b) => b.issueKey === item.issueKey), soft);
    assert.equal(item.debt, direct.debt, `${item.issueKey} debt`);
    assert.equal(item.grade, direct.grade, `${item.issueKey} grade`);
    for (const c of item.criteria) {
      const d = direct.criteria.find((x) => x.p === c.p);
      assert.equal(c.state, d.state, `${item.issueKey} ${c.p} state`);
      assert.equal(c.w, d.w, `${item.issueKey} ${c.p} weight`);
    }
  }
});

test('确定性：同一 fixture JSON 跑两次，JSON 输出字节级相同', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-audit-'));
  const json = path.join(dir, 'bundles.json');
  fs.writeFileSync(json, JSON.stringify(fixtureBundles(), null, 2));
  const auditJs = path.join(__dirname, '..', 'tools', 'dd-audit', 'audit.js');
  const run = () => execFileSync(process.execPath, [auditJs, '--input', json, '--asOf', AS_OF, '--format', 'json'], { encoding: 'utf8' });
  assert.equal(run(), run());
});

test('CSV 输入：21 条 seed 全部可审计，分数在 0–100，六条判据齐全', () => {
  const bundles = loadBundles(FIXTURE_SEED, AS_OF);
  assert.equal(bundles.length, 21);
  const items = audit(bundles, 'software', AS_OF);
  for (const item of items) {
    assert.ok(item.debt >= 0 && item.debt <= 100, `${item.issueKey} debt=${item.debt}`);
    assert.equal(item.criteria.length, 6);
  }
});

test('三值抑制：三条边全 unknown → grade unknown，判据全 unknown，不报命中', () => {
  const blind = normalizeBundle({
    key: 'BLIND-1',
    summary: 'no evidence at all',
    edges: {
      decisions: { state: 'unknown', items: [], reason: 'E_SCOPE' },
      goals: { state: 'unknown', items: [], reason: 'E_SCOPE' },
      reviewTraces: { state: 'unknown', items: [], reason: 'E_SCOPE' },
    },
  });
  const [item] = audit([blind], 'software', AS_OF);
  assert.equal(item.grade, 'unknown');
  assert.ok(item.criteria.every((c) => c.state === 'unknown'));
  assert.equal(item.flagCount, 0);
});

test('天花板：software 口径所有 fixture 债务分 ≤ 71', () => {
  const items = audit(fixtureBundles(), 'software', AS_OF);
  for (const item of items) assert.ok(item.debt <= 71, `${item.issueKey} debt=${item.debt} 超天花板`);
});

test('口径切换：launch / portfolio 被接受，输出 profile 与入参一致', () => {
  for (const profile of ['launch', 'portfolio']) {
    const [item] = audit(fixtureBundles().slice(0, 1), profile, AS_OF);
    assert.equal(item.profile, profile);
  }
  assert.throws(() => parseArgs(['--input', 'x.json', '--profile', 'nope']), /profile/);
});

test('文本解释：每条目表头一行 + P1..P6 六行，行内含状态与权重', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-audit-text-'));
  const json = path.join(dir, 'bundles.json');
  fs.writeFileSync(json, JSON.stringify(fixtureBundles(), null, 2));
  const auditJs = path.join(__dirname, '..', 'tools', 'dd-audit', 'audit.js');
  const text = execFileSync(process.execPath, [auditJs, '--input', json, '--asOf', AS_OF], { encoding: 'utf8' });
  const lines = text.trim().split('\n');
  const headers = lines.filter((l) => l.includes('debt='));
  assert.equal(headers.length, 5);
  for (const p of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']) {
    assert.ok(lines.some((l) => l.includes(` ${p} `)), `缺 ${p} 行`);
  }
});

test('explainLine：hit 带 detail，unknown 带 why，clear 无多余冒号', () => {
  const flagByP = new Map([['P2', { detail: '依据页 2026-09-02 改过' }]]);
  const hit = explainLine({ p: 'P2', label: '变更未传导', state: 'hit', w: 20, why: null }, flagByP);
  assert.match(hit, /\[hit\] w=20: 依据页/);
  const unk = explainLine({ p: 'P5', label: '反复翻案', state: 'unknown', w: 10, why: 'issue-no-reopen-count' }, flagByP);
  assert.match(unk, /\[unknown\] w=10: issue-no-reopen-count/);
  const clear = explainLine({ p: 'P3', label: '依据冲突', state: 'clear', w: 15, why: null }, flagByP);
  assert.match(clear, /\[clear\] w=15$/);
});

test('无新依赖：audit.js 只 require 内置模块与仓库内引擎/映射', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'dd-audit', 'audit.js'), 'utf8');
  const requires = [...src.matchAll(/require\('([^']+)'\)/g)].map((m) => m[1]);
  for (const r of requires) {
    if (r.startsWith('node:')) continue;
    assert.ok(r.startsWith('../'), `非仓库内依赖：${r}`);
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.ok(!Object.keys(pkg.dependencies).some((d) => /axios|node-fetch|got/i.test(d)));
});
