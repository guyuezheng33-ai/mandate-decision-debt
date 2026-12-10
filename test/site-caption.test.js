'use strict';

/**
 * 首屏那张图和旁边的话必须说同一件事。
 *
 * 验收现场：图注写 `Nothing on this page is a mock-up`，第②步写「tab 落在 List 之后」，
 * 可图里的 tab 行是 `Calendar · Mandate · More` —— 图是 12-09 的旧布局，读者一眼看出图文互打，
 * 而绝对表述把这种不一致钉成了"撒谎"。
 *
 * 现在的口径：图保留（它确实是真机截图，不拿新图冒充），但图注必须自己交代这是哪一版布局，
 * 并指回第②步描述的现实。以下断言保证：绝对表述不许回来、图注不许再和图打架。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'site', 'index.html'), 'utf8');

function caption() {
  const m = HTML.match(/<p class="caption">([\s\S]*?)<\/p>/);
  assert.ok(m, '首屏图注不见了');
  return m[1];
}

test('不再出现「这一页没有一张是假图」这种绝对表述', () => {
  assert.equal(/Nothing on this page is a mock-up/i.test(HTML), false);
});

test('图注交代了图里真实的 tab 行，并说清它和现在站点的差别', () => {
  const c = caption();
  assert.match(c, /Calendar/, '图注没提图里实际画着的 tab 行');
  assert.match(c, /List/, '图注没交代 List 这个差异');
  assert.match(c, /step 2/i, '图注没指回安装第②步');
  assert.match(c, /9 December 2026/, '缺拍摄日期');
});

test('安装第②步仍然写「List 之后」（别为了对齐图去改错文案）', () => {
  assert.match(HTML, /right after <b>List<\/b>/);
});

test('落地页为第二个 Graph 权限给了理由（scope 有使用点，不是白要）', () => {
  assert.match(HTML, /read:graph:user:atlassian/);
  assert.match(HTML, /review trace/i);
});