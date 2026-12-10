'use strict';

/**
 * 项目页脚那一行的等级词。
 *
 * 验收时读到的真页脚是：
 *   `0 Decision debt · healthy · 4/8 countable · 4 unknown · 4 with a gap, certainty 32%`
 * 半页没判出来还自称 healthy，和「它从不猜」直接顶牛。
 * 这一页的 certainty 是 4/8 = 0.5，正好等于 PARTIAL 门槛，靠 certainty 兜底拦不住，
 * 所以守卫必须挂在 unknown > 0 上，下面第 5 条专门钉这件事。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { gradeWordFor } = require('../src/engine/statline');

const EN = {
  gradeNames: { healthy: 'healthy', watch: 'watch', at_risk: 'at risk', critical: 'critical' },
  scoredUnread: '0 scored · {u} unread',
};
const ZH = {
  gradeNames: { healthy: '健康', watch: '关注', at_risk: '高危', critical: '严重' },
  scoredUnread: '0 条有分 · {u} 条未读',
};

test('healthy + 4 条读不出来 → 不许出现 healthy', () => {
  const d = { grade: 'healthy', disclosure: { counted: 4, total: 8, unknown: 4 } };
  const word = gradeWordFor(d, EN);
  assert.equal(/healthy/i.test(word), false, `实际输出：${word}`);
  assert.match(word, /4 unread/);
});

test('unknown 归零时仍说 healthy（守卫不能过度触发）', () => {
  const d = { grade: 'healthy', disclosure: { counted: 8, total: 8, unknown: 0 } };
  assert.equal(gradeWordFor(d, EN), 'healthy');
});

test('中文同一套逻辑：健康 → 0 条有分 · 4 条未读', () => {
  const d = { grade: 'healthy', disclosure: { counted: 4, total: 8, unknown: 4 } };
  const word = gradeWordFor(d, ZH);
  assert.equal(/健康/.test(word), false, `实际输出：${word}`);
  assert.match(word, /4 条未读/);
});

test('非 healthy 等级不受影响：watch 照旧说 watch', () => {
  const d = { grade: 'watch', disclosure: { counted: 4, total: 8, unknown: 4 } };
  assert.equal(gradeWordFor(d, EN), 'watch');
});

test('certainty 恰好 0.5 也要拦（不能用 certainty < 0.5 兜底）', () => {
  // 真机那一页就是 4/8 = 0.5；若守卫写成 certainty < 0.5，这条会退回 healthy。
  const d = { grade: 'healthy', certainty: 0.5, disclosure: { counted: 4, total: 8, unknown: 4 } };
  const word = gradeWordFor(d, EN);
  assert.equal(/healthy/i.test(word), false, 'certainty 0.5 不是放行理由');
});

test('缺 disclosure 时不编数字，也不会崩', () => {
  assert.equal(gradeWordFor({ grade: 'healthy' }, EN), 'healthy');
  assert.equal(gradeWordFor({}, EN), '');
  assert.equal(gradeWordFor(null, EN), '');
});

test('界面确实把页脚那一行接到了 gradeWordFor（不是改了函数没人用）', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'src', 'app.js'), 'utf8');
  assert.ok(src.includes("from '../../engine/statline'"), 'app.js 没 import statline');
  assert.ok(/gradeWordFor\(d, \{ gradeNames:/.test(src), '页脚没有走 gradeWordFor');
  // 反例：改回旧的 gradeLabel(d.grade) 直出必须被判红。
  assert.equal(
    /packmeta">\$\{esc\(String\(d\.debt == null \? '–' : d\.debt\)\)\} <small>\$\{esc\(t\(\)\.score\)\}<\/small> · \$\{esc\(gradeLabel\(d\.grade\)\)\}/.test(src),
    false,
    '页脚又改回直接印 d.grade',
  );
});

test('copy.json 两种语言都有 scoredUnread', () => {
  const copy = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'src', 'copy.json'), 'utf8'));
  for (const lang of ['en', 'zh']) {
    assert.equal(typeof copy[lang].scoredUnread, 'string', `${lang} 缺 scoredUnread`);
    assert.match(copy[lang].scoredUnread, /\{u\}/, `${lang} 的 scoredUnread 没有 {u} 占位`);
  }
});
test('两种「否」必须能分开读：stale 说 No — stale，缺记录说 No record', () => {
  const copy = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'src', 'copy.json'), 'utf8'));
  for (const lang of ['en', 'zh']) {
    const no = copy[lang].validNo;
    const missing = copy[lang].validMissing;
    assert.notEqual(no, missing, `${lang}: 过期与缺记录用了同一句话`);
    assert.notEqual(no, copy[lang].validYes, `${lang}: 否与是用了同一句话`);
  }
  assert.match(copy.en.validNo, /stale/);
  assert.match(copy.zh.validNo, /过期/);
  // 中文包里「先补一张纸」是给读者看的糊涂话，换成「待补记录」。
  assert.equal(copy.zh.pack.file, '待补记录');
});
