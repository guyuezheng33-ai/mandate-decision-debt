'use strict';

/**
 * 两个实现，一份答案。
 *
 * 收据的全部主张是"你不必信我们，自己算一遍"。如果那份"自己算"的代码仍然是我们
 * 的 `src/engine/receipt.js`，那只是把信任从页面挪到了仓库。所以仓库里有两个实现：
 * 引擎（JS，线上跑的）与 `verify_receipt.py`（从 METHOD 重写的 Python，不 import 任何
 * 我们的代码）。本文件负责逼它们永远说同一句话：
 *
 *   1) 两份真实收据，两边都必须 ok，且哈希算出的 id 一致；
 *   2) tamper demo 的 11 种改动，两边的 problems 条数必须逐条相等 ——
 *      只比 ok 不够：一边抓 1 条、一边抓 3 条，说明有一条规则被某一侧漏掉了。
 *
 * 本机没有 Python 就跳过，并在 skip 消息里说实话；CI 的 ubuntu 自带 python3。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');

const { verifyReceipt, releaseCall } = require('../src/engine/receipt');
const { stableStringify } = require('../src/io/fingerprint');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'verify_receipt.py');
const RECEIPTS = ['receipts/mobl-2026-11-28.json', 'receipts/kafka-2026-11-28.json'];

/** 找一个能跑的 Python；找不到返回 null，测试跳过而不是假绿。 */
function findPython() {
  const candidates = [process.env.MANDATE_PYTHON, 'python', 'python3', 'py'].filter(Boolean);
  for (const bin of candidates) {
    const probe = spawnSync(bin, ['--version'], { encoding: 'utf8' });
    if (probe.status === 0 && /python\s*3/i.test(`${probe.stdout}${probe.stderr}`)) return bin;
  }
  return null;
}

const PYTHON = findPython();

function runPython(args) {
  const out = spawnSync(PYTHON, [SCRIPT, ...args], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  assert.equal(out.error, undefined, `python 起不来：${out.error && out.error.message}`);
  return out;
}

/** 把一份 JSON 写到临时目录再交给 Python —— 两边读的必须是同一批字节。 */
function asFile(receipt) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mandate-parity-'));
  const file = path.join(dir, 'receipt.json');
  fs.writeFileSync(file, JSON.stringify(receipt), 'utf8');
  return file;
}

function pythonVerdict(receipt) {
  const file = asFile(receipt);
  const out = runPython([file, '--json']);
  const parsed = JSON.parse(out.stdout);
  assert.equal(parsed.length, 1, 'python 输出不是单份报告');
  return parsed[0];
}

/** 与 tools/receipt-tamper-demo.js 同一组改动；两边抓不到同一条就红。 */
function mutations(origin) {
  const clone = () => JSON.parse(JSON.stringify(origin));
  const reseal = (receipt) => {
    const body = { ...receipt };
    delete body.receiptId;
    body.receiptId = 'r-' + crypto.createHash('sha256').update(stableStringify(body)).digest('hex').slice(0, 16);
    return body;
  };
  const raw = [
    ['grade changed', (r) => { r.result.grade = r.result.grade === 'watch' ? 'healthy' : 'watch'; }],
    ['project debt +1', (r) => { r.result.debt = (Number(r.result.debt) || 0) + 1; }],
    ['one item +5', (r) => { r.items[0].debt = (r.items[0].debt || 0) + 5; }],
    ['drop one item', (r) => { r.items.pop(); }],
    ['swap the receipt id', (r) => { r.receiptId = 'r-0000000000000000'; }],
  ];
  const resealed = [
    ['re-sealed, grade changed', (r) => { r.result.grade = r.result.grade === 'watch' ? 'healthy' : 'watch'; }],
    ['re-sealed, project debt +10', (r) => { r.result.debt = (Number(r.result.debt) || 0) + 10; }],
    ['re-sealed, one item zeroed', (r) => { r.items[0].debt = 0; }],
    ['re-sealed, certainty raised', (r) => { r.result.certainty = 0.95; }],
    ['re-sealed, one item dropped', (r) => { r.items.pop(); }],
    ['re-sealed, counts rewritten', (r) => { r.result.countedCount = r.items.length + 1; r.result.unknownCount = 0; }],
  ];
  return [
    ...raw.map(([name, mutate]) => ({ name, build: () => { const r = clone(); mutate(r); return r; } })),
    ...resealed.map(([name, mutate]) => ({ name, build: () => { let r = reseal(clone()); mutate(r); return r; } })),
  ];
}

test('两个实现都能验证两份真实收据，且哈希得出的 id 一致', (t) => {
  if (!PYTHON) {
    t.skip('本机没有可用的 Python 3，跳过差分（CI 会跑）');
    return;
  }
  assert.ok(fs.existsSync(SCRIPT), 'verify_receipt.py 不见了');
  for (const rel of RECEIPTS) {
    const receipt = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
    const js = verifyReceipt(receipt);
    const py = pythonVerdict(receipt);
    assert.equal(js.ok, true, `JS 判 ${rel} 不过：${js.problems[0]}`);
    assert.equal(py.ok, true, `Python 判 ${rel} 不过：${py.problems[0]}`);
    assert.equal(py.problems.length, 0);
    assert.equal(py.id, receipt.receiptId, `${rel}：两边算出的 id 不一致`);
    assert.equal(js.summary.debt, py.summary.debt, `${rel}：两边算出的 debt 不一致`);
    assert.equal(js.summary.grade, py.summary.grade, `${rel}：两边算出的 grade 不一致`);
  }
});

test('11 种改动：两边逐条抓的问题条数必须相等', (t) => {
  if (!PYTHON) {
    t.skip('本机没有可用的 Python 3，跳过差分（CI 会跑）');
    return;
  }
  const origin = JSON.parse(fs.readFileSync(path.join(ROOT, RECEIPTS[0]), 'utf8'));
  for (const { name, build } of mutations(origin)) {
    const receipt = build();
    const js = verifyReceipt(receipt);
    const py = pythonVerdict(receipt);
    assert.equal(js.ok, false, `JS 漏掉了改动「${name}」`);
    assert.equal(py.ok, false, `Python 漏掉了改动「${name}」`);
    assert.equal(
      py.problems.length,
      js.problems.length,
      `「${name}」：JS 抓 ${js.problems.length} 条、Python 抓 ${py.problems.length} 条 —— 有一侧漏了规则\n` +
        `JS: ${js.problems.join(' | ')}\nPY: ${py.problems.join(' | ')}`,
    );
  }
});

test('两个实现给出同一句发布判决（SHIP / BLOCK / NO CALL，逐字相同）', (t) => {
  if (!PYTHON) {
    t.skip('本机没有可用的 Python 3，跳过差分（CI 会跑）');
    return;
  }
  for (const rel of RECEIPTS) {
    const receipt = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
    const js = releaseCall(receipt);
    const py = pythonVerdict(receipt).call;
    assert.ok(py, `${rel}：Python 没给出判决`);
    assert.equal(py.call, js.call, `${rel}：两边判决不一致`);
    assert.equal(py.scored, js.scored, `${rel}：两边 scored 不一致`);
    assert.equal(py.total, js.total, `${rel}：两边 total 不一致`);
    assert.equal(py.debt, js.debt, `${rel}：两边 debt 不一致`);
  }
});

test('Python 版不 import 我们的代码，也不许被我们的代码 import', () => {
  const py = fs.readFileSync(SCRIPT, 'utf8');
  // 只允许标准库：任何非 stdlib 的 import 都意味着它不再独立。
  const imports = [...py.matchAll(/^\s*(?:import|from)\s+([A-Za-z_][\w.]*)/gm)].map((m) => m[1].split('.')[0]);
  const allowed = new Set(['hashlib', 'json', 'sys', 'math']);
  for (const name of imports) {
    assert.ok(allowed.has(name), `verify_receipt.py import 了 ${name} —— 独立实现只许用标准库`);
  }
  // 它可以在注释里提到 receipt.js（那是解释"不共享代码"），但不能真的加载任何 JS。
  assert.equal(/require\(|module\.exports|process\.argv\s*=\s*require/.test(py), false, 'verify_receipt.py 里出现了 JS 侧的加载痕迹');
  // 反向：引擎与页面都不许依赖 Python 脚本才能工作。
  const engine = fs.readFileSync(path.join(ROOT, 'src/engine/receipt.js'), 'utf8');
  assert.equal(/verify_receipt|python/i.test(engine), false, '引擎里出现了对 Python 的依赖');
});