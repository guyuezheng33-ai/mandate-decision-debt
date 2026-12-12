'use strict';

/**
 * Tamper demo: take the real receipt in the repo, apply eleven changes, and see whether
 * offline `verify` catches them.
 *
 *   node tools/receipt-tamper-demo.js
 *
 * The first five change a field and leave the content hash alone — the hash stops matching at once.
 * The last six re-seal the hash as well (an opponent who knows the algorithm) — arithmetic and the
 * grade floors still catch each one. Any miss sets the exit code to 1.
 *
 * Output is English on purpose: this is the command the landing page tells a judge to run.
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
    ['grade watch → healthy', (r) => { r.result.grade = r.result.grade === 'watch' ? 'healthy' : 'watch'; }],
    ['project debt 24 → 25', (r) => { r.result.debt = (Number(r.result.debt) || 0) + 1; }],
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

  let missed = 0;
  const row = (name, r) => {
    const v = verifyReceipt(r);
    if (v.ok) {
      missed += 1;
      process.stdout.write(`MISSED  ${name}  (receipt still passed)\n`);
      return;
    }
    const first = (v.problems[0] || '').split(/[，,]/)[0];
    process.stdout.write(`caught  ${name.padEnd(30)} ${first}\n`);
  };

  process.stdout.write(`receipt ${origin.receiptId} · ${origin.projectKey} · ${origin.items.length} items · ${origin.result.grade} · debt ${origin.result.debt}\n\n`);
  process.stdout.write('Field edits, hash left alone:\n');
  for (const [name, mutate] of raw) {
    const r = clone();
    mutate(r);
    row(name, r);
  }
  process.stdout.write('\nRe-sealed, as if the opponent knows the algorithm:\n');
  for (const [name, mutate] of resealed) {
    let r = reseal(clone());
    mutate(r);
    r = reseal(r);
    row(name, r);
  }
  process.stdout.write(`\n${missed === 0 ? 'ALL CAUGHT' : missed + ' MISSED'}  ${raw.length + resealed.length} changes\n`);
  process.exitCode = missed === 0 ? 0 : 1;
}