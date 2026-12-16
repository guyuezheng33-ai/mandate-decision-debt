'use strict';

/**
 * 待补清单：四条规则，都是"看起来对、真用就坏"的那种错。
 *
 *   - 判不了的条目混进待办 → 有人去追一件不存在的事；
 *   - 名字读不出来就编一个 → 交接时把责任指错了人；
 *   - 顺序每次不同 → 团队以为是新任务，去重靠人眼；
 *   - CSV 里的逗号/换行没转义 → 导入 Jira 时整张表错列。
 */

const test = require('node:test');
const assert = require('node:assert');

const { fixRowsOf, fixCsv, csvCell, ACTIONS } = require('../src/engine/fixlist');

const row = (issueKey, verdict, extra = {}) => ({ issueKey, verdict, debt: 0, ...extra });

test('fixlist：缺记录、过期、矛盾三类进清单，能接着干的不进', () => {
  const { rows, skipped, total } = fixRowsOf([
    row('A-1', 'current'),
    row('A-2', 'missing'),
    row('A-3', 'stale', { daysOld: 1703, owner: 'Alana Grant' }),
    row('A-4', 'contested'),
  ]);
  assert.deepStrictEqual(rows.map((r) => r.issueKey), ['A-2', 'A-3', 'A-4']);
  assert.strictEqual(skipped, 1);
  assert.strictEqual(total, 4);
  assert.strictEqual(rows[1].action, ACTIONS.stale);
});

test('fixlist：判不了的条目绝不进待办（它欠的是可读的读取，不是记录）', () => {
  const { rows, skipped } = fixRowsOf([
    { issueKey: 'B-1', verdict: 'missing', debt: null },
    { issueKey: 'B-2', verdict: 'missing', grade: 'unknown' },
    { issueKey: 'B-3', verdict: null },
    { issueKey: 'B-4', verdict: 'missing' },
  ]);
  assert.deepStrictEqual(rows.map((r) => r.issueKey), ['B-4']);
  assert.strictEqual(skipped, 3);
});

test('fixlist：点不出人就照实写，不编负责人', () => {
  const { rows } = fixRowsOf([row('C-1', 'missing')]);
  assert.match(rows[0].description, /Who can sign: not named by this run/);
  assert.strictEqual(rows[0].owner, null);
});

test('fixlist：顺序按动作优先级再按 key 字典序，两次导出必须一致', () => {
  const input = [row('Z-9', 'contested'), row('M-10', 'missing'), row('M-2', 'missing'), row('A-1', 'stale')];
  const a = fixRowsOf(input).rows.map((r) => r.issueKey);
  const b = fixRowsOf(input.slice().reverse()).rows.map((r) => r.issueKey);
  assert.deepStrictEqual(a, ['M-10', 'M-2', 'A-1', 'Z-9']);
  assert.deepStrictEqual(a, b);
});

test('fixlist：CSV 转义逗号、引号与换行，列数恒定', () => {
  assert.strictEqual(csvCell('a,b'), '"a,b"');
  assert.strictEqual(csvCell('say "hi"'), '"say ""hi"""');
  assert.strictEqual(csvCell('line1\nline2'), '"line1\nline2"');
  const csv = fixCsv(fixRowsOf([row('D-1', 'missing', { summary: 'A, B "quoted"' })]).rows);
  const lines = csv.trim().split('\r\n');
  assert.strictEqual(lines.length, 2);
  assert.ok(lines[0].startsWith('Summary,Issue Type,Description,Labels'));
  assert.ok(lines[1].startsWith('[Mandate] D-1 — Record the authority'));
  // 标题里的逗号与引号必须被转义成 "" 并裹在描述格里，不能把列冲开。
  assert.ok(lines[1].includes('A, B ""quoted""'));
  assert.ok(lines[1].endsWith('"mandate-debt,mob-missing"'));
});

test('fixlist：真实跑批 30 条 → 29 张工单，且仓库里那份 CSV 与现算逐字节一致', () => {
  const doc = require('../runs/real-audit-mobl-30.json');
  const built = fixRowsOf(doc.rows, { at: '2026-11-28', base: 'https://one-atlas-ngpq.atlassian.net' });
  assert.strictEqual(built.total, 30);
  assert.strictEqual(built.rows.length, 29);
  assert.strictEqual(built.skipped, 1);
  const csv = fixCsv(built.rows);
  const shipped = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '..', 'preview', 'fixlist-mobl.csv'),
    'utf8',
  );
  // 站点上那份可下载的 CSV 就是这一份；改代码不改文件，这条会红。
  assert.strictEqual(csv.trim(), shipped.trim());
  // 而且站点的 site/ 副本也必须逐字节相同：只 regen preview/ 会让线上文件悄悄落后，
  // 而 README 与 07 都写着"面板能下载的就是仓库里的这份"。
  const onSite = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '..', 'site', 'fixlist-mobl.csv'),
    'utf8',
  );
  assert.strictEqual(csv.trim(), onSite.trim());
});

test('fixlist：给了站点根地址才写 /browse 链接，且不重复斜杠', () => {
  const withBase = fixRowsOf([row('E-1', 'missing')], { base: 'https://x.atlassian.net/' }).rows[0];
  assert.match(withBase.description, /Open: https:\/\/x\.atlassian\.net\/browse\/E-1/);
  const noBase = fixRowsOf([row('E-1', 'missing')]).rows[0];
  assert.ok(!/Open:/.test(noBase.description));
});