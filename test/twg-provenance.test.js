'use strict';
// B4 · TWG provenance 结构校验：合法 twg 载荷 PASS；REST/fixture 改标或结构不符 FAIL。
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateTwgProvenance } = require('../tools/twg-provenance-check');

const base = {
  issueKey: 'MOBL-57',
  source: 'twg',
  authority: { verdict: 'stale' },
  criteria: Array.from({ length: 6 }, (_, i) => ({ p: `P${i + 1}`, state: 'clear' })),
  coverage: { known: 2, total: 3 },
};

test('合法 TWG 载荷 → PASS', () => {
  const r = validateTwgProvenance(base);
  assert.equal(r.status, 'PASS');
  assert.equal(r.verdict, 'stale');
});

test('REST source 改标 twg 被拒 → FAIL', () => {
  const r = validateTwgProvenance({ ...base, source: 'rest' });
  assert.equal(r.status, 'FAIL');
});

test('issueKey 不是 MOBL-57 → FAIL', () => {
  const r = validateTwgProvenance({ ...base, issueKey: 'MOBL-56' });
  assert.equal(r.status, 'FAIL');
});

test('criteria 行数 ≠ 6 → FAIL', () => {
  const r = validateTwgProvenance({ ...base, criteria: base.criteria.slice(0, 5) });
  assert.equal(r.status, 'FAIL');
});

test('空载荷 → FAIL', () => {
  assert.equal(validateTwgProvenance(null).status, 'FAIL');
});
