'use strict';

/** 封面设计图的可判定守卫：数字必须来自 live 审计、哈希必须对得上、v1 标题不得回潮。 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const SPEC = path.join(ROOT, 'preview', 'cover-spec.json');

const spec = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
const run = JSON.parse(fs.readFileSync(path.join(ROOT, 'runs', 'real-audit-mobl-30.json'), 'utf8'));

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

test('cover-spec：四个数字由 live 审计现算，不接受手改', () => {
  const expected = [
    run.rows.length - run.counts.missing - run.counts.stale - run.counts.unknown,
    run.counts.stale,
    run.counts.missing,
    run.counts.unknown,
  ];
  assert.deepEqual(spec.numbers, expected);
  assert.deepEqual(spec.labels, ['pick up', 'ask first', 'get on record', 'cannot sort']);
});

test('cover-spec：输入与输出哈希与磁盘文件逐字节相等', () => {
  assert.equal(spec.inputs.auditSha256, sha256(path.join(ROOT, 'runs', 'real-audit-mobl-30.json')));
  assert.equal(spec.inputs.appViewSha256, sha256(path.join(ROOT, 'preview', 'shot-top.png')));
  assert.equal(spec.outputSha256, sha256(path.join(ROOT, 'preview', 'devpost-cover.png')));
});

test('cover-spec：当前 v2 主题，v1 标题不得回潮', () => {
  assert.match(spec.headline, /hand back a pack/);
  assert.doesNotMatch(spec.headline, /Who approved this/i);
  assert.equal(spec.kind, 'designed cover graphic, not a live site capture');
});

test('cover-spec：产物是 1200x630 PNG', () => {
  const bytes = fs.readFileSync(path.join(ROOT, 'preview', 'devpost-cover.png'));
  assert.equal(bytes.subarray(1, 4).toString('ascii'), 'PNG');
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
});
