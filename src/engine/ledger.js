'use strict';

/**
 * 站点台账：把"一个项目一页"扩到"一个站点一张榜"的那层纯逻辑。
 *
 * 这里只做三件事，而且都不碰网络：
 *   1. 排序——有分的按债从高到低，判不了的排后面，请求失败的排最后（绝不混进平均值）；
 *   2. 边界——扫了几个、列了几个、每个项目看了几条，这些数字必须能一句话说完；
 *   3. 最差——榜上第一条是谁，给"先看哪个项目"提供落点。
 *
 * 为什么不在这里扫描：一个项目扫 8 条已经要几秒，六个项目串行会撞上函数超时。
 * 扫描由界面并行发起（每个项目一次 listContextDebt），本文件只吃已经回来的结果。
 */

const MAX_PROJECTS = 20;
const DEFAULT_PROJECTS = 6;

/** 列表长度上限：站点可能有两百个项目，台账只做"前 N 个"，剩下的明写没扫。 */
function capCount(n, max = MAX_PROJECTS) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return DEFAULT_PROJECTS;
  return Math.min(Math.floor(v), max);
}

/**
 * 有分的按债降序；债相同时按"待补记录条数"降序——在这个租户上大多数项目的债都是 0
 * （缺记录一律判 missing 而不是 hit），只按债排会让整张榜看起来全是 0，读不出"哪个项目
 * 压着最多没上纸的工作"。所以第二排序键是 file 栏条数，第三才是 key。
 * 判不了（debt=null）的排在所有有分的后面——它们不是"健康"，是不该参与比较；
 * 请求失败的排最后，因为它们连"判不了"都不是。
 * 同分时按 key 字典序，保证两次刷新顺序一致（排行榜抖动会被读成数据在变）。
 */
function filedOf(r) {
  const c = r && r.counts;
  const n = c && c.file;
  return Number.isFinite(Number(n)) ? Number(n) : 0;
}

function rankRows(rows = []) {
  const scored = [];
  const unread = [];
  const failed = [];
  for (const r of rows) {
    if (!r || r.ok !== true) failed.push(r || { ok: false });
    else if (r.debt == null) unread.push(r);
    else scored.push(r);
  }
  const byKey = (a, b) => String(a.projectKey || '').localeCompare(String(b.projectKey || ''));
  scored.sort((a, b) => Number(b.debt) - Number(a.debt) || filedOf(b) - filedOf(a) || byKey(a, b));
  unread.sort(byKey);
  failed.sort(byKey);
  return [...scored, ...unread, ...failed];
}

/**
 * 边界数字。listed 是站点上一共有多少项目（拿不到就 null），
 * scanned 是本轮真的扫出结果的个数；两者不同就必须明写，否则"6 个项目"会被读成全部。
 */
function ledgerBounds({ rows = [], listed = null, perProject = 8 } = {}) {
  const scanned = rows.filter((r) => r && r.ok === true).length;
  const failed = rows.filter((r) => !r || r.ok !== true).length;
  const cap = listed == null ? null : Number(listed);
  return {
    scanned,
    failed,
    listed: Number.isFinite(cap) ? cap : null,
    perProject: Number(perProject) || 8,
    // 站点还有没扫到的项目：榜单是下界，不是全站审计。
    truncated: Number.isFinite(cap) ? cap > scanned + failed : false,
    // 条目级的下界：每个项目只读前 perProject 条。
    itemBound: true,
  };
}

/** 榜上第一条有分的项目：给"先看哪个"一个落点；一条都没有时返回 null。 */
function worstOf(rows = []) {
  const ranked = rankRows(rows);
  const first = ranked.find((r) => r && r.ok === true && r.debt != null);
  if (!first) return null;
  return {
    projectKey: first.projectKey || null,
    debt: first.debt,
    grade: first.grade || null,
    counted: first.countedCount ?? null,
    total: first.itemCount ?? null,
  };
}

/**
 * 一条台账行的形状：界面只读这些字段，服务端多给的（items / drivers / 收据）不进榜。
 * 少了字段就是 null，不补 0——0 会被读成"没有债"。
 */
function rowOf(payload, project = {}) {
  const p = payload || {};
  const ok = p.ok === true;
  return {
    ok,
    projectKey: p.projectKey || project.key || null,
    name: project.name ? String(project.name).slice(0, 60) : null,
    debt: ok && Number.isFinite(p.debt) ? p.debt : null,
    grade: ok ? p.grade || null : null,
    countedCount: ok ? p.countedCount ?? null : null,
    itemCount: ok ? p.itemCount ?? null : null,
    unknownCount: ok ? p.unknownCount ?? null : null,
    // 三栏计数是这条项目"接手时先干什么"的浓缩，榜上带一列就够，不必展开明细。
    counts: ok && p.pack && p.pack.counts ? p.pack.counts : null,
    releaseCall: ok && p.release && p.release.call ? p.release.call : null,
    scan: ok && p.scan ? { fetched: p.scan.fetched ?? null, capped: Boolean(p.scan.capped) } : null,
    code: ok ? null : p.code || 'E_PARTIAL',
  };
}

module.exports = { rankRows, ledgerBounds, worstOf, rowOf, capCount, MAX_PROJECTS, DEFAULT_PROJECTS };