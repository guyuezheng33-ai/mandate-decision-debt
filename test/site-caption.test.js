'use strict';

/**
 * 首屏那张图和旁边的话必须说同一件事。
 *
 * 历史：图注一度写 `Nothing on this page is a mock-up`，第②步写「tab 落在 List 之后」，
 * 而图里是 12-09 的旧布局（`Calendar · Mandate · More`），图文互打，绝对表述把它钉成了撒谎。
 *
 * 现在：首屏换成 12-13 的真机截图，tab 行是 `Summary · Timeline · Backlog · Active sprints ·
 * Mandate · More` —— 这个租户里 Mandate 排在冲刺视图之后，不在 List 紧后面。图注必须自己
 * 交代这一点并指回第②步，以下断言保证：绝对表述不许回来、图注不许再和图打架、图片尺寸和文件一致。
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
  assert.match(c, /Active sprints/, '图注没提图里实际画着的 tab 行');
  assert.match(c, /List/, '图注没交代 List 这个差异');
  assert.match(c, /step 2/i, '图注没指回安装第②步');
  assert.match(c, /13 December 2026/, '缺拍摄日期');
});

test('安装第②步仍然写「List 之后」（别为了对齐图去改错文案）', () => {
  assert.match(HTML, /right after <b>List<\/b>/);
});

test('首屏图声明了真实像素尺寸，且和磁盘上的文件一致', () => {
  const m = HTML.match(/<img src="assets\/jira-page\.png"[^>]*width="(\d+)" height="(\d+)"/);
  assert.ok(m, '首屏图没有宽高声明');
  const buf = fs.readFileSync(path.join(__dirname, '..', 'site', 'assets', 'jira-page.png'));
  // PNG IHDR: width at 16..20, height at 20..24
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  assert.equal(Number(m[1]), w, 'HTML 声明的宽和文件不符');
  assert.equal(Number(m[2]), h, 'HTML 声明的高和文件不符');
});

test('Impact 并排图两张都在盘上，且声明尺寸与文件一致', () => {
  for (const name of ['gap-left.png', 'gap-right.png']) {
    const m = HTML.match(new RegExp(`src="assets/${name}"[^>]*width="(\\d+)" height="(\\d+)"`));
    assert.ok(m, `${name} 没有宽高声明`);
    const buf = fs.readFileSync(path.join(__dirname, '..', 'site', 'assets', name));
    assert.equal(Number(m[1]), buf.readUInt32BE(16), `${name} 宽不符`);
    assert.equal(Number(m[2]), buf.readUInt32BE(20), `${name} 高不符`);
  }
});

test('落地页为第二个 Graph 权限给了理由（scope 有使用点，不是白要）', () => {
  assert.match(HTML, /read:graph:user:atlassian/);
  assert.match(HTML, /review trace/i);
});