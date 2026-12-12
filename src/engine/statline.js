'use strict';

/**
 * 项目页脚那一行的等级取词。
 *
 * 真机缺陷：同一行里印着
 *   `0 Decision debt · healthy · 4/8 countable · 4 unknown · 4 with a gap, certainty 32%`
 * 半页东西没判出来却自称 healthy —— 和「它从不猜」的定位自相矛盾。
 *
 * 所以等级词独立出来一个函数，并且按 **unknown > 0** 拦，而不是靠 certainty < 0.5：
 * 真机那一页 4/8 = 0.5，正好卡在 PARTIAL 守卫之外，靠 certainty 兜底是拦不住的。
 */

/**
 * @param {{grade?:string, disclosure?:{unknown?:number}}} d 项目级 payload
 * @param {{gradeNames?:object, scoredUnread?:string}} labels 文案
 * @returns {string} 印在这一行上的等级词
 */
function gradeWordFor(d, labels = {}) {
  const grade = d && d.grade;
  const unknown = Number(d && d.disclosure && d.disclosure.unknown);
  const counted = Number(d && d.disclosure && d.disclosure.counted);
  const names = labels.gradeNames || {};
  // partial 是引擎给出的"读不全"等级（见 engine/score.js 的 aggregate）：
  // 它不印等级词，改印"几分有分、几份没读"，用同一句模板，历史和 healthy 守卫共用。
  if (grade === 'partial' || (grade === 'healthy' && Number.isFinite(unknown) && unknown > 0)) {
    // 有条目读不出来时不许自称 healthy：说清「有分的是哪些、没读的是几条」。
    // 分数条数必须报真值：写死 0 会和同一行的 certainty 打脸（有 4 条计分才谈得上确定度）。
    const scored = Number.isFinite(counted) ? counted : 0;
    const tpl = labels.scoredUnread != null ? String(labels.scoredUnread) : '{s} scored · {u} unread';
    return tpl.replace('{s}', String(scored)).replace('{u}', String(unknown));
  }
  return names[grade] || grade || '';
}

module.exports = { gradeWordFor };