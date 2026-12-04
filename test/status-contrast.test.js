'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { contrast } = require('../tools/status-contrast');

const RUN = path.join(__dirname, '..', 'runs', 'real-audit-mobl-30.json');
const live = JSON.parse(fs.readFileSync(RUN, 'utf8'));

test('status contrast reads the real live run and finds the authority gap', () => {
  const c = contrast(live);
  assert.equal(c.itemCount, 30);
  assert.ok(c.missingWithStatus > 0, 'live run must show items with status but no authority record');
  assert.ok(c.staleWithStatus > 0, 'live run must show a stale authority item');
  assert.equal(c.verdicts.missing + c.verdicts.stale + c.verdicts.unknown, 30);
});

test('status contrast is deterministic on the same input', () => {
  assert.deepEqual(contrast(live), contrast(live));
});

test('status contrast refuses an empty run instead of reporting a clean result', () => {
  assert.throws(() => contrast({ aggregate: { items: [] } }), /no aggregate.items/);
});
