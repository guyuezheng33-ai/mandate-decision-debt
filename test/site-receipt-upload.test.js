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

test('a dropped file is checked the same way as a picked one', () => {
  // 拖拽与选择必须走同一个函数；两条路径各写一遍，迟早只有一条被修。
  const gen = fs.readFileSync(path.join(ROOT, 'tools', 'receipt-page.js'), 'utf8');
  assert.match(gen, /async function loadFile\(f\)/, '没有统一的 loadFile');
  assert.match(gen, /addEventListener\('drop'/, '没有接管 drop');
  assert.match(gen, /dataTransfer\.files\[0\]/, 'drop 后没有取第一个文件');
  assert.equal(
    (gen.match(/box\.value = text/g) || []).length,
    1,
    '读文件写进验算框的地方不止一处，两条路径会漂移',
  );
  assert.ok(!/fetch\(|XMLHttpRequest/.test(gen), '生成器里出现了网络请求');
});

test('the two receipt pages link to each other, not to themselves', () => {
  const pairs = [
    { file: 'site/receipt.html', sibling: './receipt-zero-scored.html', self: './receipt.html' },
    { file: 'site/receipt-zero-scored.html', sibling: './receipt.html', self: './receipt-zero-scored.html' },
  ];
  for (const p of pairs) {
    const html = fs.readFileSync(path.join(ROOT, p.file), 'utf8');
    assert.ok(html.includes(`href="${p.sibling}"`), `${p.file} 没有链到另一张收据页`);
    // 页脚那一条以前两张页都指向 0 分页，于是 0 分页链到自己——读者点了不动，像个坏站。
    const footerLink = html.match(/<a href="([^"]+)">The same test on a receipt[^<]*<\/a>/);
    assert.ok(footerLink, `${p.file} 页脚缺"The same test"那一条`);
    assert.equal(footerLink[1], p.sibling, `${p.file} 的对照链接指向了 ${footerLink[1]}`);
  }
});