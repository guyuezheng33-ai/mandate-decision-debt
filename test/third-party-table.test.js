'use strict';

/**
 * 四份陌生站点 run 的钉子。
 *
 * 这里钉的不是"跑得好"，而是"不许被引用成它证明不了的东西"：
 *   1. 四份都必须自报 anonymous，并且写明 not a customer / not impact evidence；
 *   2. 四份都必须 30 条、0 分、0 条 missing/stale —— 在别人的站点上编造 finding 是最严重的失效；
 *   3. 站点必须是我们不拥有的主机（我们自己的两个租户出现在这张表里就是证据污染）；
 *   4. docs/THIRD-PARTY.md 里的表格必须能由 run 现算出来（`--check`），文档不可手改数字。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const RUNS = [
  'runs/real-audit-kafka-30.json',
  'runs/thirdparty-spark-30.json',
  'runs/thirdparty-conf-30.json',
  'runs/thirdparty-jenkins-30.json',
];

const OUR_TENANTS = /one-atlas-ngpq|guyuezheng33\.atlassian\.net/i;

function run(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

test('四份陌生站点 run 都自报匿名，并写明不是客户、不是影响证据', () => {
  for (const rel of RUNS) {
    const j = run(rel);
    assert.equal(j.anonymous, true, `${rel} must declare anonymous: true`);
    assert.match(String(j.note), /not a customer/i, `${rel} must say it is not a customer`);
    assert.match(String(j.note), /not impact evidence/i, `${rel} must say it is not impact evidence`);
    assert.ok(j.generatedAt, `${rel} needs a scan date`);
  }
});

test('四份合计 120 条、0 分、0 条编造 finding，且都不是我们的站点', () => {
  let items = 0;
  const hosts = new Set();
  for (const rel of RUNS) {
    const j = run(rel);
    const rows = j.rows || [];
    assert.equal(j.sample.fetched, 30, `${rel} must hold 30 items`);
    assert.equal(rows.length, 30, `${rel} rows must be 30`);
    assert.equal(j.aggregate.countedCount, 0, `${rel} must score nothing on a stranger's site`);
    const fabricated = rows.filter((r) => r.verdict === 'missing' || r.verdict === 'stale');
    assert.equal(fabricated.length, 0, `${rel} invented ${fabricated.length} findings`);
    assert.doesNotMatch(j.site, OUR_TENANTS, `${rel} points at one of our own tenants`);
    items += rows.length;
    hosts.add(new URL(j.site).host);
  }
  assert.equal(items, 120);
  assert.equal(hosts.size, 3);
});

test('docs/THIRD-PARTY.md 的表格与归档 run 一致（不可手改）', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'third-party-table.js'), '--check'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.match(r.stdout, /4 projects · 3 hosts · 120 items · 0 scored · 0 findings/);
});