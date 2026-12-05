'use strict';

/**
 * 第三站点跑批的诚实性钉子：这是一份"别人的公开站点、匿名只读"的产物。
 * 它只能用来证明"引擎在陌生站点上拒绝判定"，不许被引用成客户证据或影响证据。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RUN = path.join(__dirname, '..', 'runs', 'real-audit-kafka-30.json');

test('第三站点跑批标了匿名、标了不是客户', () => {
  const j = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  assert.equal(j.anonymous, true);
  assert.equal(j.site, 'https://issues.apache.org/jira');
  assert.match(j.note, /not a customer/i);
  assert.match(j.note, /not impact evidence/i);
});

test('30 条全部拒绝判定，没有编造 missing', () => {
  const j = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  assert.equal(j.sample.fetched, 30);
  assert.deepEqual(j.counts, { unknown: 30 });
  assert.equal(j.counts.missing, undefined);
  assert.equal(j.counts.stale, undefined);
});