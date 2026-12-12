'use strict';

/**
 * 篡改演示：拿仓库里那张真实收据，做 11 种改动，看 offline verify 抓不抓得住。
 *
 *   node tools/receipt-tamper-demo.js
 *
 * 前 5 种只改字段、不动哈希 —— 内容哈希立刻对不上。
 * 后 6 种连哈希一起重算（假设对手知道算法）—— 算术与地板规则仍然抓得住。
 * 任何一个漏网，脚本退出码为 1。
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { verifyReceipt } = require('../src/engine/receipt');
const { stableStringify } = require('../src/io/fingerprint');

const file = path.join(__dirname, '..', 'receipts', 'mobl-2026-11-28.json');
if (!fs.existsSync(file)) {
  process.stdout.write('no receipts/mobl-2026-11-28.json — build one first\n');
  process.exitCode = 0;
} else {
  const origin = JSON.parse(fs.readFileSync(file, 'utf8'));
  const clone = () => JSON.parse(JSON.stringify(origin));
  const reseal = (r) => {
    const body = { ...r };
    delete body.receiptId;
    body.receiptId = 'r-' + crypto.createHash('sha256').update(stableStringify(body)).digest('hex').slice(0, 16);
    return body;
  };

  const raw = [
    ['改项目等级 watch → healthy', (r) => { r.result.grade = r.result.grade === 'watch' ? 'healthy' : 'watch'; }],
    ['改项目分数 24 → 3', (r) => { r.result.debt = (Number(r.result.debt) || 0) + 1; }],
    ['把一条条目的分数 +5', (r) => { r.items[0].debt = (r.items[0].debt || 0) + 5; }],
    ['删掉一条条目', (r) => { r.items.pop(); }],
    ['换掉收据 id', (r) => { r.receiptId = 'r-0000000000000000'; }],
  ];

  const resealed = [
    ['重算哈希后改等级', (r) => { r.result.grade = r.result.grade === 'watch' ? 'healthy' : 'watch'; }],
    ['重算哈希后改项目分数', (r) => { r.result.debt = (Number(r.result.debt) || 0) + 10; }],
    ['重算哈希后把一条清成 0', (r) => { r.items[0].debt = 0; }],
    ['重算哈希后改 certainty', (r) => { r.result.certainty = 0.95; }],
    ['重算哈希后删一条', (r) => { r.items.pop(); }],
    ['重算哈希后改计数', (r) => { r.result.countedCount = r.items.length + 1; r.result.unknownCount = 0; }],
  ];

  let missed = 0;
  const row = (name, r) => {
    const v = verifyReceipt(r);
    if (v.ok) {
      missed += 1;
      process.stdout.write(`MISSED  ${name}  （收据仍判通过）\n`);
      return;
    }
    const first = (v.problems[0] || '').split('，')[0];
    process.stdout.write(`caught  ${name.padEnd(30)} ${first}\n`);
  };

  process.stdout.write(`receipt ${origin.receiptId} · ${origin.projectKey} · ${origin.items.length} items · ${origin.result.grade} · debt ${origin.result.debt}\n\n`);
  process.stdout.write('只改字段（不重算哈希）：\n');
  for (const [name, mutate] of raw) {
    const r = clone();
    mutate(r);
    row(name, r);
  }
  process.stdout.write('\n连哈希一起重算（假设对手知道算法）：\n');
  for (const [name, mutate] of resealed) {
    let r = reseal(clone());
    mutate(r);
    r = reseal(r);
    row(name, r);
  }
  process.stdout.write(`\n${missed === 0 ? 'ALL CAUGHT' : missed + ' MISSED'}  ${raw.length + resealed.length} 种改动\n`);
  process.exitCode = missed === 0 ? 0 : 1;
}
