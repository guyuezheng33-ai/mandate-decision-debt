'use strict';

/**
 * 发布判决：把收据/项目汇总折成一句 release lead 能贴进工单的话。
 *
 * 收据回答"这份文件是否自洽、里面写了什么"；判决回答"今晚这版能不能发"。
 * 判决**不写进收据、不进哈希**——它是收据的纯函数，所以任何一份旧收据
 * 都能被重新判一次，而收据本身不必重写。
 *
 * 这个文件不 import 任何东西：它同时被引擎（Node）、Forge 界面 bundle、
 * 收据页生成器使用。页面里另有一份逐行对应的实现（浏览器不能 require），
 * 两边的字符串由测试钉住。
 *
 * 规则（全部来自 result / compact view，可离线重算）：
 *   1. 一条都没判（debt 为 null 或 scored 为 0）→ NO CALL，没什么可判的；
 *   2. 判过的不足一半 → NO CALL，样本撑不起结论；
 *   3. 等级到 at_risk / critical → BLOCK；
 *   4. 其余 → SHIP，并把带债量一起说出来（有债不等于有罪）。
 */

function releaseCall(source) {
  const r = source && source.result ? source.result : source || {};
  const total = Number(r.itemCount ?? 0);
  const scored = Number(r.countedCount ?? 0);
  const debt = r.debt === undefined ? null : r.debt;
  const grade = r.grade || 'unknown';
  const base = { debt, grade, scored, total };

  if (debt === null || scored === 0) {
    return { ...base, call: 'NO CALL', reason: 'nothing was scored' };
  }
  if (total > 0 && scored / total < 0.5) {
    return { ...base, call: 'NO CALL', reason: `only ${scored} of ${total} items could be scored` };
  }
  if (grade === 'partial') {
    // 界面把"有判据没判"的分数标成 PARTIAL：它是下界，不是结论。
    return { ...base, call: 'NO CALL', reason: 'the grade is a lower bound — not every criterion could be judged' };
  }
  if (grade === 'at_risk' || grade === 'critical') {
    return { ...base, call: 'BLOCK', reason: `grade ${grade} is above the watch band` };
  }
  return { ...base, call: 'SHIP', reason: debt > 0 ? `debt ${debt} is inside the ${grade} band` : 'no debt recorded' };
}

/** 一行版：CLI、收据页、Python 三处逐字一致。 */
function releaseLine(v) {
  if (v.call === 'NO CALL') return `NO CALL  ${v.scored}/${v.total} scored — ${v.reason}`;
  return `${v.call}  debt ${v.debt} · ${v.grade} · ${v.scored}/${v.total} scored`;
}

module.exports = { releaseCall, releaseLine };