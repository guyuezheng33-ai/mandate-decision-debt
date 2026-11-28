'use strict';
/**
 * A4 · 安装链接 live 探针（owner 第二站点实测前的可达性/形态检查）。
 * 拉 telegra.ph 说明页，提取页内安装按钮 href，断言它是签名的
 * developer.atlassian.com/console/install/<appId> 链接（而非死链 http://6.12.0.0）。
 * 注意：HTTP 可达 ≠ 能装上；第二站点真实安装是 owner 动作（见 04）。
 * 用法：node tools/install-link-probe.js
 */
const PAGE = 'https://telegra.ph/Install-Mandate-on-Jira-11-23';
const APP_ID = 'c3df8fe6-3626-4829-9025-47d55b1bde54';

async function main() {
  const res = await fetch(PAGE);
  if (!res.ok) { console.error(`探针 FAIL：说明页 HTTP ${res.status}`); process.exit(1); }
  const html = await res.text();
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  const install = hrefs.find((h) => h.includes('developer.atlassian.com/console/install/'));
  if (!install) { console.error('探针 FAIL：页内无 console/install 签名链接'); process.exit(1); }
  if (!install.includes(APP_ID)) { console.error('探针 FAIL：安装链接 appId 不符'); process.exit(1); }
  if (!/signature=/.test(install)) { console.error('探针 FAIL：安装链接缺 signature'); process.exit(1); }
  if (/http:\/\/6\.12\.0\.0/.test(html)) { console.error('探针 FAIL：页内仍含死链 http://6.12.0.0'); process.exit(1); }
  console.log('探针 PASS：页内按钮是签名 console/install 链接（appId 与 signature 齐）');
  console.log('安装链接（owner 复制到第二站点实测）：');
  console.log(install);
  console.log('下一步（owner）：用另一个能装 app 的 Jira 站点打开此链接 → 安装 → 开一个 issue 看 Mandate 面板出收据。');
}
main().catch((e) => { console.error('探针 FAIL：' + e.message); process.exit(1); });