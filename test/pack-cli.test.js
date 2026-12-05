'use strict';

/**
 * 接手包 CLI：一份保存好的跑批 → 一份三张纸的 Markdown。
 * 这条路径存在的理由：评委不需要 Jira 站点，也能拿到与本产品页上同源的包。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { buildPack } = require('../tools/pack');

const RUN = path.join(__dirname, '..', 'runs', 'real-audit-mobl-30.json');

test('包里有三张纸：清单、放行单、问询名单', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { text } = buildPack(run, 'en');
  assert.match(text, /## Pick up \(0\)/);
  assert.match(text, /## Ask first \(1\)/);
  assert.match(text, /## Get it on record \(28\)/);
  assert.match(text, /## Who to ask/);
  assert.match(text, /## Release sheet \(3\/9\)/);
});

test('30 条一条不少，计数与跑批一致', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { view, text } = buildPack(run, 'en');
  assert.equal(view.items.length, 30);
  assert.equal(view.pack.counts.pick + view.pack.counts.ask + view.pack.counts.file + view.pack.counts.unsorted, 30);
  const rows = text.split('\n').filter((l) => /^- MOBL-\d+/.test(l));
  assert.equal(rows.length, 30);
});

test('英文包里不出现中文标签（投影语言不串台）', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { text } = buildPack(run, 'en');
  assert.equal(/[\u4e00-\u9fff]/.test(text), false);
});

test('中文包用中文标签，且仍是同一批 30 条', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { text } = buildPack(run, 'zh');
  assert.match(text, /接着干/);
  const rows = text.split('\n').filter((l) => /^- MOBL-\d+/.test(l));
  assert.equal(rows.length, 30);
});

test('放行单九个勾来自真实记录，不是硬编码的 3/9', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { view } = buildPack(run, 'en');
  const ids = view.release.checks.map((c) => `${c.id}:${c.ok ? 'y' : 'n'}`);
  assert.deepEqual(ids, [
    'record:n', 'current:n', 'uncontested:y', 'owner:y', 'document:y',
    'dated:n', 'coverage:n', 'scan:n', 'known:n',
  ]);
  assert.equal(view.release.passed, 3);
  assert.equal(view.release.total, 9);
});