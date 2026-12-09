'use strict';
/**
 * A4 · 安装链接探针（本地形态检查）。
 *
 * 背景：主 app 已提交 Marketplace listing，Atlassian 的规则是"有了 license 或已送审
 * 的 app 不能再走安装链接"，所以对外分发的是同代码的**未授权副本**（Forge 官方给的
 * 唯一解法）。副本 app id = af8ffd49-a3a0-4a5f-90ef-6b42f95038d0，distribution 设为
 * Sharing with anyone，安装链接写在 README 首屏。
 *
 * 本探针只验"仓库里写出去的链接是不是那串签名链接"，不发网络请求：
 * 服务器端 fetch 会先跳到登录页、看不到落点文案，做落点断言只会得到假 PASS/假 FAIL。
 * 真装上与否由 owner 在站点上实测（见 docs/INSTALL-SECOND-SITE.md）。
 *
 * 用法：node tools/install-link-probe.js
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const README = path.join(ROOT, 'README.md');
const COPY_APP_ID = 'af8ffd49-a3a0-4a5f-90ef-6b42f95038d0';

function main() {
  const text = fs.readFileSync(README, 'utf8');
  const m = text.match(/https:\/\/developer\.atlassian\.com\/console\/install\/[^\s)"']+/);
  if (!m) {
    console.error('探针 FAIL：README 首屏没有 console/install 安装链接');
    process.exit(1);
  }
  const link = m[0];
  if (!link.includes(COPY_APP_ID)) {
    console.error('探针 FAIL：安装链接指向的不是未授权副本 app（应含 ' + COPY_APP_ID + '）');
    console.error('  实际：' + link.slice(0, 120) + '…');
    process.exit(1);
  }
  if (!/signature=/.test(link)) { console.error('探针 FAIL：安装链接缺 signature'); process.exit(1); }
  if (!/product=jira/.test(link)) { console.error('探针 FAIL：安装链接缺 product=jira'); process.exit(1); }
  if (/telegra\.ph\/Install-Mandate-on-Jira/.test(text)) {
    console.error('探针 FAIL：README 仍在指向旧的 telegra.ph 安装页（那页上的链接已失效）');
    process.exit(1);
  }
  console.log('探针 PASS：README 首屏是副本 app 的签名安装链接（appId + signature + product=jira）');
  console.log('安装链接：');
  console.log(link);
  console.log('下一步（owner）：用无痕窗口打开此链接 → 装到任一带 Jira 的站点 → 开一个 issue 看 Mandate 面板。');
}

main();