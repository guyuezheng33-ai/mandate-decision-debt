'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { emptyStateOf, ledgerGapOf } = require('../src/engine/empty');

test('empty: a project that scans clean but has no items is "no-items", not "failed"', () => {
  const s = emptyStateOf({ ok: true, projectKey: 'KAN', items: [], countedCount: 0, itemCount: 0 });
  assert.equal(s.kind, 'no-items');
  assert.equal(s.projectKey, 'KAN');
});

test('empty: a page that failed to load is "failed" and keeps its code', () => {
  const s = emptyStateOf({ ok: false, code: 'E_403', projectKey: 'XYZ' });
  assert.equal(s.kind, 'failed');
  assert.equal(s.code, 'E_403');
});

test('empty: items present but nothing scorable is "nothing-scored", not a zero', () => {
  const s = emptyStateOf({ ok: true, projectKey: 'KAFKA', items: [{ key: 'A' }, { key: 'B' }], countedCount: 0 });
  assert.equal(s.kind, 'nothing-scored');
  assert.equal(s.items, 2);
});

test('empty: a normally graded project asks for no empty state', () => {
  const s = emptyStateOf({ ok: true, projectKey: 'MOBL', items: [{ key: 'A' }], countedCount: 29 });
  assert.equal(s.kind, 'graded');
  assert.equal(s.counted, 29);
});

test('empty: countedCount missing must not be read as "graded"', () => {
  const s = emptyStateOf({ ok: true, projectKey: 'MOBL', items: [{ key: 'A' }] });
  assert.equal(s.kind, 'nothing-scored');
});

test('ledger gap: a site with only this project says only-self', () => {
  const g = ledgerGapOf([{ ok: true, projectKey: 'KAN', here: true }]);
  assert.equal(g.kind, 'only-self');
});

test('ledger gap: rows that all failed say all-failed, never a zero row', () => {
  const g = ledgerGapOf([
    { ok: true, projectKey: 'KAN', here: true },
    { ok: false, projectKey: 'EO' },
    { ok: false, projectKey: 'FAC' },
  ]);
  assert.equal(g.kind, 'partial');
  assert.equal(g.failed, 2);

  const all = ledgerGapOf([{ ok: false, projectKey: 'EO' }, { ok: false, projectKey: 'FAC' }]);
  assert.equal(all.kind, 'all-failed');
  assert.equal(all.failed, 2);
});

test('ledger gap: an empty list is not "all failed"', () => {
  const g = ledgerGapOf([]);
  assert.equal(g.kind, 'only-self');
  assert.equal(g.failed, 0);
});