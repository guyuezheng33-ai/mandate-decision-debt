'use strict';

/**
 * 站上那两份 handover-*.md 必须就是 pack.js 现在会写出来的字节。
 *
 * 为什么值得一条测试：它们是"产品产出的那份文件"，不是转述。
 * 改一句 copy.json、改一条路由规则、改一个 gap 的算法，这两份纸都会变；
 * 页面若还挂着旧的那份，评委看到的就是一份和代码对不上的样例——
 * 比没有样例更糟。测试在这里重新生成到临时目录，逐字节比对。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const PAGES = [
  { run: 'runs/real-audit-mobl-30.json', site: 'site/handover-mobl.md' },
  { run: 'runs/real-audit-kafka-30.json', site: 'site/handover-kafka.md' },
];

test('site packs are the bytes pack.js writes today', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mandate-pack-'));
  for (const p of PAGES) {
    const out = path.join(tmp, path.basename(p.site));
    execFileSync(process.execPath, [path.join(ROOT, 'tools', 'pack.js'), p.run, '--out', out], {
      cwd: ROOT,
      stdio: 'ignore',
    });
    const fresh = fs.readFileSync(out);
    const shipped = fs.readFileSync(path.join(ROOT, p.site));
    assert.equal(
      shipped.toString('utf8'),
      fresh.toString('utf8'),
      `${p.site} 与 pack.js 当前输出不一致；重新生成：node tools/pack.js ${p.run} --out ${p.site}`,
    );
  }
});

test('the landing page links both packs', () => {
  const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
  for (const p of PAGES) {
    const href = `./${path.basename(p.site)}`;
    assert.ok(html.includes(`href="${href}"`), `index.html 少了 ${href}`);
  }
});

test('the pack states its own scan scope', () => {
  // 纸的第一句必须是"这一页是几条"，否则 30 条会被读成"项目只有 30 条"。
  const md = fs.readFileSync(path.join(ROOT, 'site', 'handover-mobl.md'), 'utf8');
  assert.match(md, /This page shows \d+ of \d+ items/);
  assert.match(md, /## Release sheet \(\d+\/9\)/);
});