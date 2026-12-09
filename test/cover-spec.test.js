'use strict';

/**
 * 封面设计图的可判定守卫：数字必须来自真实导出件（preview/pack-en.md）、
 * 哈希必须对得上、v1 标题不得回潮。
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const SPEC = path.join(ROOT, 'preview', 'cover-spec.json');
const PACK = path.join(ROOT, 'preview', 'pack-en.md');

const spec = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
const pack = fs.readFileSync(PACK, 'utf8');

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function sectionCount(name) {
  const m = pack.match(new RegExp('^## ' + name + ' \\((\\d+)\\)\\s*$', 'm'));
  assert.ok(m, `pack is missing section: ${name}`);
  return Number(m[1]);
}

test('cover-spec：四个数字由真实导出件现算，不接受手改', () => {
  const expected = [
    sectionCount('Pick up'),
    sectionCount('Ask first'),
    sectionCount('Get it on record'),
    sectionCount('Cannot sort'),
  ];
  assert.deepEqual(spec.numbers, expected);
  assert.deepEqual(spec.labels, ['pick up', 'ask first', 'get on record', 'cannot sort']);
});

test('cover-spec：导出件自己写明这一页有几条，四个数字必须加得回来', () => {
  const m = pack.match(/^This page shows (\d+) of (\d+) items\s*$/m);
  assert.ok(m, 'pack is missing the "This page shows N of M items" line');
  const shown = Number(m[1]);
  assert.equal(spec.numbers.reduce((a, b) => a + b, 0), shown);
  assert.equal(spec.inputs.packScanned, Number(m[2]));
});

test('cover-spec：输入与输出哈希与磁盘文件逐字节相等', () => {
  assert.equal(spec.inputs.pack, 'preview/pack-en.md');
  assert.equal(spec.inputs.packSha256, sha256(PACK));
  assert.equal(
    spec.inputs.appViewSha256,
    sha256(path.join(ROOT, 'preview', 'jira-live', 'app-page.png')),
  );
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