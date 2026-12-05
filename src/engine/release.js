'use strict';

/**
 * 放行单的九个勾。
 *
 * 九个勾各自只回答一件事，而且每一勾都必须能指回聚合数据里的一个真实字段——
 * 指不回去的勾不许进这张单子（宁少一个勾，不多一个假勾）。
 * 这张单子不新增判据、不改权重：它只是把引擎已经读到的边，按"上线前要人签"
 * 的顺序摆一遍。九个勾全过才允许在下面三行签名。
 *
 * 勾的含义（左＝id，右＝它读的字段）：
 *   record      每条都有记录                    authority.verdict ∈ {current,stale,contested}
 *   current     没有过期记录                    verdict !== 'stale'
 *   uncontested 没有互相矛盾的记录              verdict !== 'contested'
 *   owner       具名的人                        authority.ownerName || authority.owner
 *   document    指得到一份文档                  authority.url
 *   dated       说得出最后确认日                authority.lastConfirmAt
 *   coverage    计分条数覆盖全部扫描条目        countedCount === itemCount
 *   scan        扫描没被降级或截断              scan.capped / scan.hasMore / scan.degraded
 *   known       没有判不了的条目                unknownCount === 0
 */

const IDS = Object.freeze([
  'record',
  'current',
  'uncontested',
  'owner',
  'document',
  'dated',
  'coverage',
  'scan',
  'known',
]);

const READ = new Set(['current', 'stale', 'contested']);

function verdictOf(item) {
  return (item && item.authority && item.authority.verdict) || 'unknown';
}

function authorityOf(item) {
  return (item && item.authority) || {};
}

/**
 * @param {{items?:Array<object>, scan?:object|null, itemCount?:number, countedCount?:number, unknownCount?:number}} agg
 * @returns {{checks:Array<{id:string, ok:boolean, n:number}>, passed:number, total:number, canRelease:boolean}}
 */
function releaseOf(agg) {
  const a = agg || {};
  const items = Array.isArray(a.items) ? a.items : [];
  const known = items.filter((i) => READ.has(verdictOf(i)));
  const count = (pred) => items.filter((i) => !pred(i)).length;
  const amongKnown = (pred) => known.filter((i) => !pred(i)).length;
  const scan = a.scan || null;
  const itemCount = a.itemCount != null ? a.itemCount : items.length;
  const countedCount = a.countedCount != null ? a.countedCount : known.length;
  const unknownCount = a.unknownCount != null ? a.unknownCount : items.length - known.length;

  const checks = [
    { id: 'record', ok: known.length === items.length, n: items.length - known.length },
    { id: 'current', ok: count((i) => verdictOf(i) !== 'stale') === 0, n: count((i) => verdictOf(i) !== 'stale') },
    {
      id: 'uncontested',
      ok: count((i) => verdictOf(i) !== 'contested') === 0,
      n: count((i) => verdictOf(i) !== 'contested'),
    },
    {
      id: 'owner',
      ok: amongKnown((i) => authorityOf(i).ownerName || authorityOf(i).owner) === 0,
      n: amongKnown((i) => authorityOf(i).ownerName || authorityOf(i).owner),
    },
    {
      id: 'document',
      ok: amongKnown((i) => authorityOf(i).url) === 0,
      n: amongKnown((i) => authorityOf(i).url),
    },
    {
      id: 'dated',
      ok: amongKnown((i) => authorityOf(i).lastConfirmAt) === 0,
      n: amongKnown((i) => authorityOf(i).lastConfirmAt),
    },
    { id: 'coverage', ok: countedCount === itemCount, n: Math.max(0, itemCount - countedCount) },
    {
      id: 'scan',
      ok: Boolean(scan) && !scan.capped && !scan.hasMore && !scan.degraded,
      n: scan ? [scan.capped, scan.hasMore, scan.degraded].filter(Boolean).length : 1,
    },
    { id: 'known', ok: unknownCount === 0, n: unknownCount },
  ];

  const passed = checks.filter((c) => c.ok).length;
  return { checks, passed, total: checks.length, canRelease: passed === checks.length };
}

module.exports = { IDS, releaseOf };