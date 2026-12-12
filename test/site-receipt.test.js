'use strict';

/**
 * 浏览器校验器与引擎必须给同一个判决。
 *
 * 收据的价值在"第三方自己验"；如果落地页上的校验器和 CLI 是两套算术，那这个承诺
 * 就是假的。所以这里做两件事：
 *   1) 把 site/assets/receipt-check.js（浏览器那份）和 src/engine/receipt.js（引擎那份）
 *      在同一批真实收据上对跑，id 与判决必须一致；
 *   2) 校验 site/receipt.html 是刚生成的、且内嵌的 JSON 与 receipts/ 里的文件逐字段相同
 *      ——页面内嵌一份旧收据，比没有页面更糟。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { verifyReceipt: verifyEngine, sha256: engineSha } = require('../src/engine/receipt');
const { stableStringify } = require('../src/io/fingerprint');
const page = require('../tools/receipt-page');

const root = path.join(__dirname, '..');
const pagePath = path.join(root, 'site', 'receipt.html');
const modPath = path.join(root, 'site', 'assets', 'receipt-check.js');
const molPath = path.join(root, 'receipts', 'mobl-2026-11-28.json');
const kafkaPath = path.join(root, 'receipts', 'kafka-2026-11-28.json');

// 顶层不能用 await（这个包是 CommonJS），所以先拿到 promise，用例里再 await。
// 这里把文件源码当 ESM 从 data: URL 导入：既不受扩展名影响，也保证测的就是页面加载的那份字节。
const browserReady = import('data:text/javascript;base64,' + fs.readFileSync(modPath).toString('base64'));
const loadBrowser = () => browserReady;

const molText = fs.readFileSync(molPath, 'utf8');
const mol = JSON.parse(molText);
const kafka = JSON.parse(fs.readFileSync(kafkaPath, 'utf8'));

function reseal(receipt) {
  const body = { ...receipt };
  delete body.receiptId;
  body.receiptId = 'r-' + crypto.createHash('sha256').update(stableStringify(body)).digest('hex').slice(0, 16);
  return body;
}

function embedded(html) {
  const m = html.match(/<script type="application\/json" id="receipt">([\s\S]*?)<\/script>/);
  assert.ok(m, '页面里没有内嵌的收据 JSON');
  return JSON.parse(m[1].replace(/<\\\//g, '</'));
}

function withoutCertainty(summary) {
  const { certainty, ...rest } = summary;
  return rest;
}

test('浏览器版 stableStringify 与引擎版逐字节相同', async () => {
  const browser = await loadBrowser();
  const samples = [mol, kafka, { b: 1, a: [3, { z: null, y: true }] }, { s: '带中文和 "引号"' }];
  for (const s of samples) {
    assert.equal(browser.stableStringify(s), stableStringify(s));
  }
});

test('浏览器版 sha256 与 node:crypto 相同', async () => {
  const browser = await loadBrowser();
  const text = stableStringify(mol);
  assert.equal(await browser.sha256Hex(text), engineSha(text));
  assert.match(await browser.sha256Hex(''), /^e3b0c44298fc1c14/);
});

test('真实 MOBL 收据：浏览器版与引擎版同 id、同判决', async () => {
  const browser = await loadBrowser();
  const a = await browser.verifyReceipt(mol);
  const b = verifyEngine(mol);
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.equal(a.id, 'r-49553646aa00b4b9');
  assert.equal(a.id, b.id);
  assert.equal(a.problems.length, 0);
  assert.equal(a.perItem.length, 30);
  assert.equal(a.perItem.filter((r) => r.why).length, 0);
  assert.deepEqual(withoutCertainty(a.summary), b.summary);
});

test('真实 KAFKA 收据：两边都通过，且都坚持"0 条计入不构成结论"', async () => {
  const browser = await loadBrowser();
  const a = await browser.verifyReceipt(kafka);
  const b = verifyEngine(kafka);
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.equal(a.id, b.id);
  assert.equal(a.summary.counted, 0);
  assert.ok(a.warnings.some((w) => /zero items scored/.test(w)));
  assert.ok(b.warnings.some((w) => /zero items scored/.test(w)));
});

test('改一个数字：浏览器版和引擎版同时抓住，且说的是同一处', async () => {
  const browser = await loadBrowser();
  const forged = JSON.parse(molText);
  const victim = forged.items.find((it) => it.debt > 0);
  victim.debt += 1;

  const a = await browser.verifyReceipt(forged);
  const b = verifyEngine(forged);
  assert.equal(a.ok, false);
  assert.equal(b.ok, false);
  assert.ok(a.problems.some((p) => p.startsWith('content hash does not match')));
  assert.ok(b.problems.some((p) => p.startsWith('content hash does not match')));
  // 两个实现的语言现在一致：英文收据、英文诊断，同一句话开头，评委在 CLI 和浏览器里看到的是同一件事。
  assert.ok(a.problems.some((p) => p.startsWith('content hash does not match')));
  assert.ok(a.problems.some((p) => p.includes(`${victim.key}: debt`)));
  assert.ok(b.problems.some((p) => p.startsWith(`${victim.key}: debt=`)));
});

test('连哈希一起重封：只靠算术也要抓住', async () => {
  const browser = await loadBrowser();
  const forged = JSON.parse(molText);
  const victim = forged.items.find((it) => it.debt > 0);
  victim.debt += 1;
  const sealed = reseal(forged);

  const a = await browser.verifyReceipt(sealed);
  const b = verifyEngine(sealed);
  assert.equal(a.ok, false);
  assert.equal(b.ok, false);
  assert.ok(!a.problems.some((p) => p.startsWith('content hash does not match')), '这一轮不该由哈希抓');
  assert.ok(a.problems.some((p) => p.includes(`${victim.key}: debt`)));
  assert.equal(a.id, b.id, '重封之后 id 一致，分歧只可能来自算术');
});

test('页面是刚生成的，且内嵌的就是 receipts 里那份', () => {
  const html = fs.readFileSync(pagePath, 'utf8');
  assert.equal(
    html,
    page.render(molText.trim(), mol, { jsonPath: 'receipts/mobl-2026-11-28.json' }),
    'site/receipt.html 与 receipts/mobl-2026-11-28.json 不同步，重跑 node tools/receipt-page.js',
  );
  assert.deepEqual(embedded(html), mol);
  assert.match(html, /assets\/receipt-check\.js/);
  assert.match(html, /no network call, no Jira token, no model/i);
});

test('第二张页面：一份 0 分的收据也验得过，而且它自己说出来', () => {
  const p = path.join(root, 'site', 'receipt-zero-scored.html');
  const html = fs.readFileSync(p, 'utf8');
  assert.equal(
    html,
    page.render(fs.readFileSync(kafkaPath, 'utf8').trim(), kafka, { jsonPath: 'receipts/kafka-2026-11-28.json' }),
    'site/receipt-zero-scored.html 与 receipts/kafka-2026-11-28.json 不同步',
  );
  assert.deepEqual(embedded(html), kafka);
  assert.match(html, /This receipt proves nothing\. It still verifies\./);
  assert.match(html, /scores nothing, on purpose/);
});

test('落地页指向校验页（否则页面等于没写）', () => {
  const index = fs.readFileSync(path.join(root, 'site', 'index.html'), 'utf8');
  assert.match(index, /href="\.\/receipt\.html"/);
});