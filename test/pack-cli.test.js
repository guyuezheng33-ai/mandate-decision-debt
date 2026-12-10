'use strict';

/**
 * 接手包 CLI：一份保存好的跑批 → 一份三张纸的 Markdown。
 * 这条路径存在的理由：评委不需要 Jira 站点，也能拿到与本产品页上同源的包。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { buildPack } = require('../tools/pack');

const RUN = path.join(__dirname, '..', 'runs', 'real-audit-mobl-30.json');

test('包里有三张纸：清单、放行单、问询名单', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { text } = buildPack(run, 'en');
  assert.match(text, /## Pick up \(0\)/);
  assert.match(text, /## Ask first \(1\)/);
  assert.match(text, /## Get it on record \(28\)/);
  assert.match(text, /## Who to ask/);
  assert.match(text, /## Release sheet \(3\/9\)/);
  // 离线路径不变：30 条跑批仍然生成 30 of 30 的包，和真站点那一页的 8 of 8 是两条路。
  assert.match(text, /^This page shows 30 of 30 items$/m);
});

test('放行单与名单排在那 28 条明细之前（第一页就说清能不能放行、先去问谁）', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { text } = buildPack(run, 'en');
  const at = (re) => text.search(re);
  assert.ok(at(/## Release sheet/) < at(/## Get it on record/), '放行单在明细前');
  assert.ok(at(/## Who to ask/) < at(/## Get it on record/), '名单在明细前');
});

test('入库的 preview/pack-en.md 就是 2026-12-09 从真站点下载的那一份', () => {
  // 演示片 0:48 与评委点开的示例文件都指向这份 md。它不是 CLI 现算出来的，
  // 是从 one-atlas-ngpq 的 MOBL 项目页按下 Download .md 落盘的原件：
  // 原件留在 preview/handover-mobl-2026-12-09.md，两者必须逐字节相同。
  const onDisk = fs.readFileSync(path.join(__dirname, '..', 'preview', 'pack-en.md'), 'utf8');
  const raw = fs.readFileSync(
    path.join(__dirname, '..', 'preview', 'handover-mobl-2026-12-09.md'),
    'utf8',
  );
  assert.equal(onDisk.replace(/\r\n/g, '\n'), raw.replace(/\r\n/g, '\n'));
  assert.match(onDisk, /^This page shows 8 of 8 items$/m);
  assert.match(onDisk, /## Release sheet \(3\/9\)/);
  const sum = ['Pick up', 'Ask first', 'Get it on record', 'Cannot sort']
    .map((n) => Number((onDisk.match(new RegExp('^## ' + n + ' \\((\\d+)\\)$', 'm')) || [])[1]))
    .reduce((a, b) => a + b, 0);
  assert.equal(sum, 8, '四路线之和必须等于包自己写的 8 of 8');
});

test('30 条一条不少，计数与跑批一致', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { view, text } = buildPack(run, 'en');
  assert.equal(view.items.length, 30);
  assert.equal(view.pack.counts.pick + view.pack.counts.ask + view.pack.counts.file + view.pack.counts.unsorted, 30);
  const rows = text.split('\n').filter((l) => /^- MOBL-\d+/.test(l));
  assert.equal(rows.length, 30);
});

test('英文包里不出现中文标签（投影语言不串台）', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { text } = buildPack(run, 'en');
  assert.equal(/[\u4e00-\u9fff]/.test(text), false);
});

test('中文包用中文标签，且仍是同一批 30 条', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { text } = buildPack(run, 'zh');
  assert.match(text, /接着干/);
  const rows = text.split('\n').filter((l) => /^- MOBL-\d+/.test(l));
  assert.equal(rows.length, 30);
});

test('放行单九个勾来自真实记录，不是硬编码的 3/9', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const { view } = buildPack(run, 'en');
  const ids = view.release.checks.map((c) => `${c.id}:${c.ok ? 'y' : 'n'}`);
  assert.deepEqual(ids, [
    'record:n', 'current:n', 'uncontested:y', 'owner:y', 'document:y',
    'dated:n', 'coverage:n', 'scan:n', 'known:n',
  ]);
  assert.equal(view.release.passed, 3);
  assert.equal(view.release.total, 9);
});

// —— 扫描上限必须跟着包走 ——
// 真机项目页脚写的是 `8 of 25 requested scanned · REST caps at 8 per load`，
// 可导出件只写 `This page shows 8 of 8 items`：拿走这张纸的人会把一页当成整个项目。
// 存盘的 30 条跑批早于 scan 字段入库（aggregate.scan 为 null），所以这里按真机那一页
// 的形状（请求 25 / 单次上限 8 / 只读到 8 / 还有更多）注入 scan，不改 runs 下的历史文件。

function runWithScan(scan) {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  return { aggregate: { ...run.aggregate, scan } };
}

test('导出件带扫描上限：请求 25 条、每次读 8 条', () => {
  const { text } = buildPack(
    runWithScan({ source: 'rest', requested: 25, fetched: 8, cap: 8, capped: true, hasMore: true }),
    'en',
  );
  assert.match(text, /^Project asked for 25; this page reads 8 per load\.$/m);
});

test('中文导出件同一行也要有，不许掉回英文', () => {
  const { text } = buildPack(
    runWithScan({ source: 'rest', requested: 25, fetched: 8, cap: 8, capped: true, hasMore: true }),
    'zh',
  );
  assert.match(text, /^项目请求 25 条；这一页每次读 8 条。$/m);
});

test('没有触顶（capped:false）就不印上限行', () => {
  const { text } = buildPack(
    runWithScan({ source: 'rest', requested: 5, fetched: 5, cap: 8, capped: false }),
    'en',
  );
  assert.equal(/per load/.test(text), false);
});

test('本来就没有 scan 的跑批不许凭空编出 25', () => {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  assert.equal(run.aggregate.scan, null, '这份跑批本身没有 scan，前提变了要重看这条测试');
  const { text } = buildPack(run, 'en');
  assert.equal(/per load/.test(text), false);
  // 只钉上限这一句，不去扫全文里的 "25"：条目明细里本来就可能有 25 这种数字。
  assert.equal(/asked for \d+; this page reads/.test(text), false, '没读到 25 条就不许印上限句');
  assert.equal(/requested 25/.test(text), false);
});

test('requested / cap 缺一个就不印半句话', () => {
  for (const scan of [
    { requested: null, fetched: 8, cap: 8, capped: true },
    { requested: 25, fetched: 8, cap: null, capped: true },
  ]) {
    const { text } = buildPack(runWithScan(scan), 'en');
    assert.equal(/per load/.test(text), false, `残缺 scan 仍印了上限行：${JSON.stringify(scan)}`);
  }
});

test('CLI 与 copy.json 用同一份措辞（labelsFor 透传了 exScanCap）', () => {
  const copy = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'src', 'copy.json'), 'utf8'));
  for (const lang of ['en', 'zh']) {
    assert.equal(typeof copy[lang].pack.exScanCap, 'string', `${lang} 的 pack.exScanCap 丢了`);
  }
  const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'pack.js'), 'utf8');
  assert.ok(/exScanCap: labels\.exScanCap/.test(src), 'tools/pack.js 没把 exScanCap 传进文案');
});