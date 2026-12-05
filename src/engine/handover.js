'use strict';

/**
 * 接手包的三栏：pick / ask / file / unsorted。
 *
 * 这里**不新增任何判据、权重或阈值**。每一栏都只是把引擎已经给出的 verdict
 * 换一个说话方式：
 *   CURRENT            → pick    （能接着干）
 *   NOT CURRENT / CONTESTED → ask（先去问这个人）
 *   NO RECORD          → file    （先补一张纸：缺的是记录，不是人）
 *   判不了 (NO SCORE)   → unsorted（不许猜落在哪栏）
 *
 * 所以判据变了，三栏自动跟着变；三栏永远不能比引擎知道得更多。
 * 反过来也成立：任何一条落在 pick，都必须能指回一条 CURRENT 的 verdict——
 * 这是 `handover.test.js` 里最重要的那条断言。
 */

const ROUTES = Object.freeze({
  PICK: 'pick',
  ASK: 'ask',
  FILE: 'file',
  UNSORTED: 'unsorted',
});

const ORDER = [ROUTES.PICK, ROUTES.ASK, ROUTES.FILE, ROUTES.UNSORTED];

/**
 * 一条工作项落在哪一栏。宁可 unsorted，也不许默认落在 pick。
 * @param {{grade?:string, debt?:number|null, authorityVerdict?:string|null}} item
 * @returns {'pick'|'ask'|'file'|'unsorted'}
 */
function routeOf(item) {
  if (!item || typeof item !== 'object') return ROUTES.UNSORTED;
  // 判不了就是判不了：分数为 null 的条目不许出现在"能接着干"里。
  if (item.grade === 'unknown' || item.debt === null || item.debt === undefined) return ROUTES.UNSORTED;
  const verdict = item.authorityVerdict;
  if (verdict === 'current') return ROUTES.PICK;
  if (verdict === 'stale' || verdict === 'contested') return ROUTES.ASK;
  if (verdict === 'missing') return ROUTES.FILE;
  // verdict 缺失或未知：边都没读到，不许替引擎下结论。
  return ROUTES.UNSORTED;
}

/**
 * 把一个项目的条目分进三栏，并给出每栏的条数与"要问谁"。
 * 名字只从 ask 栏出：file 栏要的是纸不是人，pick 栏不需要问。
 * @param {Array<object>} items
 */
function packOf(items) {
  const rows = Array.isArray(items) ? items.filter(Boolean) : [];
  const routes = { pick: [], ask: [], file: [], unsorted: [] };
  for (const row of rows) routes[routeOf(row)].push(row);

  const counts = { total: rows.length };
  for (const key of ORDER) counts[key] = routes[key].length;

  // 「要问谁」= ask 栏里那些人。同一个名字只列一次，顺序按条目顺序。
  const askWho = [];
  for (const row of routes.ask) {
    const who = row.authorityOwner || row.authorityTitle || null;
    if (who && !askWho.includes(who)) askWho.push(who);
  }

  return {
    routes,
    counts,
    askWho,
    // 三栏加起来必须等于总数：少一条就意味着有一条被悄悄吞了。
    complete: ORDER.reduce((sum, key) => sum + counts[key], 0) === counts.total,
  };
}

module.exports = { ROUTES, ORDER, routeOf, packOf };