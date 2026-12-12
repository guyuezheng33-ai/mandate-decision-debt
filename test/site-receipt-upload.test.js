'use strict';

/**
 * 收据页必须能验"别人给的收据"，不只是自己嵌进去的那一份。
 *
 * 这一条存在的理由很具体：评委手上可能拿着一份从别处导出的 receipt.json。
 * 如果页面只能验自带的那一份，"可复核"就退化成"可观看"。
 * 生成器改了、页面被重新生成、或者有人手改 HTML，这条会先红。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PAGES = ['site/receipt.html', 'site/receipt-zero-scored.html'];

for (const p of PAGES) {
  test(`${p} accepts a receipt the reader brings`, () => {
    const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
    assert.match(html, /<h2>Check a receipt you were given<\/h2>/, '缺了"检查别人给的收据"这一节');
    assert.match(html, /<input id="file" type="file"[^>]*accept="\.json,application\/json"/, '文件选择器缺失或不再接受 json');
    assert.match(html, /files && \$\('file'\)\.files\[0\]/, '没有读 files[0] 的处理器');
    assert.match(html, /await f\.text\(\)/, '没有把文件读成文本');
    assert.match(html, /box\.value = text/, '读到的文本没有进入验算框');
    // 不上传：这一句是承诺，也是事实（页面没有任何 fetch/XHR）。
    assert.ok(!/fetch\(|XMLHttpRequest/.test(html), '页面里出现了网络请求，与"文件不离开浏览器"的承诺不符');
  });
}

test('the generator is the source of both pages', () => {
  const gen = fs.readFileSync(path.join(ROOT, 'tools', 'receipt-page.js'), 'utf8');
  assert.match(gen, /Check a receipt you were given/, '生成器里没有这一节，页面只是被手改过');
});