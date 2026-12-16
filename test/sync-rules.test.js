'use strict';

/**
 * 文档数字回填的诚实性。
 *
 * 真实事故：sync-counts 把 `(\d+)/(\d+)\s+PASS` 一律写成 `${passed}/${total} PASS`。
 * 某次 verify 有一条断言挂了，文档里于是出现 `462/463 PASS`——数字钉对了，结论却是假的，
 * 而"462/463 PASS"比"463/463 PASS"更容易被当成小瑕疵放过。所以这里钉两件事：
 *   - 变异：喂一段失败的账，回填后**不许**出现任何称 PASS 的判决词；
 *   - 对照：喂正常账，判决词仍然是 PASS（不许为了安全把绿也说成红）。
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { syncText } = require('../tools/sync-rules');

const SUITES = { empty: 8, receipt: 14 };

test('sync-rules：正常账（passed=total）回填后仍然是 PASS', () => {
  const src = '自检：total 460/460  => PASS，另见 460/460 PASS（59 suites）。';
  const { text } = syncText(src, { passed: 462, total: 462, suites: SUITES, suitesCount: 60 });
  assert.ok(text.includes('total 462/462  => PASS'), text);
  assert.ok(text.includes('462/462 PASS（60 suites）'), text);
  assert.ok(!/FAIL/.test(text), text);
});

test('sync-rules：失败账（passed<total）不得生成任何 PASS 判决词', () => {
  const src = '自检：total 460/460  => PASS，另见 460/460 PASS（59 suites）。';
  const { text } = syncText(src, { passed: 461, total: 462, suites: SUITES, suitesCount: 60 });
  assert.ok(text.includes('total 461/462  => FAIL'), text);
  assert.ok(text.includes('461/462 FAIL（60 suites）'), text);
  assert.equal(/461\/462\s+PASS/.test(text), false, `不该出现 461/462 PASS：${text}`);
  assert.equal(/\d+\/\d+\s+PASS/.test(text), false, `失败账里不该留 PASS：${text}`);
});

test('sync-rules：失败账里"N 条断言全过"必须改口，不许只换数字', () => {
  const src = '工程线：463 条断言全过、ci exit 0。';
  const { text } = syncText(src, { passed: 462, total: 463, suites: SUITES });
  assert.equal(text.includes('全过'), false, text);
  assert.ok(text.includes('463 条断言（1 条失败）'), text);
});

test('sync-rules：正常账里"全过"原样保留（不制造无谓漂移）', () => {
  const src = '工程线：463 条断言全过、ci exit 0。';
  const { text, changed } = syncText(src, { passed: 463, total: 463, suites: SUITES });
  assert.equal(changed, false, text);
  assert.ok(text.includes('463 条断言全过'), text);
});

test('sync-rules：中文「N 条断言 · M 套」两个数字都跟着回填', () => {
  const src = 'test/ 463 条断言 · 56 套（rules · tri）';
  const { text } = syncText(src, { passed: 470, total: 470, suites: SUITES, suitesCount: 63 });
  assert.ok(text.includes('470 条断言 · 63 套'), text);
});

test('sync-rules：前缀相近的组名不互相覆盖（entry vs agent-entry）', () => {
  const src = 'agent-entry 1/1 · entry 1/1';
  const { text } = syncText(src, { passed: 10, total: 10, suites: { entry: 9, 'agent-entry': 15 } });
  assert.ok(text.includes('agent-entry 15/15'), text);
  assert.ok(text.includes('entry 9/9'), text);
  assert.equal(text.includes('agent-entry 9/9'), false, text);
});