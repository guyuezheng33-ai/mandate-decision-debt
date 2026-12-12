'use strict';

/**
 * 落地页上写死的算术，必须和 runs/ 与 receipts/ 里的真数字一致。
 *
 * 那一句 "700 ÷ 29 = 24" 是给评委看的论证：单条 25、项目取已判条目的均值。
 * 它会随着 run 重抓、权重调整、判据增删而失效——
 * 一旦失效，页面就在用旧数据讲新结论，这比没有这句话更糟。
 * 这条测试把三个来源绑在一起：run 的逐行债务、receipt 的项目债务、页面上的句子。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const run = JSON.parse(fs.readFileSync(path.join(ROOT, 'runs', 'real-audit-mobl-30.json'), 'utf8'));
const receipt = JSON.parse(fs.readFileSync(path.join(ROOT, 'receipts', 'mobl-2026-11-28.json'), 'utf8'));
const site = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');

test('per-row debts add up to the sum the page quotes', () => {
  const counted = run.rows.filter((r) => typeof r.debt === 'number');
  const sum = counted.reduce((s, r) => s + r.debt, 0);
  // 页面写的是「28 of thirty rows carry 25 each，700 ÷ 29 = 24」。
  const at25 = counted.filter((r) => r.debt === 25).length;
  assert.equal(at25, 28, `25 分的行数变了（现在 ${at25}），页面上那句 "twenty-eight of thirty" 要跟着改`);
  assert.equal(sum, 700, `逐行合计变成 ${sum}，页面上那句 "700 ÷ 29" 要跟着改`);
  assert.equal(counted.length, 29, `已判条目变成 ${counted.length}，除数要跟着改`);
  assert.equal(Math.round(sum / counted.length), 24, '均值不再等于 24');
});

test('the receipt agrees with the mean the page prints', () => {
  const r = receipt.result;
  assert.equal(r.debt, 24, `receipt 的项目债务是 ${r.debt}，与页面/run 不一致`);
  assert.equal(r.countedCount, 29, `receipt 的 countedCount 是 ${r.countedCount}`);
  assert.equal(r.itemCount, 30, `receipt 的 itemCount 是 ${r.itemCount}`);
});

test('the quoted arithmetic is still on the page, in one piece', () => {
  // 句子被拆开（换了标签或换行）也算失效：评委看到的是同一句话。
  assert.match(site, /700\s*÷\s*29\s*=\s*24/, '页面上的 "700 ÷ 29 = 24" 不见了或被改写');
  assert.match(site, /twenty-eight of thirty rows carry 25 each/);
});

test('the dagger is explained, not just drawn', () => {
  // 0† 是这一页最容易被误读的像素：必须有一句人话解释它。
  assert.match(site, /0(?:\s|&nbsp;)*with a dagger|read <span class="mono">0<\/span> with a dagger/);
  assert.match(site, /could not be read|nothing left to weigh/);
});

test('the four counts on the page are reconciled with each other', () => {
  // 25（面板请求）/ 8（REST 上限）/ 30（CLI 跑的那份）/ 8 of 8（12-09 的下载件）
  // 四个数字同页出现，必须有一段把它们各自归属说清楚；否则评委只看到"你连自己数了几个都说不清"。
  const para = site.match(/<p class="fine">Four counts appear[\s\S]*?<\/p>/);
  assert.ok(para, '找不到解释四个数字的那一段');
  const text = para[0];
  for (const needle of ['25', '8', '30', '8 of 8', '29/30']) {
    assert.ok(text.includes(needle), `那段话里没有 ${needle}`);
  }
  // 四个数字的依据必须仍然成立，否则这段话就是编的。
  assert.equal(run.sample.requested, 30);
  assert.equal(run.sample.fetched, 30);
  assert.equal(receipt.result.itemCount, 30);
});

test('nothing Chinese leaks onto the English landing page', () => {
  // 页面上显示的东西一律英文。注释可以中文，可见文本不行。
  const visible = site
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '');
  const hit = visible.match(/[\u4e00-\u9fff]+/);
  assert.equal(hit, null, `落地页可见文本里有中文：${hit && hit[0]}`);
});