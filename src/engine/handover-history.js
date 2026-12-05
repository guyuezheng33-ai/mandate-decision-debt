'use strict';

/**
 * 两次交接之间的差量：这一周谁从"能接着干"掉进了"先问人"，谁补上了那张纸。
 *
 * 为什么这个文件存在：
 *   一次性的审计报告只能证明"当时有问题"。接手是个每周重复的动作，
 *   第二次打开时真正想知道的是"跟上次比，动了没有"。差量只比两次快照的
 *   route，不新增任何判据——某个条目为什么换栏，答案仍然只在引擎里。
 *
 * 两条硬规则：
 *   1. 没有上一次快照时，不编造差量，只说这是第一份。
 *   2. 条目消失（页上看不到了）与"问题解决了"必须分开说：
 *      没出现在这次页面上，不等于它被修好了。
 */

const ORDER = ['pick', 'ask', 'file', 'unsorted'];

const ROUTE_NAME = {
  pick: 'pick up',
  ask: 'ask first',
  file: 'get it on record',
  unsorted: 'cannot sort',
};

/** 从一份 pack view 里抽出可以存档的最小状态：只存 key → route。 */
function snapshot(view) {
  const v = view || {};
  const items = Array.isArray(v.items) ? v.items : [];
  const routes = {};
  for (const row of items) {
    if (!row || !row.issueKey) continue;
    routes[row.issueKey] = row.route || 'unsorted';
  }
  const counts = (v.pack && v.pack.counts) || {};
  const out = { projectKey: v.projectKey ?? null, at: v.generatedAt ?? null, routes, counts: {} };
  for (const key of ORDER) out.counts[key] = Number(counts[key] || 0);
  out.counts.total = Number(counts.total ?? items.length);
  return out;
}

/**
 * 比较两次快照。
 * @returns {{first:boolean, moved:Array, added:Array, gone:Array, prevAt:string|null,
 *            byRoute:Object<string,{in:number,out:number}>}}
 */
function diff(prev, next) {
  const empty = { in: 0, out: 0 };
  const byRoute = {};
  for (const key of ORDER) byRoute[key] = { ...empty };
  if (!prev || !prev.routes || typeof prev.routes !== 'object') {
    return { first: true, moved: [], added: [], gone: [], prevAt: null, byRoute };
  }

  const nextRoutes = (next && next.routes) || {};
  const moved = [];
  const added = [];
  const gone = [];

  for (const [key, to] of Object.entries(nextRoutes)) {
    const from = prev.routes[key];
    if (from == null) {
      added.push({ key, route: to });
      continue;
    }
    if (from !== to) {
      moved.push({ key, from, to });
      if (byRoute[to]) byRoute[to].in += 1;
      if (byRoute[from]) byRoute[from].out += 1;
    }
  }
  for (const key of Object.keys(prev.routes)) {
    if (!(key in nextRoutes)) gone.push({ key, route: prev.routes[key] });
  }

  return { first: false, moved, added, gone, prevAt: prev.at || null, byRoute };
}

/** 差量写成给人看的几行；条目多了只报数，不铺满整页。 */
function historyLines(d, L = {}, { maxKeys = 5 } = {}) {
  const say = (k, fallback, vars) => {
    let s = L[k] != null ? String(L[k]) : fallback;
    for (const [key, val] of Object.entries(vars || {})) s = s.replace(`{${key}}`, String(val));
    return s;
  };
  if (!d || d.first) return [say('historyFirst', 'First handover pack on this page — nothing to compare against yet.')];

  const out = [];
  if (d.moved.length) {
    const shown = d.moved.slice(0, maxKeys);
    out.push(say('historyMoved', '{n} item(s) changed route', { n: d.moved.length }));
    for (const m of shown) {
      out.push(`  - ${m.key}: ${ROUTE_NAME[m.from] || m.from} → ${ROUTE_NAME[m.to] || m.to}`);
    }
    if (d.moved.length > shown.length) {
      out.push(say('historyMore', '… and {n} more', { n: d.moved.length - shown.length }));
    }
  } else {
    out.push(say('historySame', 'No item changed route since the last pack.'));
  }

  if (d.added.length) {
    const keys = d.added.slice(0, maxKeys).map((a) => a.key);
    const more = d.added.length > keys.length ? say('historyMore', '… and {n} more', { n: d.added.length - keys.length }) : '';
    out.push(say('historyAdded', '{n} new since the last pack: {keys}{more}', { n: d.added.length, keys: keys.join(', '), more }));
  }
  if (d.gone.length) {
    // 必须说清楚：消失了不代表修好了。
    const keys = d.gone.slice(0, maxKeys).map((g) => g.key);
    const more = d.gone.length > keys.length ? say('historyMore', '… and {n} more', { n: d.gone.length - keys.length }) : '';
    out.push(
      say(
        'historyGone',
        '{n} no longer on this page: {keys}{more} — that is not the same as fixed',
        { n: d.gone.length, keys: keys.join(', '), more },
      ),
    );
  }
  if (d.prevAt) out.push(say('historySince', 'Compared with the pack generated {d}', { d: d.prevAt }));
  return out;
}

module.exports = { snapshot, diff, historyLines, ROUTE_NAME, ORDER };