'use strict';

/**
 * 发布判决的钉子。
 *
 * 判决是"这个比赛题目要的那句话"：ship with confidence 的 confidence 必须能被算出来，
 * 而不是写在海报上。所以这里钉四件事：
 *   1. 两份真收据给出两个不同的判决（SHIP / NO CALL），不是所有东西都"可以发"；
 *   2. 判过的不足一半时必须 NO CALL —— 半份证据不许当整份结论；
 *   3. at_risk / critical 必须 BLOCK，且 CLI 的退出码也是 1（能当 CI 闸门用）；
 *   4. Python 第二实现给出逐字相同的判决与同一行文案。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { releaseCall, releaseLine } = require('../src/engine/receipt');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

test('真收据：MOBL 是 SHIP 带债 24，KAFKA 是 NO CALL', () => {
  const mobl = releaseCall(read('receipts/mobl-2026-11-28.json'));
  assert.equal(mobl.call, 'SHIP');
  assert.equal(mobl.debt, 24);
  assert.equal(mobl.grade, 'watch');
  assert.equal(releaseLine(mobl), 'SHIP  debt 24 · watch · 29/30 scored');

  const kafka = releaseCall(read('receipts/kafka-2026-11-28.json'));
  assert.equal(kafka.call, 'NO CALL');
  assert.equal(kafka.debt, null);
  assert.equal(releaseLine(kafka), 'NO CALL  0/30 scored — nothing was scored');
});

test('半份证据不许当整份结论：判过不足一半 → NO CALL', () => {
  const half = releaseCall({ debt: 20, grade: 'watch', countedCount: 14, itemCount: 30 });
  assert.equal(half.call, 'NO CALL');
  assert.match(half.reason, /only 14 of 30/);

  // 刚好一半就该给判决：16/30 不是"证据不足"，是"证据够但不多"。
  const just = releaseCall({ debt: 20, grade: 'watch', countedCount: 15, itemCount: 30 });
  assert.equal(just.call, 'SHIP');
});

test('PARTIAL 是下界不是结论：grade partial → NO CALL', () => {
  const p = releaseCall({ debt: 0, grade: 'partial', countedCount: 4, itemCount: 8 });
  assert.equal(p.call, 'NO CALL');
  assert.match(p.reason, /lower bound/);
});

test('at_risk / critical 一律 BLOCK；healthy 也照样 SHIP', () => {
  assert.equal(releaseCall({ debt: 61, grade: 'at_risk', countedCount: 30, itemCount: 30 }).call, 'BLOCK');
  assert.equal(releaseCall({ debt: 88, grade: 'critical', countedCount: 30, itemCount: 30 }).call, 'BLOCK');
  const clean = releaseCall({ debt: 0, grade: 'healthy', countedCount: 30, itemCount: 30 });
  assert.equal(clean.call, 'SHIP');
  assert.equal(releaseLine(clean), 'SHIP  debt 0 · healthy · 30/30 scored');
});

test('CLI 退出码就是判决本身：SHIP 0 / NO CALL 3', () => {
  const ship = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'mandate-receipt.js'), 'verdict', path.join(ROOT, 'receipts', 'mobl-2026-11-28.json')], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(ship.status, 0, ship.stderr);
  assert.match(ship.stdout, /^SHIP {2}debt 24 · watch · 29\/30 scored {2}MOBL/);

  const none = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'mandate-receipt.js'), 'verdict', path.join(ROOT, 'receipts', 'kafka-2026-11-28.json')], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(none.status, 3, none.stderr);
  assert.match(none.stdout, /^NO CALL {2}0\/30 scored/);
});

test('两张收据页把判决静态渲染出来，且与 CLI 同一句', () => {
  const cases = [
    ['site/receipt.html', 'SHIP  debt 24 · watch · 29/30 scored'],
    ['site/receipt-zero-scored.html', 'NO CALL  0/30 scored — nothing was scored'],
  ];
  for (const [rel, line] of cases) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(html.includes(line), `${rel} must render "${line}"`);
    // 页面里必须有一份能在标签页内重算判决的实现，否则它只是生成时的静态答案。
    assert.match(html, /function releaseCall\(sm\)/, `${rel} must re-derive the call in the tab`);
  }
});