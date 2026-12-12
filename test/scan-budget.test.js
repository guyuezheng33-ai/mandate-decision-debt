'use strict';

/**
 * 一个数字，四个面：项目页脚、导出件、落地页、提交稿。
 *
 * 事故：界面写死 limit: 40，落地页与提交稿对外说 25 → 真机页脚印
 * `8 of 40 requested scanned`，落地页印 `Eight of twenty-five requested`。
 * 上一轮的测试把 25 写成夹具常量，测试机于是永远绿，真机永远 40 —— 这就是假绿。
 *
 * 现在 25 只存在于 src/io/scan-budget.js。本文件拿它去比对外文案，
 * 也拿它去比界面 payload 与 REST 默认值；谁单方面改数字，这里先红。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const { PROJECT_SCAN_REQUEST } = require('../src/io/scan-budget');

const SITE = read('site/index.html');
const APP = read('src/ui/src/app.js');
const REST = read('src/ports/evidence.rest.js');
const HANDOVER = read('src/engine/handover.js');

const WORDS = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9,
};

/** "twenty-five" → 25；"eight" → 8。只够读这两种写法，读不懂就返回 NaN（宁红不猜）。 */
function wordToNumber(text) {
  const parts = String(text).toLowerCase().split('-');
  if (parts.length === 1) return WORDS[parts[0]] ?? NaN;
  const tens = WORDS[parts[0]];
  const ones = WORDS[parts[1]];
  return tens && ones ? tens + ones : NaN;
}

function siteRequested() {
  const meta = SITE.match(/(\d+)\s+work items/);
  assert.ok(meta, '落地页找不到 "N work items" 这句');
  return Number(meta[1]);
}

function siteRequestedInWords() {
  const m = SITE.match(/([A-Za-z-]+)\s+of\s+([A-Za-z-]+)\s+requested/);
  assert.ok(m, '落地页找不到 "Eight of twenty-five requested" 这句');
  return { fetched: wordToNumber(m[1]), requested: wordToNumber(m[2]) };
}

// 提交稿在仓库外（owner 的 07 稿）。有就读、没有就跳过——但绝不假装读过。
// 路径不写死本机绝对路径：可用 MANDATE_SUBMISSION_MD 覆盖，默认取仓库上一级。
const SUBMISSION = process.env.MANDATE_SUBMISSION_MD
  ? path.resolve(process.env.MANDATE_SUBMISSION_MD)
  : path.join(ROOT, '..', '07_Devpost提交稿.md');

test('落地页的两处数字与常量一致（数字写法 + 英文写法都查）', () => {
  assert.equal(siteRequested(), PROJECT_SCAN_REQUEST, '落地页 "N work items" 与常量不一致');
  const words = siteRequestedInWords();
  assert.equal(words.requested, PROJECT_SCAN_REQUEST, '落地页 "Eight of twenty-five requested" 与常量不一致');
  assert.equal(words.fetched, 8, '落地页写的每页条数不是 8');
});

test('提交稿里的 "N of M requested scanned" 与常量一致', (t) => {
  if (!fs.existsSync(SUBMISSION)) {
    t.skip(`提交稿不在本机：${SUBMISSION}`);
    return;
  }
  const doc = fs.readFileSync(SUBMISSION, 'utf8');
  // 两种句式都算数：界面页脚与 .md 导出用的是 exScanCap
  // （`Project asked for {r}; this page reads {c} per load.`），
  // 早期提交稿用的是 `{f} of {r} requested scanned`。只认其中一种会让闸门假红。
  const hits = [
    ...[...doc.matchAll(/(\d+)\s+of\s+(\d+)\s+requested scanned/g)].map((h) => ({
      f: Number(h[1]),
      r: Number(h[2]),
      raw: h[0],
    })),
    ...[...doc.matchAll(/asked for\s+(\d+);\s*this page reads\s+(\d+)/g)].map((h) => ({
      f: Number(h[2]),
      r: Number(h[1]),
      raw: h[0],
    })),
  ];
  assert.ok(hits.length > 0, '提交稿里找不到扫描上限句式（requested scanned 或 asked for … this page reads …）');
  for (const h of hits) {
    assert.equal(h.r, PROJECT_SCAN_REQUEST, `提交稿写的是 ${h.raw}`);
    assert.equal(h.f, 8, `提交稿写的每页条数不对：${h.raw}`);
  }
});

test('界面提交 payload 用常量，不许自己写死数字', () => {
  assert.match(APP, /limit:\s*PROJECT_SCAN_REQUEST/, '界面 payload 没用 PROJECT_SCAN_REQUEST');
  // 反例：任何人再写回 limit: 40 / limit: 25 都必须红。
  assert.equal(/limit:\s*\d+/.test(APP), false, '界面 payload 里又出现了写死的 limit 数字');
  assert.match(APP, /from '\.\.\/\.\.\/io\/scan-budget'/, 'app.js 没 import 常量');
});

test('REST 端口的默认请求数用同一个常量', () => {
  assert.match(REST, /limit = PROJECT_SCAN_REQUEST/);
  assert.equal(/limit = \d+/.test(REST), false, 'REST 默认值又被写死成数字');
  assert.match(REST, /require\('\.\.\/io\/scan-budget'\)/);
});

test('页脚与导出件读的是同一个 scan.requested，不许各算各的', () => {
  // 页脚：{r} 来自 payload 里的 scan.requested。
  assert.match(APP, /\{r\}'?,\s*s\.requested/);
  // 导出件：{r} 同样来自 view.scan.requested。
  assert.match(HANDOVER, /r:\s*scan\.requested/);
  // 反例：任何一边写死 25 都必须红。
  assert.equal(/replace\('\{(r|f)\}',\s*\d+\)/.test(APP), false, '页脚里写死了扫描数字');
  assert.equal(/\{\s*r:\s*\d+/.test(HANDOVER), false, '导出件里写死了请求数');
});

test('上限行跟着 payload 走：40 就该说 40，不许偷换成 25', () => {
  const { buildPack } = require('../tools/pack');
  const run = JSON.parse(fs.readFileSync(path.join(ROOT, 'runs', 'real-audit-mobl-30.json'), 'utf8'));
  const pack = (requested) => buildPack(
    { aggregate: { ...run.aggregate, scan: { source: 'rest', requested, fetched: 8, cap: 8, capped: true, hasMore: true } } },
    'en',
  ).text;
  assert.match(pack(PROJECT_SCAN_REQUEST), new RegExp(`Project asked for ${PROJECT_SCAN_REQUEST}; this page reads 8 per load\\.`));
  const forty = pack(40);
  assert.match(forty, /Project asked for 40; this page reads 8 per load\./);
  assert.equal(new RegExp(`asked for ${PROJECT_SCAN_REQUEST};`).test(forty), false, '40 被偷换成了 25');
});