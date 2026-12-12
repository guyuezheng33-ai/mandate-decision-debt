'use strict';

/**
 * 收据的测试：这是"第三方能自己验"的承诺，所以测试也必须只依赖文件本身。
 * 没有网络、没有租户、没有模型调用。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { base } = require('./helpers');
const { getProfile } = require('../src/engine/profiles');
const { aggregate } = require('../src/engine/score');
const { stableStringify } = require('../src/io/fingerprint');
const {
  SCHEMA,
  rulerOf,
  buildReceipt,
  verifyReceipt,
  deltaOf,
  gate,
} = require('../src/engine/receipt');

const soft = getProfile('software');
const root = path.join(__dirname, '..');

function reseal(receipt) {
  const body = { ...receipt };
  delete body.receiptId;
  body.receiptId = 'r-' + crypto.createHash('sha256').update(stableStringify(body)).digest('hex').slice(0, 16);
  return body;
}

function project() {
  // 两条：一条干净（基线），一条无任何依据（P1 命中）——足够撑起收据与差分。
  const clean = base({ key: 'T-1' });
  const bare = base({ key: 'T-2', edges: { decisions: { state: 'absent', items: [] } } });
  return aggregate([clean, bare], soft);
}

test('收据带版本号与尺子摘要，且尺子只取决于权重/漂移阈值/分级带', () => {
  const r = buildReceipt(project(), soft, { at: '2026-12-12T00:00:00.000Z' });
  assert.equal(r.schema, SCHEMA);
  assert.match(r.ruler.digest, /^rl-[0-9a-f]{12}$/);
  assert.equal(r.ruler.digest, rulerOf(soft).digest);
  assert.deepEqual(Object.keys(r.ruler.weights).sort(), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']);
});

test('同样的输入与时间给同一张收据；时间变了 id 就变', () => {
  const a = buildReceipt(project(), soft, { at: '2026-12-12T00:00:00.000Z' });
  const b = buildReceipt(project(), soft, { at: '2026-12-12T00:00:00.000Z' });
  const c = buildReceipt(project(), soft, { at: '2026-12-13T00:00:00.000Z' });
  assert.equal(a.receiptId, b.receiptId);
  assert.notEqual(a.receiptId, c.receiptId);
  assert.match(a.receiptId, /^r-[0-9a-f]{16}$/);
});

test('新生成的收据自校验通过，且逐条数字与判据权重和一致', () => {
  const r = buildReceipt(project(), soft, { at: '2026-12-12T00:00:00.000Z' });
  const v = verifyReceipt(r);
  assert.deepEqual(v.problems, []);
  assert.equal(v.ok, true);
  for (const it of r.items) {
    const sum = (it.criteria || []).filter((c) => c.state === 'hit').reduce((s, c) => s + (Number(c.w) || 0), 0);
    if (it.grade !== 'unknown') assert.equal(it.debt, Math.min(100, sum), `${it.key} 的债务分应等于命中权重和`);
  }
});

test('仓库里两张真实收据都能离线验过（MOBL 30 条 / KAFKA 30 条）', () => {
  for (const name of ['mobl-2026-11-28.json', 'kafka-2026-11-28.json']) {
    const file = path.join(root, 'receipts', name);
    if (!fs.existsSync(file)) continue;
    const v = verifyReceipt(JSON.parse(fs.readFileSync(file, 'utf8')));
    assert.equal(v.ok, true, `${name} 应通过：${v.problems.join('；')}`);
  }
});

test('一条都计入的收据会明说"它只证明什么也没读到"', () => {
  const file = path.join(root, 'receipts', 'kafka-2026-11-28.json');
  if (!fs.existsSync(file)) return;
  const v = verifyReceipt(JSON.parse(fs.readFileSync(file, 'utf8')));
  assert.equal(v.summary.counted, 0);
  assert.match(v.warnings.join(' '), /zero items scored/);
});

test('改一个字节就报错：改等级、改分数、改 id、删条目都会被哈希抓到', () => {
  const origin = buildReceipt(project(), soft, { at: '2026-12-12T00:00:00.000Z' });
  const mutations = [
    (r) => { r.result.grade = r.result.grade === 'healthy' ? 'watch' : 'healthy'; },
    (r) => { r.result.debt = (Number(r.result.debt) || 0) + 1; },
    (r) => { r.items[0].debt = (r.items[0].debt || 0) + 5; },
    (r) => { r.items.pop(); },
    (r) => { r.receiptId = 'r-0000000000000000'; },
  ];
  for (const mutate of mutations) {
    const r = JSON.parse(JSON.stringify(origin));
    mutate(r);
    const v = verifyReceipt(r);
    assert.equal(v.ok, false);
    assert.match(v.problems.join(' '), /content hash does not match/);
  }
});

test('改完再自己重算哈希也躲不过：算术会被重算', () => {
  const origin = buildReceipt(project(), soft, { at: '2026-12-12T00:00:00.000Z' });
  const cases = [
    { name: 'grade', mutate: (r) => { r.result.grade = r.result.grade === 'healthy' ? 'watch' : 'healthy'; }, expect: /project grade/ },
    { name: 'debt', mutate: (r) => { r.result.debt = (Number(r.result.debt) || 0) + 5; }, expect: /project debt/ },
    { name: 'item debt', mutate: (r) => { r.items[0].debt = (r.items[0].debt || 0) + 7; }, expect: /debt=/ },
    { name: 'certainty', mutate: (r) => { r.result.certainty = 0.99; }, expect: /certainty/ },
    { name: 'counted', mutate: (r) => { r.result.countedCount = r.items.length + 1; r.result.unknownCount = 0; }, expect: /countedCount|unknownCount/ },
  ];
  for (const c of cases) {
    let r = reseal(JSON.parse(JSON.stringify(origin)));
    c.mutate(r);
    r = reseal(r); // 对手也知道算法，改完自己重封一次
    const v = verifyReceipt(r);
    assert.equal(v.ok, false, `${c.name} 应被抓到`);
    assert.doesNotMatch(v.problems.join(' '), /content hash does not match/, '这一轮要比的是算术，不该只靠哈希');
    assert.match(v.problems.join(' '), c.expect);
  }
});

test('非收据对象与错误 schema 直接判不合格', () => {
  assert.equal(verifyReceipt(null).ok, false);
  assert.equal(verifyReceipt({ schema: 'other/9', items: [] }).ok, false);
});

test('两次收据相减：新增带债、变差、变好分别落位', () => {
  const origin = buildReceipt(project(), soft, { at: '2026-12-01T00:00:00.000Z' });

  const worseReceipt = reseal(JSON.parse(JSON.stringify(origin)));
  const target = worseReceipt.items.find((it) => it.grade !== 'unknown' && it.debt < 100);
  assert.ok(target, '需要一条能变差的条目');
  target.debt = Math.min(100, target.debt + 10);
  reseal(worseReceipt);

  const d = deltaOf(worseReceipt, origin);
  assert.equal(d.comparable, true);
  assert.equal(d.newDebt, 0);
  assert.equal(d.worsened, 1);
  assert.equal(d.added.length, 0);
  assert.equal(d.worse[0].key, target.key);

  const back = deltaOf(origin, worseReceipt);
  assert.equal(back.improved, 1);
});

test('新进来一条带判据的条目才算"新增带债"，干净的新条目不算', () => {
  const origin = buildReceipt(project(), soft, { at: '2026-12-01T00:00:00.000Z' });

  const withNew = reseal(JSON.parse(JSON.stringify(origin)));
  withNew.items.push({
    key: 'DEMO-99',
    debt: 0,
    grade: 'healthy',
    certainty: 1,
    partial: false,
    edges: { decisions: 'none', goals: 'none' },
    coverage: { known: 3, total: 3 },
    criteria: [
      { p: 'P1', w: 25, state: 'clear' },
      { p: 'P2', w: 20, state: 'clear' },
      { p: 'P3', w: 15, state: 'clear' },
    ],
    flags: [],
    authority: { verdict: 'healthy', state: null },
  });
  reseal(withNew);
  const clean = deltaOf(withNew, origin);
  assert.equal(clean.added.length, 1);
  assert.equal(clean.newDebt, 0, '干净的新条目不该被算成新债');
  assert.equal(gate(clean).ok, true);

  const dirty = reseal(JSON.parse(JSON.stringify(origin)));
  dirty.items.push({
    key: 'DEMO-98',
    debt: 25,
    grade: 'watch',
    certainty: 1,
    partial: true,
    edges: { decisions: 'none', goals: 'none' },
    coverage: { known: 3, total: 3 },
    criteria: [
      { p: 'P1', w: 25, state: 'hit' },
      { p: 'P2', w: 20, state: 'clear' },
      { p: 'P3', w: 15, state: 'clear' },
    ],
    flags: [{ p: 'P1', w: 25, s: 'high' }],
    authority: { verdict: 'missing', state: 'missing' },
  });
  reseal(dirty);
  const bad = deltaOf(dirty, origin);
  assert.equal(bad.newDebt, 1);
  assert.equal(gate(bad).ok, false);
  assert.match(gate(bad).failures.join(' '), /new debt items: 1, ceiling 0/);
});

test('门禁允许放宽上限，也允许自己认账（maxNew/maxWorse）', () => {
  const origin = buildReceipt(project(), soft, { at: '2026-12-01T00:00:00.000Z' });
  const worseReceipt = reseal(JSON.parse(JSON.stringify(origin)));
  const target = worseReceipt.items.find((it) => it.grade !== 'unknown' && it.debt < 100);
  target.debt = Math.min(100, target.debt + 10);
  reseal(worseReceipt);
  const d = deltaOf(worseReceipt, origin);
  assert.equal(gate(d).ok, false);
  assert.equal(gate(d, { maxWorse: 1 }).ok, true);
});

test('不同项目的两份收据不会被相减：直接判不可比', () => {
  const a = buildReceipt(project(), soft, { at: '2026-12-01T00:00:00.000Z' });
  const b = JSON.parse(JSON.stringify(a));
  b.projectKey = 'OTHER';
  reseal(b);
  const d = deltaOf(b, a);
  assert.equal(d.comparable, false);
  const g = gate(d);
  assert.equal(g.ok, false);
  assert.match(g.failures.join(' '), /different projects/);
});

test('与同一张收据相比，差为空且门禁通过', () => {
  const a = buildReceipt(project(), soft, { at: '2026-12-01T00:00:00.000Z' });
  const d = deltaOf(a, a);
  assert.equal(d.added.length, 0);
  assert.equal(d.worsened, 0);
  assert.equal(d.newDebt, 0);
  assert.equal(gate(d).ok, true);
});

test('RECEIPT.md 里贴的那段篡改转录，就是脚本此刻的真实输出', () => {
  // 文档示例一旦和脚本输出脱钩，评委照文档跑会得到不一样的东西——这是最便宜的"不诚实"。
  const { execFileSync } = require('node:child_process');
  const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'receipt-tamper-demo.js')], {
    encoding: 'utf8',
  }).replace(/\s+$/, '');
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'RECEIPT.md'), 'utf8').replace(/\r\n/g, '\n');
  const m = md.match(/```text\n(receipt r-[\s\S]*?)\n```/);
  assert.ok(m, 'RECEIPT.md 里找不到那段 text 块');
  assert.equal(m[1].trim(), out.trim(), '文档里的转录与脚本输出不一致');
  assert.doesNotMatch(m[1], /[\u4e00-\u9fff]/, '文档示例里又出现中文了');
  // 整份文档都是给英文读者看的契约：正文也别夹中文。
  assert.doesNotMatch(md, /[\u4e00-\u9fff]/, 'docs/RECEIPT.md 里出现中文了');
});