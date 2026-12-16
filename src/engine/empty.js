'use strict';

/**
 * 空/异常态的形状。
 *
 * 为什么要有这个文件：评委最可能的第一次体验不是我们那个 30 条的 MOBL，
 * 而是他自己刚开的免费站点——项目里可能一条工作项都没有，或者他手里的账号
 * 什么项目都读不到。那时候页面如果只印一句"没有取到可计入的条目"，他看到的
 * 是一张坏掉的表，而不是一个知道自己在干什么的工具。
 *
 * 这里只做判断，不出文案、不碰 DOM：
 *   - no-items       项目扫通了，但一条工作项都没有（新站点、空项目）
 *   - nothing-scored 有条目，但一条都判不了（权限/目标/复核全不可见）
 *   - failed         这一页本身没读成（403、超时、项目不存在）
 *   - graded         正常，不需要空态
 *   - ledger-gap     站点榜的缺口：一条都没扫成 / 只有本页 / 部分失败
 */

const ZERO_KINDS = new Set(['no-items', 'nothing-scored', 'failed']);

function emptyStateOf(payload) {
  const p = payload || {};
  const items = Array.isArray(p.items) ? p.items : [];
  if (!items.length) {
    if (p.ok === false) return { kind: 'failed', code: p.code || p.error || 'E_PARTIAL' };
    return { kind: 'no-items', projectKey: p.projectKey || null };
  }
  const counted = Number(p.countedCount ?? 0);
  if (!Number.isFinite(counted) || counted === 0) {
    return { kind: 'nothing-scored', projectKey: p.projectKey || null, items: items.length };
  }
  return { kind: 'graded', projectKey: p.projectKey || null, items: items.length, counted };
}

/**
 * 站点榜的缺口。三种情况要分开说，因为它们给评委的下一步完全不同：
 *   none      榜上有别的可读项目，正常画表
 *   only-self 站上只有这一个项目（或其它项目都被排除掉了）
 *   all-failed 列得出项目但一个都读不了 / 连项目清单都列不出
 *   partial   有读成的，也有读失败的
 */
function ledgerGapOf(rows = []) {
  const list = Array.isArray(rows) ? rows : [];
  const ok = list.filter((r) => r && r.ok === true);
  const failed = list.filter((r) => !r || r.ok !== true);
  const others = ok.filter((r) => !r.here);
  if (!ok.length && !failed.length) return { kind: 'only-self', ok: 0, failed: 0, others: 0 };
  if (!ok.length) return { kind: 'all-failed', ok: 0, failed: failed.length, others: 0 };
  if (!others.length) return { kind: failed.length ? 'partial' : 'only-self', ok: ok.length, failed: failed.length, others: 0 };
  return failed.length ? { kind: 'partial', ok: ok.length, failed: failed.length, others: others.length } : { kind: 'none', ok: ok.length, failed: 0, others: others.length };
}

module.exports = { emptyStateOf, ledgerGapOf, ZERO_KINDS };