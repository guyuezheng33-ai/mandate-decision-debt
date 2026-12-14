'use strict';

/**
 * 待补清单（fix list）：把"这一条欠一份记录"变成一张能导入 Jira 的工单表。
 *
 * 为什么要有它：诊断到此为止的产品，用户看完数字还是不知道明天早上做什么。
 * 这里不新增任何判据——每一行都只是把引擎已经给出的 verdict 换成一个动作动词：
 *   missing   → 补记录（把纸上那条签了）
 *   stale     → 复核（记录在，但太久没人确认）
 *   contested → 解决分歧（两份记录互相矛盾）
 *   current / unknown / 判不了 → **不进清单**，因为清单里每一行都必须是"能动手的事"。
 *
 * 三条硬规则：
 *   1. 判不了的不许变成待办——否则用户会去追一件根本不存在的事；
 *   2. 名字读不出来就写"这次运行点不出人"，不许编一个负责人；
 *   3. 顺序必须稳定（动作 → issue key），否则两次导出对不上，团队会以为是新任务。
 *
 * CSV 目标格式是 Jira 自带导入器能直接吃的列（Summary / Issue Type /
 * Description / Labels），所以这张表可以直接变成看板上的 20 多张工单。
 */

const ACTIONS = Object.freeze({
  missing: 'Record the authority',
  stale: 'Re-confirm the record',
  contested: 'Resolve the disagreement',
});

const ACTION_ORDER = Object.freeze(['missing', 'stale', 'contested']);

/** 一行里读 verdict：面板 payload 用 authorityVerdict，run JSON 用 verdict。 */
function verdictOf(row) {
  if (!row || typeof row !== 'object') return null;
  const v = row.authorityVerdict != null ? row.authorityVerdict : row.verdict;
  return typeof v === 'string' ? v : null;
}

function keyOf(row) {
  return row && (row.issueKey || row.key) ? String(row.issueKey || row.key) : '';
}

function ownerOf(row) {
  const who = row && (row.authorityOwner || row.owner);
  return who ? String(who) : null;
}

function daysOf(row) {
  if (!row) return null;
  const n = row.authorityAgeDays != null ? row.authorityAgeDays : row.daysOld;
  return Number.isFinite(n) ? Number(n) : null;
}

function missingOf(row) {
  const list = row && (row.missing || row.missingCriteria);
  return Array.isArray(list) ? list.filter((x) => typeof x === 'string' && x) : [];
}

/** verdict → 动作；不给动作的理由也一并返回，这样 CLI 能说清"为什么不收"。 */
function actionOf(verdict) {
  if (verdict && Object.prototype.hasOwnProperty.call(ACTIONS, verdict)) {
    return { verdict, verb: ACTIONS[verdict], rank: ACTION_ORDER.indexOf(verdict) };
  }
  return null;
}

function whyLine(row, o, verb) {
  const days = daysOf(row);
  if (o.verdict === 'stale') {
    return days != null
      ? `the record exists, but nobody has confirmed it in ${days} days`
      : 'the record exists, but nobody has confirmed it recently';
  }
  if (o.verdict === 'contested') return 'two records disagree, so neither can be trusted yet';
  return 'the workflow status moved on, and no approval record can be read for this item';
}

/**
 * 把一页条目变成若干待办行。
 *
 * @param {Array<object>} items
 * @param {{base?:string, at?:string, projectKey?:string}} opts base = 站点根地址（用于拼 /browse/KEY）
 * @returns {{rows:Array<object>, skipped:number, total:number}}
 */
function fixRowsOf(items, opts = {}) {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  const base = opts.base ? String(opts.base).replace(/\/+$/, '') : '';
  const at = opts.at ? String(opts.at) : '';
  const out = [];

  for (const row of list) {
    const verdict = verdictOf(row);
    const act = actionOf(verdict);
    if (!act) continue;
    const key = keyOf(row);
    if (!key) continue;
    // 判不了的条目（grade unknown / 分数明确为 null）不进清单：它欠的不是记录，是一次可读的读取。
    // 注意只挡"明确为 null"：字段缺失不等于判不了，否则老 payload 会整片掉出清单。
    if (row.grade === 'unknown') continue;
    if (row.debt === null) continue;

    const title = row.summary || row.title || '';
    const owner = ownerOf(row);
    const missing = missingOf(row);
    const lines = [];
    lines.push(`${act.verb} for ${key}${title ? `: ${title}` : ''}`);
    lines.push(`Why this task exists: ${whyLine(row, act, act.verb)}`);
    if (missing.length) lines.push(`Criteria the scan could not read: ${missing.join(', ')}`);
    // 名字读不出来就照实写；"未指定负责人"和"随便指一个人"在交接里是两个后果。
    lines.push(`Who can sign: ${owner || 'not named by this run'}`);
    if (base) lines.push(`Open: ${base}/browse/${key}`);
    lines.push(
      `Found by a read-only scan${at ? ` on ${at}` : ''}${
        opts.projectKey ? ` of ${opts.projectKey}` : ''
      }. Attach the record, then scan again; if the item is clean it leaves this list.`,
    );

    out.push({
      issueKey: key,
      verdict: act.verdict,
      action: act.verb,
      rank: act.rank,
      summary: `[Mandate] ${key} — ${act.verb}`,
      description: lines.join('\n'),
      labels: `mandate-debt,mob-${act.verdict}`,
      owner,
      days: daysOf(row),
      missing,
    });
  }

  // 稳定顺序：动作优先级 → issue key 字典序。字典序而不是数值序，因为 KAN-9 与 KAN-10
  // 谁先谁后不该取决于项目编号长什么样。
  out.sort((a, b) => (a.rank - b.rank) || (a.issueKey < b.issueKey ? -1 : a.issueKey > b.issueKey ? 1 : 0));

  return { rows: out, skipped: list.length - out.length, total: list.length };
}

function csvCell(value) {
  const s = value == null ? '' : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * 待办行 → CSV 文本（CRLF，Jira 导入器与 Excel 都认）。
 * 列名用 Jira 默认字段名，导入时不用手工映射。
 */
function fixCsv(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const head = ['Summary', 'Issue Type', 'Description', 'Labels'];
  const lines = [head.join(',')];
  for (const r of list) {
    lines.push(
      [r.summary, 'Task', r.description, r.labels].map(csvCell).join(','),
    );
  }
  return `${lines.join('\r\n')}\r\n`;
}

module.exports = { ACTIONS, ACTION_ORDER, actionOf, fixRowsOf, fixCsv, csvCell };