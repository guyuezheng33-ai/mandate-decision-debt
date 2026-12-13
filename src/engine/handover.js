'use strict';

const { releaseCall, releaseLine } = require('./release-call');

/**
 * 接手包的三栏：pick / ask / file / unsorted。
 *
 * 这里**不新增任何判据、权重或阈值**。每一栏都只是把引擎已经给出的 verdict
 * 换一个说话方式：
 *   CURRENT            → pick    （能接着干）
 *   NOT CURRENT / CONTESTED → ask（先去问这个人）
 *   NO RECORD          → file    （待补记录：缺的是记录，不是人）
 *   判不了 (NO SCORE)   → unsorted（不许猜落在哪栏）
 *
 * 所以判据变了，三栏自动跟着变；三栏永远不能比引擎知道得更多。
 * 反过来也成立：任何一条落在 pick，都必须能指回一条 CURRENT 的 verdict——
 * 这是 `handover.test.js` 里最重要的那条断言。
 */

const { historyLines } = require('./handover-history');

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

/**
 * 把接手包摊成一张能发出去的纸（纯文本，Markdown）。
 *
 * 只搬 payload 里已有的字段，不补一条、不猜一条：
 * 页上没有的条目这次导出里也没有，出处用 "页上 n / 共 m" 说清楚。
 * 文案由调用方传入（L），这样中英文界面导出各自的语言，函数本身不带语言。
 *
 * @param {{projectKey?:string, items?:Array<object>, pack?:object}} view
 * @param {object} L 文案：title/scope/unit/none/owner/age/sign/signNone/copy/generated
 */
function packText(view, L = {}) {
  const v = view || {};
  const items = Array.isArray(v.items) ? v.items : [];
  const counts = (v.pack && v.pack.counts) || {};
  const shown = v.pack && v.pack.shown != null ? v.pack.shown : items.length;
  const total = counts.total != null ? counts.total : items.length;
  const say = (k, fallback, vars) => {
    let s = L[k] != null ? String(L[k]) : fallback;
    for (const [key, val] of Object.entries(vars || {})) s = s.replace(`{${key}}`, String(val));
    return s;
  };

  const out = [];
  out.push(`# ${say('title', 'Handover pack')} · ${v.projectKey || ''}`.trim());
  out.push('');
  // 第一行就是结论：这份包到底在说"可以发"还是"先别发"。
  // 它是项目汇总的纯函数，所以面板、导出纸、收据页说的是同一句话。
  if (v.countedCount != null) {
    out.push(releaseLine(releaseCall(v)));
    out.push('');
  }
  out.push(say('scope', 'Page shows {n} of {m}', { n: shown, m: total }));
  // 页上写着「只扫了 8 条 / 请求 25 条」，导出件里必须同样写着。
  // 不然拿走这张纸的人只看到 "8 of 8 items"，会把一页当成整个项目——
  // 而这恰好是本产品对外最硬的那句承诺（缺口留在屏幕上）。没有 scan 数据就不印，不许补 25。
  const scan = v.scan || null;
  if (scan && scan.capped && scan.requested != null && scan.cap != null) {
    out.push(say('exScanCap', 'Project asked for {r}; this page reads {c} per load.', { r: scan.requested, c: scan.cap }));
  }
  if (v.generatedAt) out.push(say('generated', 'Generated {d}', { d: v.generatedAt }));

  // 第二份纸才有的东西：跟上一份比，动了没有。
  // 放在最前面，因为接手的人第一个问题是"这周变了什么"，不是"一共有多少条"。
  if (v.history) {
    out.push('');
    out.push(`## ${say('historyTitle', 'Since the last handover')}`);
    for (const line of historyLines(v.history, L)) out.push(`- ${line}`);
  }

  // 三张纸的先后：放行单、问询名单、条目清单。
  // 第一页就要能回答"今天能不能放行、先去问谁"，28 条明细是附录，不是开场。

  // 放行单：九个勾逐条印，勾不上的带"几条没过"。勾的判据在 engine/release.js，
  // 这里只负责排版——导出的纸不许比页面多知道一条。
  const rel = v.release || null;
  const relLabels = L.relLabels || {};
  out.push('');
  out.push(`## ${say('signTitle', 'Release sheet')}${rel ? ` (${rel.passed}/${rel.total})` : ''}`);
  if (rel && Array.isArray(rel.checks) && rel.checks.length) {
    for (const c of rel.checks) {
      out.push(`- [${c.ok ? 'x' : ' '}] ${relLabels[c.id] || c.id}${c.ok ? '' : ` (${c.n})`}`);
    }
  } else {
    out.push(`- ${say('signNone', 'No nine-check data in this payload')}`);
  }
  out.push(`- ${say('sign', '_____  /  _____  /  _____')}`);
  if (relLabels.note) out.push(`- ${relLabels.note}`);

  // 问询名单：只收 ask 栏，名字与人一一对应，别人不进来。
  const named = items.filter((r) => (r.route || 'unsorted') === ROUTES.ASK && r.authorityOwner);
  out.push('');
  out.push(`## ${say('askList', 'Who to ask')}`);
  if (!named.length) {
    out.push(`- ${say('none', '—')}`);
  } else {
    const seen = [];
    for (const r of named) {
      if (seen.includes(r.authorityOwner)) continue;
      seen.push(r.authorityOwner);
      const age = r.authorityAgeDays != null ? say('age', '{n} days since last change', { n: r.authorityAgeDays }) : '';
      out.push(`- ${[r.authorityOwner, r.issueKey, age].filter(Boolean).join(' · ')}`);
    }
  }

  for (const key of ORDER) {
    const rows = items.filter((r) => (r.route || 'unsorted') === key);
    const n = counts[key] != null ? counts[key] : rows.length;
    out.push('');
    out.push(`## ${say(key, key)} (${n})`);
    if (!rows.length) {
      out.push(`- ${say('none', '—')}`);
      continue;
    }
    for (const r of rows) {
      const bits = [r.issueKey];
      if (r.authorityOwner) bits.push(r.authorityOwner);
      if (r.authorityAgeDays != null) bits.push(say('age', '{n} days since last change', { n: r.authorityAgeDays }));
      // 行首标签和分组标题重复时不再印第二遍，28 条明细才读得下去。
      if (r.label && r.label !== say(key, key)) bits.push(r.label);
      out.push(`- ${bits.join(' · ')}`);
    }
  }

  return out.join('\n');
}

module.exports = { ROUTES, ORDER, routeOf, packOf, packText };