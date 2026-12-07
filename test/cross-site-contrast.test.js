'use strict';

/** 跨站对照的反例守卫：匿名站点不许编 finding，免责声明不许被删，路线数必须与计数一致。 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { readRun, classify, RUNS } = require('../tools/cross-site-contrast');

const mobl = readRun('mobl');
const kafka = readRun('kafka');

test('MOBL：28 missing / 1 stale / 1 unknown → 0 / 1 / 28 / 1，四路合计 30', () => {
  const { routes, fabricatedFinding } = classify(mobl);
  assert.deepEqual(routes, { pickUp: 0, askFirst: 1, getOnRecord: 28, cannotSort: 1 });
  assert.equal(fabricatedFinding, false);
  assert.equal(Object.values(routes).reduce((a, b) => a + b, 0), mobl.fetched);
});

test('KAFKA：匿名 30 条全 unknown，不许出现 missing / stale', () => {
  const { routes, fabricatedFinding } = classify(kafka);
  assert.equal(kafka.anonymous, true);
  assert.deepEqual(routes, { pickUp: 0, askFirst: 0, getOnRecord: 0, cannotSort: 30 });
  assert.equal(fabricatedFinding, false);
  assert.match(kafka.note, /not a customer/i);
  assert.match(kafka.note, /not impact evidence/i);
});

test('反例：匿名 run 若被篡改成 30 missing，立刻拒绝', () => {
  const forged = JSON.parse(fs.readFileSync(RUNS.kafka, 'utf8'));
  forged.counts = { missing: 30 };
  const tmp = path.join(os.tmpdir(), `cross-site-forged-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify(forged));
  try {
    assert.equal(classify(readRun('kafka', tmp)).fabricatedFinding, true);
  } finally {
    fs.unlinkSync(tmp);
  }
});

test('readRun：缺 site / counts / rows 的不完整产物直接拒绝', () => {
  const tmp = path.join(os.tmpdir(), `cross-site-incomplete-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify({ sample: { fetched: 30 } }));
  try {
    assert.throws(() => readRun('kafka', tmp), /not a completed audit run/);
  } finally {
    fs.unlinkSync(tmp);
  }
});
