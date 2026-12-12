#!/usr/bin/env node
'use strict';

/**
 * 站内每一条链接和每一张图，是不是真的还能打开。
 *
 *   node tools/site-links.js            # 查线上（默认 GitHub Pages 域名）
 *   node tools/site-links.js --base https://example.com/foo/
 *
 * 为什么值得一个工具：评委看到的第一屏里只要有一条 404，整份材料会被读成"演示站"。
 * submission-check 管的是"链接写没写"，这个工具管的是"链接打不打得开"——
 * 两者不能互相替代。故意不接进 `npm run ci`：CI 不该因为 GitHub 抖动而红。
 */

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const ROOT = path.join(__dirname, '..');
const DEFAULT_BASE = 'https://guyuezheng33-ai.github.io/mandate-decision-debt/';
const PAGES = ['site/index.html', 'site/receipt.html', 'site/receipt-zero-scored.html'];

function argOf(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function head(url) {
  return new Promise((resolve) => {
    const req = https.request(
      url,
      { method: 'GET', headers: { 'User-Agent': 'mandate-site-links' } },
      (res) => {
        res.resume();
        resolve({ url, status: res.statusCode });
      },
    );
    req.on('error', (err) => resolve({ url, status: `ERR ${err.message}` }));
    req.setTimeout(20000, () => {
      req.destroy();
      resolve({ url, status: 'TIMEOUT' });
    });
    req.end();
  });
}

function linksIn(html, base) {
  const out = [];
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    let u = m[1];
    if (u.startsWith('data:') || u.startsWith('mailto:') || u.startsWith('#')) continue;
    if (u.startsWith('./')) u = base + u.slice(2);
    else if (!/^https?:/i.test(u)) u = base + u.replace(/^\//, '');
    out.push(u);
  }
  return out;
}

async function main() {
  const base = argOf('--base', DEFAULT_BASE);
  const seen = new Map();
  for (const p of PAGES) {
    const file = path.join(ROOT, p);
    if (!fs.existsSync(file)) {
      console.log(`missing page: ${p}`);
      process.exitCode = 1;
      continue;
    }
    for (const u of linksIn(fs.readFileSync(file, 'utf8'), base)) {
      if (!seen.has(u)) seen.set(u, p);
    }
  }
  const urls = [...seen.keys()];
  const bad = [];
  for (const u of urls) {
    const r = await head(u);
    if (r.status !== 200) bad.push(`${r.status}  ${u}   (in ${seen.get(u)})`);
  }
  console.log(`site links: ${urls.length} checked against ${base}`);
  if (bad.length) {
    console.log('DEAD:\n' + bad.join('\n'));
    process.exitCode = 1;
    return;
  }
  console.log('all 200');
}

main();