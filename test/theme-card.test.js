'use strict';

/**
 * 主题卡闸门（2026-12-05 减面后新增）。
 *
 * 这一轮把主题从"审计可不可信"换成"接手包"，主题卡是唯一权威（PRODUCT.md 自立规矩：
 * 与 README 冲突时以它为准）。主题卡一旦漂回审计、或者写着"导出还没实现"这种自伤句，
 * 评委读到的就是另一个产品。所以在测试里钉死三件事：
 *   1. 八条卡面齐全，主角是接手的人、不是审计员；
 *   2. README 首屏指向的演示片真实存在，且带时间码（评委只读首屏）；
 *   3. 卡面说的"能导出"和代码里的导出入口一致。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const CARD_FIELDS = [
  'Theme',
  'Protagonist',
  'One-line value',
  'The object the user gets',
  'The one action demonstrable in 5 minutes',
  'Where the audit lives',
  'Denominator',
  'Rubric landing',
];

test('主题卡八条齐全', () => {
  const card = read('PRODUCT.md');
  const missing = CARD_FIELDS.filter((f) => !card.includes(`**${f}**`));
  assert.deepEqual(missing, [], `主题卡缺字段：${missing.join(', ')}`);
});

test('主角是接手的人，不是审计员', () => {
  const card = read('PRODUCT.md');
  assert.match(card, /Protagonist\*\* — the delivery lead/);
  assert.match(card, /Not an auditor/);
  assert.match(card, /Theme\*\* — Handover Pack/);
});

test('审计只准待在背景层，不准回到首屏', () => {
  const card = read('PRODUCT.md');
  // 卡面第 6 条明确写了审计出现在哪里
  assert.match(card, /screen 3, a collapsed/);
  // 首屏不许把 "audit" 当主张：先去掉文件名与链接目标，只看散文
  const prose = read('README.md')
    .split(/\r?\n/)
    .slice(0, 12)
    .join('\n')
    .replace(/`[^`]*`/g, '')
    .replace(/\]\([^)]*\)/g, ']')
    .toLowerCase();
  assert.ok(!prose.includes('audit'), 'README 首屏回到了审计主题');
});

test('README 首屏的演示片真实存在且带时间码', () => {
  const head = read('README.md').split(/\r?\n/).slice(0, 6).join('\n');
  // 2026-12-21 起首屏指向 51 秒真录屏（QNTwayknMes）；旧的 67 秒片 l3EcAeDM6vk 已被取代，不得回头引用
  assert.match(head, /QNTwayknMes/, '首屏没有指向当前 51 秒片');
  assert.doesNotMatch(head, /l3EcAeDM6vk/, '首屏又指回旧 67 秒片');
  assert.ok(
    fs.existsSync(path.join(ROOT, 'preview/video/handover-pack-live-final.mp4')),
    '演示片文件不存在',
  );
  const stamps = [...head.matchAll(/\b\d:\d{2}\b/g)].map((m) => m[0]);
  assert.ok(new Set(stamps).size >= 4, `首屏时间码太少（${stamps.join(' ')}），评委没法跳着看`);
});

test('卡面写的分母与 live 跑批文件一致', () => {
  // 主题卡第 7 条写着 "28 of 30 items carry no record"，这是全套材料里最常被手抄错的数字。
  // 直接对着 runs/real-audit-mobl-30.json 现算，任何一边改动都会红。
  const card = read('PRODUCT.md');
  const run = JSON.parse(read('runs/real-audit-mobl-30.json'));
  const { missing, stale, unknown } = run.counts;
  assert.equal(run.rows.length, 30, 'live 跑批不是 30 条');
  assert.match(card, new RegExp(`${missing} of ${run.rows.length} items carry no record`));
  assert.equal(missing + stale + unknown, run.rows.length, '三分类之和与行数不符');
});

test('卡面不写死人头数，也不承诺页面上没有的东西', () => {
  // 主题卡曾经写着"5 个人、每人一个问题"，而 MOBL 这一跑只点得出 1 个名字，
  // 页面上也没有"每人一个问题"这一栏。名单有几条由跑批决定，卡面只许描述形状。
  const card = read('PRODUCT.md');
  const line = card.split('\n').find((l) => l.includes('**The object the user gets**')) || '';
  assert.ok(line, '主题卡缺 The object 一行');
  assert.equal(/\b\d+\s+names\b/i.test(line), false, `卡面写死了人数：${line}`);
  const pack = read('src/engine/handover.js');
  assert.match(pack, /askList/, '导出里没有问询名单');
});

test('卡面说的"能导出"与代码一致', () => {
  const card = read('PRODUCT.md');
  assert.ok(!/not implemented/i.test(card), '主题卡还写着导出未实现');
  const handover = read('src/engine/handover.js');
  assert.match(handover, /packText/, 'handover.js 没有导出入口');
  assert.ok(fs.existsSync(path.join(ROOT, 'tools/pack.js')), 'headless 导出入口 tools/pack.js 不存在');
  assert.ok(JSON.parse(read('package.json')).scripts.pack, 'package.json 缺 pack script');
});