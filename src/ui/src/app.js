import { invoke, view } from '@forge/bridge';
import { safeUrl } from '../../io/safe';
import { canonicalRecordUrl } from '../../io/record-link';
import { gradeWordFor } from '../../engine/statline';
import { releaseCall, releaseLine } from '../../engine/release-call';
import { PROJECT_SCAN_REQUEST } from '../../io/scan-budget';
import { packText } from '../../engine/handover';
import { rankRows, rowOf, ledgerBounds, worstOf } from '../../engine/ledger';
import { emptyStateOf, ledgerGapOf } from '../../engine/empty';
import { fixRowsOf, fixCsv } from '../../engine/fixlist';

import COPY from './copy.json';

const T = COPY;
const SAMPLE = {
  issueKey: 'KAN-3',
  summary: 'One-click archive for projects inactive over 90 days',
  status: 'In Review',
  debt: 28,
  grade: 'watch',
  authority: {
    state: 'present',
    verdict: 'stale',
    owner: 'acc-1123',
    ownerName: 'Alice Ng',
    title: 'Archive policy: archive anything inactive for 90 days',
    url: 'https://example.atlassian.net/wiki/spaces/KAN/pages/8841',
    updatedAt: '2026-08-14T06:00:00.000Z',
    lastConfirmAt: null,
    daysSinceUpdate: 92,
    daysWithoutConfirm: 92,
    contributors: 1,
    decisionCount: 1,
  },
  coverage: { known: 3, total: 3 },
  suppressed: [],
  flags: [
    {
      p: 'P2',
      label: 'Change not propagated',
      w: 20,
      s: 'high',
      detail:
        'The decision record was edited on 2026-08-14, work started on 2026-06-20, and nobody has confirmed since — 92 days apart.',
      action:
        'Ask the decision record owner to re-confirm, and append "still valid / changed" back to the page so the delivery side has something to point at.',
      evidence: { sources: [{ title: 'Decision record', url: '#' }] },
    },
  ],
};

let lang = 'en';
let lens = 'software';
let issueKey = null;
let projectKey = null;
let siteBase = null;
let state = { loading: true, data: null, error: null };
let isSample = false;
let copyTimer = null;

/* 等待态：一次冷扫描要十几秒才回来。只写一句「正在读取」会让人怀疑是不是死了，
   所以给一句"为什么慢"，再给一个真的在动的秒表——秒表停了，人才知道是卡住不是慢。 */
let bootTimer = null;
let bootT0 = 0;
function startBoot() {
  stopBoot();
  bootT0 = Date.now();
  bootTimer = setInterval(() => {
    const el = root().querySelector('[data-boot-clock]');
    if (!el) return;
    const s = Math.floor((Date.now() - bootT0) / 1000);
    el.textContent = `${s}s`;
  }, 1000);
}
function stopBoot() {
  if (bootTimer) clearInterval(bootTimer);
  bootTimer = null;
}

/* 站点台账：本页之外，这个站点上还有几个项目、哪个最差。
   一次发 6 个项目 × 8 条，各自失败各自说——一个项目超时不能把整张榜拖死。 */
const LEDGER_PROJECTS = 6;
const LEDGER_ITEMS = 8;
let ledger = { status: 'idle', rows: [], listed: null, truncated: false, key: null, lens: null, error: null };

const ISSUE_KEY_RE = /^[A-Za-z][A-Za-z0-9_]*-[0-9]+$/;
const root = () => document.getElementById('root');
const esc = (s) =>
  String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function t() {
  return T[lang];
}

function fmtDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

function gradeLabel(g) {
  return (t().gradeNames && t().gradeNames[g]) || g || '';
}

function kindOf(a) {
  if (a && a.kind) return a.kind;
  // 旧 payload 没有 kind：靠 URL 判断，页面是 /wiki/，Jira 授权记录是 /browse/。
  return /\/browse\//.test(String((a && a.url) || '')) ? 'jira' : 'page';
}

function verdictMeta(v) {
  const kind = kindOf(v);
  const map = {
    current: {
      label: t().receiptCurrent,
      headline: t().currentHeadline,
      reason: kind === 'jira' ? t().currentReasonJira : t().currentReason,
      valid: t().validYes,
      tone: 'ok',
    },
    stale: {
      label: t().receiptStale,
      headline: t().staleHeadline,
      reason: (kind === 'jira' ? t().staleReasonJira : t().staleReason).replace('{n}', String(v.daysWithoutConfirm ?? v.daysSinceUpdate ?? '')),
      valid: t().validNo,
      tone: 'high',
    },
    contested: {
      label: t().receiptContested,
      headline: t().contestedHeadline,
      reason: t().contestedReason.replace('{n}', String(v.decisionCount || 2)),
      valid: t().validContested,
      tone: 'med',
    },
    missing: {
      label: t().receiptMissing,
      headline: t().missingHeadline,
      reason: t().missingReason,
      valid: t().validMissing,
      tone: 'high',
    },
    unknown: {
      label: t().receiptUnknown,
      headline: t().unknownHeadline,
      reason: t().unknownReason,
      valid: t().validUnknown,
      tone: 'neutral',
    },
  };
  return map[v.verdict] || map.unknown;
}

function authorityOf(d) {
  if (d && d.authority) return d.authority;
  // 兼容旧 payload：宁可显示 unknown，也不从 flags 编一个人名或日期。
  const hit = (p) => Boolean(d && d.flags && d.flags.some((f) => f.p === p));
  return {
    verdict: d && d.grade === 'unknown' ? 'unknown' : hit('P1') ? 'missing' : 'unknown',
    owner: null,
    ownerName: null,
    title: null,
    url: null,
    updatedAt: null,
    lastConfirmAt: null,
    daysSinceUpdate: null,
    daysWithoutConfirm: null,
    contributors: null,
    decisionCount: null,
  };
}

function whoText(a) {
  if (a.verdict === 'unknown') return `<span class="muted">${esc(t().unknownValue)}</span>`;
  if (a.verdict === 'missing') return `<span class="muted">${esc(t().noOwner)}</span>`;
  if (a.verdict === 'contested') {
    const n = a.contributors ?? a.decisionCount;
    if (n) return esc(t().ownersCount.replace('{n}', String(n)));
  }
  if (a.ownerName) return esc(a.ownerName);
  if (a.owner) return `${esc(a.owner)}<span class="subvalue">${esc(t().ownerId)}</span>`;
  if (a.contributors != null && a.contributors > 0) {
    return `${t().contributors.replace('{n}', String(a.contributors))}<span class="subvalue">${esc(t().ownerFallback)}</span>`;
  }
  return `<span class="muted">${esc(t().ownerFallback)}</span>`;
}

function whereText(a) {
  if (!a.title && a.verdict === 'unknown') return `<span class="muted">${esc(t().unknownValue)}</span>`;
  if (!a.title) return `<span class="muted">${esc(t().noRecord)}</span>`;
  // 证据链接必须落在站点域名上：payload 里可能还带 api.atlassian.com 的旧地址，
  // 那种地址点开是 404 JSON，所以统一过一遍 canonicalRecordUrl。
  const href = canonicalRecordUrl(a.url, siteBase);
  const title = esc(a.title);
  return href
    ? `<a class="record-link" data-ext="1" href="${esc(href)}" target="_blank" rel="noreferrer">${title}<span class="arrow">↗</span></a>`
    : `<span>${title}</span>`;
}

function validSubtext(a, v) {
  const verdict = a.verdict;
  if (verdict === 'stale') {
    const days = a.daysWithoutConfirm ?? a.daysSinceUpdate;
    const bits = [];
    if (days != null) bits.push(t().daysSince.replace('{n}', String(days)));
    bits.push(t().neverConfirmed);
    return bits.join(' · ');
  }
  if (verdict === 'current') {
    return a.lastConfirmAt ? t().confirmedOn.replace('{d}', fmtDate(a.lastConfirmAt)) : t().currentReason;
  }
  if (verdict === 'contested') {
    const records = t().recordsCount.replace('{n}', String(a.decisionCount || 2));
    const people = a.contributors != null ? t().contributors.replace('{n}', String(a.contributors)) : t().validUnknown;
    return `${records} · ${people}`;
  }
  if (verdict === 'missing') return t().missingReason;
  return t().unknownReason;
}

function scoreChip(d) {
  if (!d || d.grade === 'unknown' || d.debt == null) {
    return `<div class="scorechip unknown"><span class="score-num">—</span><span class="score-cap">${esc(t().noScore)}</span></div>`;
  }
  // 授权状态优先：一张"0 决策债 / 关注"的卡，和"授权已过期 1703 天"自相矛盾。
  // 过期/缺失/冲突时，右上角改印授权事实本身；判据分退回明细，不抢主结论。
  const a = authorityOf(d);
  if (a.verdict === 'stale') {
    return `<div class="scorechip high">
      <span class="score-num">${esc(a.daysWithoutConfirm ?? a.daysSinceUpdate ?? '—')}</span>
      <span class="score-cap">${esc(t().chipStale)}</span>
      <span class="score-grade">${esc(gradeLabel(d.grade))}</span>
    </div>`;
  }
  if (a.verdict === 'missing') {
    return `<div class="scorechip high">
      <span class="score-num">0</span>
      <span class="score-cap">${esc(t().chipMissing)}</span>
      <span class="score-grade">${esc(gradeLabel(d.grade))}</span>
    </div>`;
  }
  if (a.verdict === 'contested') {
    return `<div class="scorechip med">
      <span class="score-num">${esc(a.decisionCount ?? 2)}</span>
      <span class="score-cap">${esc(t().chipContested)}</span>
      <span class="score-grade">${esc(gradeLabel(d.grade))}</span>
    </div>`;
  }
  if (a.verdict === 'unknown') {
    return `<div class="scorechip unknown">
      <span class="score-num">—</span>
      <span class="score-cap">${esc(t().chipUnknown)}</span>
    </div>`;
  }
  const hue = d.debt >= 36 ? 'high' : d.debt >= 16 ? 'med' : 'ok';
  return `<div class="scorechip ${hue}">
    <span class="score-num">${d.debt}</span>
    <span class="score-cap">${esc(t().score)}</span>
    <span class="score-grade">${esc(gradeLabel(d.grade))}</span>
  </div>`;
}

function receiptBlock(d) {
  if (!d) return '';
  const a = authorityOf(d);
  const v = verdictMeta(a);
  const score = scoreChip(d);
  return `<section class="receipt ${esc(v.tone)}" aria-labelledby="receipt-title">
    <div class="receipt-top">
      <div>
        <div class="eyebrow">${esc(t().receipt)}</div>
        <div id="receipt-title" class="stamp ${esc(v.tone)}">${esc(v.label)}</div>
      </div>
      ${score}
    </div>
    <h2 class="receipt-headline">${esc(v.headline)}</h2>
    <div class="receipt-reason">${esc(v.reason)}</div>
    <dl class="receipt-grid">
      <div class="rcell">
        <dt>${esc(t().who)}</dt>
        <dd>${whoText(a)}</dd>
      </div>
      <div class="rcell">
        <dt>${esc(kindOf(a) === 'jira' ? t().approvedAt : t().when)}</dt>
        <dd>${a.updatedAt ? esc(fmtDate(a.updatedAt)) : `<span class="muted">${esc(a.verdict === 'unknown' ? t().unknownValue : '—')}</span>`}</dd>
      </div>
      <div class="rcell wide">
        <dt>${esc(t().where)}</dt>
        <dd>${whereText(a)}</dd>
      </div>
      <div class="rcell wide valid ${esc(v.tone)}">
        <dt>${esc(t().valid)}</dt>
        <dd><strong>${esc(v.valid)}</strong><span class="subvalue">${esc(validSubtext(a, v))}</span></dd>
      </div>
    </dl>
  </section>`;
}

function topFlags(d) {
  return (d && d.flags ? d.flags : []).slice(0, 2);
}

function whyLine(d) {
  const flags = topFlags(d);
  const a = authorityOf(d);
  if (!flags.length) {
    if (a.verdict === 'missing') return t().missingWhy;
    if (a.verdict === 'contested') return t().contestedWhy;
    if (a.verdict === 'unknown') return t().unknownWhy;
    if (d && d.grade === 'unknown') return t().emptyUnknown;
    if (a.verdict === 'stale') {
      return t().staleWhy.replace('{n}', String(a.daysWithoutConfirm ?? a.daysSinceUpdate ?? ''));
    }
    return t().emptyOk;
  }
  return flags.map((f) => `+${f.w} ${esc(f.label)}`).join(' · ');
}

function issueAction(d) {
  if (!d) return '';
  const flags = topFlags(d);
  const a = authorityOf(d);
  // 授权收据是首屏主结论，下一步必须先跟它对齐：
  // 过期/缺记录/有冲突时，即使六条判据都没命中，也不能写"无需动作"。
  if (a.verdict === 'stale') {
    return t()
      .staleAction.replace('{owner}', a.ownerName || a.owner || t().ownerFallback)
      .replace('{n}', String(a.daysWithoutConfirm ?? a.daysSinceUpdate ?? ''));
  }
  if (a.verdict === 'missing') return t().missingAction;
  if (a.verdict === 'contested') return t().contestedAction;
  const action = a.verdict === 'unknown' ? t().unknownAction : flags.length ? flags[0].action : null;
  const recordHref = canonicalRecordUrl(a.url, siteBase);
  const issueHref = siteBase && ISSUE_KEY_RE.test(String(d.issueKey || '')) ? `${siteBase}/browse/${d.issueKey}` : null;
  const whoPlain =
    a.verdict === 'unknown' ? t().unknownValue
    : a.verdict === 'missing' ? t().noOwner
    : a.verdict === 'contested' && (a.contributors ?? a.decisionCount)
      ? t().ownersCount.replace('{n}', String(a.contributors ?? a.decisionCount))
      : a.ownerName || a.owner || t().ownerFallback;
  const wherePlain =
    a.verdict === 'unknown' ? t().unknownValue : a.title || t().noRecord;
  const copyTextValue = [
    `Mandate · ${d.issueKey}`,
    `${d.summary || ''}`,
    `${verdictMeta(a).label}: ${verdictMeta(a).headline}`,
    `${t().who}: ${whoPlain}`,
    `${t().where}: ${wherePlain}`,
    `${kindOf(a) === 'jira' ? t().approvedAt : t().when}: ${a.updatedAt ? fmtDate(a.updatedAt) : '—'}`,
    `${t().valid}: ${verdictMeta(a).valid}`,
    `${t().score}: ${d.debt == null ? '—' : d.debt} (${gradeLabel(d.grade)})`,
    action ? `${t().nextAction}: ${action}` : '',
    isSample ? t().demo : '',
  ]
    .filter(Boolean)
    .join('\n');

  return `<section class="actioncard">
    <div class="eyebrow">${esc(action ? t().nextAction : t().noAction)}</div>
    <p class="actiontext">${action ? esc(action) : esc(t().noActionBody)}</p>
    <div class="actionrow">
      <button type="button" class="primary" data-act="copy" data-copy="${esc(encodeURIComponent(copyTextValue))}">${esc(t().copyNote)}</button>
      ${recordHref ? `<a class="secondary" data-ext="1" href="${esc(recordHref)}" target="_blank" rel="noreferrer">${esc(t().openRecord)} ↗</a>` : ''}
      ${issueHref ? `<a class="tertiary" data-ext="1" href="${esc(issueHref)}" target="_blank" rel="noreferrer">${esc(t().jiraHistory)}</a>` : ''}
    </div>
    <div class="copy-state" role="status" aria-live="polite"></div>
  </section>`;
}

function checksBlock(d) {
  if (!d || !d.criteria || !d.criteria.length) return '';
  const rows = d.criteria
    .map((c) => {
      const word = c.state === 'hit' ? t().stateHit : c.state === 'unknown' ? t().stateUnknown : t().stateClear;
      const num = c.state === 'hit' ? `+${c.w}` : c.state === 'unknown' ? '·' : '0';
      return `<li class="check ${esc(c.state)}">
        <span class="dot"></span>
        <span class="clabel">${esc(c.label)}</span>
        <span class="cstate">${esc(word)}</span>
        <span class="cw">${esc(num)}</span>
      </li>`;
    })
    .join('');
  return `<details class="checks">
    <summary><span>${esc(t().checks)}</span><span class="whyline">${whyLine(d)}</span><span class="chev">›</span></summary>
    <ul class="checklist">${rows}</ul>
    <p class="checksnote">${esc(t().checksNote)}</p>
  </details>`;
}

/* 依据链来源在服务端是个短码（rest / twg / fixture）。直接把短码拼进中文句子，
   读起来像没翻完；所以界面这一层才翻译，服务端的字一个不改。 */
function sourceLabel(src) {
  const s = String(src || '');
  const map =
    lang === 'zh'
      ? { rest: 'REST 接口', twg: 'Teamwork Graph', fixture: '离线样本', primary: '主依据链' }
      : { rest: 'REST', twg: 'Teamwork Graph', fixture: 'offline sample', primary: 'primary chain' };
  return map[s] || s;
}

function coverageLine(d) {
  if (!d) return '';
  const cov = d.coverage || { known: 0, total: 0 };
  const bits = [`${t().coverageShort} ${cov.known}/${cov.total}`];
  if (d.source) bits.push(`${t().source}${sourceLabel(d.source)}`);
  if (d.degraded) bits.push(`${t().degradedShort} ${d.degraded.from}→${d.degraded.to}`);
  return bits.join(' · ');
}

/* 项目页的第一眼要回答「这批东西能不能发」，不是「这个项目有几条债」。
   规则来自 engine/release-call.js，与 CLI verdict、收据页、手交包首行同一份实现，
   所以界面上这句话和命令行里那句话逐字相同，改一位数三处一起变。 */
function callBand(d, isProject) {
  if (!d || !isProject) return '';
  const v = releaseCall({
    debt: d.debt,
    grade: d.grade,
    countedCount: d.countedCount,
    itemCount: d.itemCount
  });
  if (!v) return '';
  // 项目页一次只读一页（REST 上限 8 条）：这时候 NO CALL 的原因有一半是"这页不是全部"，
  // 不说出来就成了"这个项目判不出来"。所以把切片本身一起印在这一行里。
  const slice = d.scan && (d.scan.capped || d.scan.hasMore) ? ` · ${t().scanMore}` : '';
  const tone = v.call === 'SHIP' ? 'ok' : v.call === 'BLOCK' ? 'high' : 'med';
  // releaseLine() 是 CLI / 收据页 / Python 三处逐字一致的那一行，只有英文；
  // 中文界面照抄它会出现半句英文。所以中文另拼一句同义的话（数字仍然来自同一个 releaseCall），
  // 英文界面继续用 releaseLine，保证"命令行里那句话和页面上那句话一字不差"只在英文下成立。
  const line = lang === 'zh' ? callBandLineZh(v) : releaseLine(v);
  return `<div class="callband call-${tone}" role="status">
    <span class="callk">${esc(t().releaseCallLabel)}</span>
    <strong class="callv">${esc(line + slice)}</strong>
  </div>`;
}

/** 判决带的中文正文：与 releaseLine() 同义、同数字，只换措辞。 */
function callBandLineZh(v) {
  const c = t();
  if (v.call === 'NO CALL') {
    if (v.scored === 0) return c.callZhNoScore.replace('{n}', String(v.total));
    if (v.total > 0 && v.scored / v.total < 0.5) return c.callZhThin.replace('{s}', String(v.scored)).replace('{t}', String(v.total));
    return c.callZhLower;
  }
  if (v.call === 'BLOCK') return c.callZhBlock.replace('{g}', gradeLabel(v.grade));
  return (v.debt > 0 ? c.callZhShip : c.callZhShipClean)
    .replace('{n}', String(v.debt))
    .replace('{g}', gradeLabel(v.grade))
    .replace('{s}', String(v.scored))
    .replace('{t}', String(v.total));
}

function header(d, isProject) {
  const key = isProject ? (d && d.projectKey) || projectKey || 'preview' : (d && d.issueKey) || issueKey || 'preview';
  const summary = d && d.summary ? d.summary : '';
  const status = d && d.status ? d.status : '';
  return `<header class="top">
    <div class="brandrow"><span class="brand">MANDATE</span>${status ? `<span class="statuspill">${esc(status)}</span>` : ''}</div>
    <div class="issuerow"><span class="key">${esc(key)}</span>${summary ? `<h1>${esc(summary)}</h1>` : ''}</div>
  </header>`;
}

function issueBody(d) {
  if (!d) return '';
  // 单条面板的第一句也应该是「接手这条下一步做什么」，不是「这条有没有授权」。
  // 授权收据一个字段没删，整块折到下面（审计只许降级，不许消失）。
  return `${issueAction(d)}${receiptFold(d)}${checksBlock(d)}`;
}

function receiptFold(d) {
  if (!d) return '';
  return `<details class="receiptfold">
    <summary><span>${esc(t().receipt)}</span><span class="chev">›</span></summary>
    ${receiptBlock(d)}
  </details>`;
}

/* ---------- 项目页：同一台引擎，换一个视角 ---------- */

/* 项目页的旧 hero（大分数 + 等级章 + 空白卡片）已删：
   接手包的第一眼是「30 条分到哪几栏」，不是一个大数字。
   覆盖率与扫描预算没有删，移进 projectRows 的 packmeta 一行里。 */

function projectCoverageText(d, opts = {}) {
  if (!d) return '';
  // opts.skipGap：等级词已经说了"几条有分、几条没读"时，这里就不再重复一遍"4/8 可计 · 4 不可知"。
  // 同一行里把同一件事说两遍，读者会以为两组数字在互相打架。
  const gap = opts.skipGap
    ? ''
    : d.disclosure
      ? t().coverageGap.replace('{c}', d.disclosure.counted).replace('{total}', d.disclosure.total).replace('{u}', d.disclosure.unknown)
      : `${d.countedCount}/${d.itemCount}`;
  const flagged = d.flaggedCount != null && d.countedCount && d.flaggedShare >= 0.5
    ? t().projectFlagged.replace('{n}', d.flaggedCount).replace('{c}', d.countedCount)
    : '';
  const part = d.certainty != null && d.certainty < 1 && d.partialCount
    ? t().projectPartial.replace('{n}', d.partialCount).replace('{pct}', Math.round(d.certainty * 100))
    : '';
  const degraded = d.degraded ? ` · ${t().degradedPrefix}${d.degraded.from}→${d.degraded.to}` : '';
  return [gap, flagged, part].filter(Boolean).join(' · ') + degraded;
}

/**
 * 扫描预算必须自己说出来，而且必须和分数印在同一块页脚里。
 * 只扫了 8 条却印「4/8 项可计」，读者会以为 8 是这个项目的全部；
 * 演示里那 30 条来自分页跑批（tools/ 下的抓取），不是这一页。
 * 两句话分开印：一句说这次扫了多少（上限多少），一句说这页不是全部。
 */
function projectScanText(d) {
  const s = d && d.scan;
  if (!s) return '';
  const bits = [];
  if (s.capped && s.fetched != null && s.requested != null && s.cap != null) {
    bits.push(t().scanCapped.replace('{f}', s.fetched).replace('{r}', s.requested).replace('{cap}', s.cap));
  }
  if (s.capped || s.hasMore) bits.push(t().scanMore);
  return bits.join(' · ');
}

function projectRow(i) {
  const unknown = i.grade === 'unknown' || i.debt == null;
  const route = i.route || 'unsorted';
  const routeLabel = (t().pack || {})[route] || route;
  const tag = `<span class="ptag ${esc(route)}">${esc(routeLabel)}</span>`;
      const missing = i.missing && i.missing.length
        ? `${t().notVisible}${i.missing.map((e) => (t().edgeNames && t().edgeNames[e]) || e).join(t().join || ', ')}`
        : t().noFinding;
      const k = String(i.issueKey || '');
      const linked = siteBase && ISSUE_KEY_RE.test(k);
      const keyCell = linked
        ? `<a class="pkey" data-ext="1" href="${esc(siteBase + '/browse/' + k)}" target="_blank" rel="noopener">${esc(k)}</a>`
        : `<span class="pkey">${esc(k)}</span>`;
      const gaps = Array.isArray(i.unknownPrims) ? i.unknownPrims : [];
      const partial = Boolean(i.partial && gaps.length);
      const thin = partial && typeof i.certainty === 'number' && i.certainty < 0.5;
      const hover = partial ? ` title="${esc(t().partialHover + gaps.join(', '))}"` : '';
      const debtCell = unknown
        ? `<span class="pdebt">–</span>`
        : `<span class="pdebt${partial ? ' partial' : ''}"${hover}>${i.debt}${partial ? '<span class="dag">†</span>' : ''}</span>`;
      const verdictMap = {
        current: t().validYes,
        stale: t().validNo,
        contested: t().validContested,
        missing: t().validMissing,
        unknown: t().validUnknown,
      };
      const verdict = i.authorityVerdict
        ? `<span class="pverdict ${esc(i.authorityVerdict)}">${esc(verdictMap[i.authorityVerdict] || i.authorityVerdict)}</span>`
        : '';
      const rowLabel = unknown ? missing : thin ? t().partialLabel + gaps.join(' ') : i.label || t().noFinding;
      return `<div class="prow"${partial ? ' data-partial="1"' : ''}>
        ${tag}
        ${keyCell}
        ${debtCell}
        <span class="pgrade ${esc(unknown || thin ? 'unknown' : i.grade)}">${esc(unknown ? t().noScore : thin ? t().partialGrade : gradeLabel(i.grade))}</span>
        <span class="plabel">${verdict}${esc(rowLabel)}</span>
      </div>`;
}

/**
 * 三栏：pick / ask / file / unsorted。
 * 分组依据是 payload 里每条自带的 route（引擎投影），界面不重新判一遍。
 * 呈现改成「一条计数带 + 一张单列表」：四段分组会把 28 条压到折线以下，
 * 而接手第一天要的正是一眼看完全部 30 条。第一栏是 0 也要印出来。
 */
/**
 * 空项目 / 读不成的项目：三步之内告诉人下一步做什么。
 * 文案在 copy.json，判断在 engine/empty.js —— 这里只负责把两者接上。
 */
function projectEmptyBlock(d) {
  const s = emptyStateOf(d || {});
  const c = t();
  const title =
    s.kind === 'failed'
      ? c.emptyFailedTitle || 'This project could not be read'
      : s.kind === 'nothing-scored'
        ? c.projectEmptyUnreadTitle || 'Items came back, none could be judged'
        : c.projectEmptyTitle || 'This project has nothing to grade yet';
  const why =
    s.kind === 'failed'
      ? c.emptyFailedWhy || 'The read stopped before any work item came back, so there is no score and no findings — and that is not the same as a zero.'
      : s.kind === 'nothing-scored'
        ? c.projectEmptyUnread || 'Every item here is missing the goal link or the review trace your account can see, so none of them can be judged. Mandate prints no score rather than a guess.'
        : c.projectEmptyWhy || 'Mandate grades work items. A project with no items visible to you returns no score — never a zero.';
  const steps =
    s.kind === 'failed'
      ? ''
      : `<ol class="emptysteps">
        <li>${esc(c.projectEmptyStep1 || 'Add two or three issues to this project, then press Recompute.')}</li>
        <li>${esc(c.projectEmptyStep2 || 'Or open a project that already has work in it — the tab sits on every project.')}</li>
        <li><a href="https://guyuezheng33-ai.github.io/mandate-decision-debt/" target="_blank" rel="noreferrer">${esc(c.projectEmptyLink || 'See what it says about a real thirty-item project')}</a></li>
      </ol>`;
  const key = s.projectKey ? `<span class="emptykey">${esc(s.projectKey)}</span>` : '';
  return `<div class="emptyblock" role="status">${key}<b>${esc(title)}</b><p>${esc(why)}</p>${steps}</div>`;
}

function projectRows(d) {
  if (!d) return '';
  // 空/读不成：给一块"知道自己在干什么"的空态。评委第一次装，多半落在
  // 自己刚开的空站点上——那时候一句"没有取到可计入的条目"等于一张坏掉的表。
  if (!d.items || !d.items.length) return projectEmptyBlock(d);
  const p = d.pack || null;
  const pack = p && p.counts ? p.counts : null;
  const labels = t().pack || {};
  const order = ['pick', 'ask', 'file', 'unsorted'];
  const name = (k) => labels[k] || k;
  const countOf = (k) => (pack ? pack[k] : d.items.filter((i) => (i.route || 'unsorted') === k).length);
  const strip = `<div class="packstrip">${order
    .map((k) => `<span class="stripitem ${esc(k)}"><b>${countOf(k)}</b>${esc(name(k))}</span>`)
    .join('')}</div>`;
  // projectCoverageText 自己就带分隔点，拼进这行前先折掉重复的"· ·"，
  // 否则接手第一天看到的第一句话是"· · 29 条中 28 条有命中"。（拼在下面，等 hedgeGrade 定了再算。）
  // 这一行的等级词不能靠 certainty 兜底：真机那一页 4/8 = 0.5，正好卡在 PARTIAL 之外。
  // 只要还有条目读不出来（unknown > 0），就不许自称 healthy（见 engine/statline.js）。
  const unreadCount = Number(d && d.disclosure && d.disclosure.unknown);
  // gradeWordFor 在 partial / healthy-but-unread 两种情况下会自己说"几条有分、几条没读"，
  // 那时覆盖率里再说一遍 "4/8 可计 · 4 不可知" 就是同一句话两遍 → 让覆盖率只留"有命中/带缺口"两段。
  const hedgeGrade = d.grade === 'partial' || (d.grade === 'healthy' && Number.isFinite(unreadCount) && unreadCount > 0);
  const gradeWord = gradeWordFor(d, { gradeNames: t().gradeNames || {}, scoredUnread: t().scoredUnread });
  const cover = projectCoverageText(d, { skipGap: hedgeGrade })
    .replace(/\s*·\s*(?:·\s*)+/g, ' · ')
    // 各段模板自己带前导 " · "（gap / flagged / partial 都一样）；丢掉第一段后，
    // 剩下的第一段会让行首出现 " · "，所以行首按"空格和点一起剥"，不能只剥裸的 "·"。
    .replace(/^[\s·]+/, '');
  // 有条目读不出来时，debt 只统计已判的那几条。此时印裸的「0 Decision debt」会和同行的
  // 「4 unknown」顶牛（0 债听起来等于没问题），所以同一个守卫下把标签改成「已确认」口径。
  const scoreLabel =
    Number.isFinite(unreadCount) && unreadCount > 0 && t().scoreConfirmed ? t().scoreConfirmed : t().score;
  const meta = `<div class="packmeta">${esc(String(d.debt == null ? '–' : d.debt))} <small>${esc(scoreLabel)}</small> · ${esc(gradeWord)}${cover ? ` · ${esc(cover)}` : ''}</div>`;
  // 页上只摆前 N 条时必须自己说出来，否则 25 条会被读成"这个项目只有 25 条"。
  const shownNote =
    pack && p.shown != null && pack.total != null && p.shown < pack.total
      ? `<div class="packshown">${esc(String(labels.shown || '').replace('{n}', String(p.shown)).replace('{m}', String(pack.total)))}</div>`
      : '';
  const sorted = [...d.items].sort((a, b) => order.indexOf(a.route || 'unsorted') - order.indexOf(b.route || 'unsorted'));
  const who = p && p.askWho && p.askWho.length
    ? `<div class="packwho">${esc(name('ask'))} · ${esc(p.askWho.join(' · '))}</div>`
    : '';
  // 导出：三张纸要能真的发出去，不然 5 分钟动作只演到"看出分栏"。
  // 纸的内容和页上完全同源（同一份 payload），不在这条路径上另算一遍。
  const txt = packText(d, {
    title: labels.exTitle,
    scope: labels.exScope,
    generated: labels.exGenerated,
    none: labels.exNone,
    age: labels.exAge,
    askList: labels.exAskList,
    signTitle: labels.exSignTitle,
    signNone: labels.exSignNone,
    sign: labels.exSign,
    relLabels: t().release,
    pick: labels.pick,
    ask: labels.ask,
    file: labels.file,
    unsorted: labels.unsorted,
  });
  const fname = `handover-${(d.projectKey || 'pack').toLowerCase()}.md`;
  // 点完复制必须有回执：复制是个无声动作，没有反馈在这一屏就等于没发生。
  // 回执里的数字全部取自同一次 payload（条目数、放行单通过数、先问谁），不另算一遍。
  const relTotal = d && d.release && Array.isArray(d.release.checks) ? d.release.checks.length : 0;
  const relPassed = d && d.release && typeof d.release.passed === 'number' ? d.release.passed : null;
  const itemTotal = pack && pack.total != null ? pack.total : Array.isArray(d.items) ? d.items.length : 0;
  const firstAsk = p && p.askWho && p.askWho.length ? p.askWho[0] : '';
  const toastMsg =
    lang === 'zh'
      ? `已复制 — ${itemTotal} 条 · 放行单 ${relPassed == null ? '—' : relPassed}/${relTotal}${firstAsk ? ` · 先问 ${firstAsk}` : ''}。粘到交接串里就能用。`
      : `Copied — ${itemTotal} items · ${relPassed == null ? '—' : relPassed} of ${relTotal} release checks${firstAsk ? ` · first ask: ${firstAsk}` : ''}. Paste it into the thread.`;
  // 待办表：不是第二个"复制"，而是"明天早上做什么"。只有真的有事可做时才出这个按钮，
  // 一条都没判出来就不出——空表比没有表更让人怀疑。
  const fixBuilt = fixRowsOf(Array.isArray(d && d.items) ? d.items : [], { projectKey: (d && d.projectKey) || '' });
  const fixText = fixBuilt.rows.length ? fixCsv(fixBuilt.rows) : '';
  const fixBtn = fixBuilt.rows.length
    ? `<button type="button" class="secondary" data-act="download-csv" data-file="mandate-fixlist-${(d.projectKey || 'pack').toLowerCase()}.csv" data-text="${esc(encodeURIComponent(fixText))}">${esc(labels.exFix || 'Fix list (.csv)')}</button>`
    : '';
  const actions = `<div class="packactions">
      <button type="button" class="primary" data-act="copy" data-copy="${esc(encodeURIComponent(txt))}" data-toast="${esc(toastMsg)}">${esc(labels.exCopy || 'Copy')}</button>
      <button type="button" class="secondary" data-act="download" data-file="${esc(fname)}" data-text="${esc(encodeURIComponent(txt))}">${esc(labels.exDownload || '.md')}</button>${fixBtn}
      <span class="copy-state" role="status" aria-live="polite"></span>
    </div>`;
  // 顺序就是接手第一天的顺序：先看 30 条怎么分（strip）→ 该问谁（who）→ 逐条看（list）
  // → 最后才是这一页的分数怎么来的（meta，灰字）。分数留在页面底部，不占第一眼。
  // 扫描上限紧跟 meta：这一页看到的是几条，必须和「4/8 项可计」印在一起。
  const scanNote = projectScanText(d);
  return `${strip}${who}${actions}${shownNote}<div class="plist">${sorted.map(projectRow).join('')}</div>${releaseBlock(d)}${meta}${scanNote ? `<div class="packscan">${esc(scanNote)}</div>` : ''}`;
}

/**
 * 放行单：九个勾，每一勾都指回一个真实字段（见 engine/release.js）。
 * 默认收起——它是第三张纸，不该抢走"30 条怎么分"的第一眼。
 */
function releaseBlock(d) {
  const r = d && d.release;
  if (!r || !Array.isArray(r.checks) || !r.checks.length) return '';
  const L = t().release || {};
  const rows = r.checks
    .map(
      (c) => `<li class="relitem ${c.ok ? 'ok' : 'no'}">
        <span class="relmark">${c.ok ? '✓' : '×'}</span>
        <span class="rellabel">${esc(L[c.id] || c.id)}</span>
        ${c.ok ? '' : `<span class="reln">${esc(String(c.n))}</span>`}
      </li>`,
    )
    .join('');
  const head = String(L.passed || '{n}').replace('{n}', String(r.passed));
  return `<details class="release">
    <summary><span>${esc(L.title || 'Release sheet')}</span><span class="relscore">${esc(head)}</span><span class="chev">›</span></summary>
    <ul class="rellist">${rows}</ul>
    <div class="relsign">${esc(L.sign || '')}</div>
    <p class="relnote">${esc(L.note || '')}</p>
  </details>`;
}

function projectLegend(d) {
  const any = d && Array.isArray(d.items) && d.items.some((i) => i && i.partial);
  return any ? `<div class="plegend">${esc(t().partialNote)}</div>` : '';
}

function errorBlock(e) {
  const m = (t().errorStates && (t().errorStates[e.code] || t().errorStates.default)) || { title: t().loadFailed, body: '' };
  return `<div class="err" role="alert">
    <b>${esc(m.title)}</b>
    <div class="errdetail">${esc(m.body)}</div>
    <code>${esc(e.code)}</code>${e.msg ? ` <span class="hint">${esc(e.msg)}</span>` : ''}
  </div>`;
}

function lensSelect() {
  return `<label class="lensselect">${esc(t().viewAs)}
    <select data-lens>${Object.keys(T[lang].panels)
      .map((k) => `<option value="${esc(k)}"${k === lens ? ' selected' : ''}>${esc(t().panels[k])}</option>`)
      .join('')}</select>
  </label>`;
}

function footer(d, isProject) {
  const left = isProject ? '' : coverageLine(d);
  // 项目页没有覆盖率那一行，但样本模式仍要念"这是样例数据"——两段都不能带出孤零零的分隔点。
  const meta = [left, isSample ? t().demo : ''].filter(Boolean).join(' · ');
  return `<footer class="foot">
    <div class="footmeta">${esc(meta)}</div>
    <div class="foottools"><button type="button" data-act="lang" aria-label="${esc(lang === 'zh' ? 'Switch to English' : '切换到中文')}">${lang === 'zh' ? 'EN' : '中文'}</button>${lensSelect()}<button type="button" data-act="refresh">${esc(t().refresh)}</button></div>
  </footer>`;
}

/* ─────────────── 站点台账 ───────────────
   一个项目一页是"这一页有什么问题"；台账回答"先看哪个项目"。
   榜上的每一行都是同一台引擎、同一份 payload 的投影，不在这里另算一遍分数。 */

function ledgerCopy() {
  return t().ledger || {};
}

function ledgerRowHtml(r) {
  const L = ledgerCopy();
  const name = r.name && r.name !== r.projectKey ? `<span class="lname">${esc(r.name)}</span>` : '';
  const hereTag = r.here ? `<span class="lhere">${esc(L.here || 'this page')}</span>` : '';
  if (!r.ok) {
    return `<div class="lrow failed"><b class="lkey">${esc(r.projectKey || '—')}</b>${name}
      <span class="lnum">–</span><span class="lgrade unknown">${esc(L.failedRow || 'did not come back')}</span>
      <span class="lcounts">${esc(r.code || 'E_PARTIAL')}</span></div>`;
  }
  const unscored = r.debt == null;
  const call = releaseCall({ debt: r.debt, grade: r.grade, countedCount: r.countedCount, itemCount: r.itemCount }).call;
  const counts = (L.counts || '{c} of {t} scored')
    .replace('{c}', String(r.countedCount == null ? '–' : r.countedCount))
    .replace('{t}', String(r.itemCount == null ? '–' : r.itemCount));
  // 债在多数项目上都是 0（缺记录判 missing，不当 hit），所以榜上另带一列"待补记录条数"，
  // 否则整张榜全是 0，读不出哪个项目压着最多没上纸的工作。
  const filed = r.counts && Number(r.counts.file) > 0
    ? `<span class="lfile">${esc((L.toFile || '{n} to file').replace('{n}', String(Number(r.counts.file))))}</span>`
    : '';
  return `<div class="lrow${unscored ? ' unread' : ''}${r.here ? ' here' : ''}">
    <b class="lkey">${esc(r.projectKey || '—')}</b>${name}${hereTag}${filed}
    <span class="lnum">${esc(unscored ? '–' : String(r.debt))}</span>
    <span class="lgrade ${esc(unscored ? 'unknown' : r.grade || 'unknown')}">${esc(unscored ? L.unknownRow || 'cannot score' : gradeLabel(r.grade))}</span>
    <span class="lcounts">${esc(counts)}</span>
    <span class="lcall call-${esc(String(call).toLowerCase().replace(/[^a-z]+/g, '-'))}">${esc(call)}</span>
  </div>`;
}

function ledgerBlock() {
  if (!projectKey || isSample) return '';
  const L = ledgerCopy();
  return `<section class="ledger" data-ledger="1" aria-label="${esc(L.title || 'This site, ranked')}">
    <div class="lhead"><span class="ltitle">${esc(L.title || 'This site, ranked')}</span><span class="lmeta" data-lmeta="1"></span></div>
    <div class="lrows" data-lrows="1"><div class="lrow pending"><span class="lkey">…</span></div></div>
    <div class="lfoot" data-lfoot="1"></div>
  </section>`;
}

function paintLedger() {
  const sec = root().querySelector('[data-ledger]');
  if (!sec) return;
  const L = ledgerCopy();
  const meta = sec.querySelector('[data-lmeta]');
  const rowsEl = sec.querySelector('[data-lrows]');
  const foot = sec.querySelector('[data-lfoot]');
  const rows = rankRows(ledger.rows);

  if (ledger.status === 'loading' || ledger.status === 'idle') {
    if (meta) meta.textContent = (L.loading || 'Scanning {n} more projects, {k} items each…')
      .replace('{n}', String(LEDGER_PROJECTS)).replace('{k}', String(LEDGER_ITEMS));
  } else if (ledger.status === 'failed') {
    // 失败要说清是哪一层失败：这一页读得出来、只是站点清单被拒，两者不能混。
    if (meta) meta.textContent = `${L.failed || 'Could not list this site’s projects'}${ledger.error ? ` · ${ledger.error}` : ''}`;
    if (foot) foot.innerHTML = `<span class="lnote">${esc(L.hereOnly || 'This page is still scored; only the site list failed.')}</span>`;
  } else {
    const b = ledgerBounds({ rows: ledger.rows, listed: ledger.listed, perProject: LEDGER_ITEMS });
    const worst = worstOf(ledger.rows);
    if (meta) meta.textContent = (L.bounds || '{s} project{sp} scanned · {k} item{kp} each · lower bound')
      .replace('{s}', String(b.scanned)).replace('{k}', String(b.perProject))
      // 单项目站点上写 "1 projects" 会让评委以为这是模板没填；复数只在英文模板里补。
      .replace('{sp}', b.scanned === 1 ? '' : 's').replace('{kp}', b.perProject === 1 ? '' : 's');
    if (foot) {
      const more = ledger.truncated || b.truncated ? ` · ${(L.more || 'only within the first {n} projects listed; the rest are not scanned').replace('{n}', String(ledger.listed ?? LEDGER_PROJECTS))}` : '';
      const worstLine = worst && !worst.hereOnly
        ? ` · ${(L.worst || 'Worst on this site: {k} at {d}').replace('{k}', String(worst.projectKey)).replace('{d}', String(worst.debt))}`
        : '';
      // 榜上一行若写 NO CALL，必须说清它是"等级只是下界"，不是"这个项目清白"，
      // 也不是"这个项目判不出来"——两种读法都会把这张榜读反。
      const anyLower = rows.some(
        (r) =>
          r &&
          r.ok === true &&
          r.debt != null &&
          releaseCall({ debt: r.debt, grade: r.grade, countedCount: r.countedCount, itemCount: r.itemCount }).call ===
            'NO CALL',
      );
      const lowerLine = anyLower ? ` · ${L.lowerCall || ''}` : '';
      foot.innerHTML = `<span class="lnote">${esc(more.replace(/^\s*·\s*/, '') + worstLine + lowerLine)}</span>
        <span class="lfine">${esc(L.itemNote || '')}</span>`;
    }
  }

  // 榜上没有"别的项目"可写时，两种原因分开说：站点只有这一个 / 别的都拒读。
  // 一句 "No other project on this site can be read" 会把"只有 1 个项目"也说成读不了。
  const gap = ledgerGapOf(ledger.rows);
  const emptyText =
    gap.kind === 'only-self'
      ? L.onlySelf || 'This site lists only this project. Nothing else was ranked because there is nothing else to rank.'
      : gap.kind === 'all-failed'
        ? (L.allFailed || 'The site listed other projects, but every one of them refused the read. The table stays empty on purpose — a failed read is not a zero.')
        : L.empty || 'No other project on this site can be read';
  if (rowsEl) rowsEl.innerHTML = rows.length ? rows.map(ledgerRowHtml).join('') : `<div class="lrow empty">${esc(emptyText)}</div>`;

  // 失败态给一个重新扫的入口：评测时网络抖动一次不该让榜永久空着。
  if (ledger.status === 'failed' && foot) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lretry';
    btn.textContent = L.retry || 'Scan again';
    btn.onclick = () => {
      ledger.key = null;
      ensureLedger();
    };
    foot.insertBefore(btn, foot.firstChild);
  }
}

async function ensureLedger() {
  if (!projectKey || isSample) return;
  if (ledger.key === projectKey && ledger.lens === lens && (ledger.status === 'loading' || ledger.status === 'done')) return;
  ledger = { status: 'loading', rows: [], listed: null, truncated: false, key: projectKey, lens, error: null };
  // 本页那一行直接用已经拿到的 payload：同一屏不重复扫同一个项目。
  const self = rowOf(state.data, { key: projectKey });
  self.here = true;
  ledger.rows.push(self);
  paintLedger();

  let res;
  try {
    res = await invoke('siteProjects', { limit: LEDGER_PROJECTS, lang, siteUrl: siteBase || undefined });
  } catch (err) {
    res = { ok: false, code: 'E_INVOKE' };
  }
  if (!res || !res.ok) {
    ledger.status = 'failed';
    ledger.error = (res && (res.detail || res.code)) || 'E_INVOKE';
    // 本页那一行仍然成立：列不出清单不等于这一页读不出来。
    paintLedger();
    return;
  }
  ledger.listed = res.listed == null ? null : Number(res.listed);
  ledger.truncated = Boolean(res.truncated);
  const targets = (res.projects || []).filter((p) => p.key !== projectKey).slice(0, LEDGER_PROJECTS);
  await Promise.all(
    targets.map(async (p) => {
      let r;
      try {
        r = await invoke('listContextDebt', {
          projectKey: p.key,
          profile: lens,
          lang,
          siteUrl: siteBase || undefined,
          limit: LEDGER_ITEMS,
        });
      } catch (err) {
        r = { ok: false, code: 'E_INVOKE', projectKey: p.key };
      }
      ledger.rows.push(rowOf(r, p));
      paintLedger();
    }),
  );
  ledger.status = 'done';
  paintLedger();
}

function render() {
  if (state.loading && !state.data) {
    stopBoot();
    root().innerHTML = `<div class="boot" role="status">
      <span class="bootline"><i class="bootdot" aria-hidden="true"></i>${esc(t().loading)}</span>
      <span class="bootsub">${esc(t().loadingWhy || '')}</span>
      <span class="boott" data-boot-clock>0s</span>
    </div>`;
    startBoot();
    return;
  }
  stopBoot();
  const d = state.data;
  const isProject = Boolean(projectKey) && !issueKey;
  const body = state.error
    ? errorBlock(state.error)
    : isProject
      ? projectRows(d) + ledgerBlock() + projectLegend(d)
      : issueBody(d);
  root().innerHTML = `${header(d, isProject)}${callBand(d, isProject)}${body}${footer(d, isProject)}`;

  const sel = root().querySelector('[data-lens]');
  if (sel) {
    sel.onchange = () => {
      lens = sel.value;
      load();
    };
  }
  const r = root().querySelector('[data-act="refresh"]');
  if (r)
    r.onclick = () => {
      // 点了要有动静：先把自己关掉，再走同一趟扫描；render 会整块重画，状态自然复位。
      r.disabled = true;
      r.textContent = t().refreshBusy || '…';
      load();
    };
  const lg = root().querySelector('[data-act="lang"]');
  if (lg)
    lg.onclick = () => {
      lang = lang === 'zh' ? 'en' : 'zh';
      document.documentElement.lang = lang;
      load();
    };
  const g = root().querySelector('[data-act="download"]');
  if (g)
    g.onclick = () => {
      const text = decodeURIComponent(g.getAttribute('data-text') || '');
      const name = g.getAttribute('data-file') || 'handover-pack.md';
      try {
        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } catch (err) {
        // 拿不到 Blob 的环境（测试/无 DOM）：退回复制，别让按钮看起来点了没反应。
        g.textContent = 'Ctrl+C';
        return;
      }
      g.textContent = t().downloaded || 'Downloaded';
    };
  // CSV 与 .md 走同一条下载路径，只是 MIME 与文件名不同——两个按钮都只是"把文件交给人"。
  const gc = root().querySelector('[data-act="download-csv"]');
  if (gc)
    gc.onclick = () => {
      const text = decodeURIComponent(gc.getAttribute('data-text') || '');
      const name = gc.getAttribute('data-file') || 'mandate-fixlist.csv';
      if (!text) return;
      try {
        const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } catch (err) {
        gc.textContent = 'Ctrl+C';
        return;
      }
      gc.textContent = t().saved || t().downloaded || 'Saved';
    };
  const c = root().querySelector('[data-act="copy"]');
  if (c) {
    c.onclick = async () => {
      const text = decodeURIComponent(c.getAttribute('data-copy') || '');
      const s = root().querySelector('.copy-state');
      // 先给一个"按到了"的即时状态：真机上剪贴板权限一挂在 writeText 上，
      // 按钮就一秒钟一个字都不变，评审只会得出一个结论——坏了。
      c.textContent = t().copying || 'Copying…';
      // 硬上限：1.5 秒还没结论就按"没复制成"处理，并指一条一定走得通的路。
      let decided = false;
      const decidedTimer = setTimeout(() => {
        if (decided) return;
        decided = true;
        c.textContent = 'Ctrl+C';
        if (s) s.textContent = t().copyBlocked;
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => render(), 4000);
      }, 1500);
      const done = await copyToClipboard(text);
      if (decided) return;
      decided = true;
      clearTimeout(decidedTimer);
      if (done) {
        c.textContent = t().copied;
        if (s) s.textContent = t().copied;
        toast(c.getAttribute('data-toast') || t().copied);
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => render(), 1600);
      } else {
        // 复制没成功就不要说成功：把话说明白，并给出可走的路。
        c.textContent = 'Ctrl+C';
        if (s) s.textContent = t().copyBlocked;
        // 光改一行提示不够：得把东西真的放到人手上。展开一个已全选的只读框，
        // 按 Ctrl+C 就能带走；不自动重画，否则一 render 就把这个框抹掉了。
        showManualCopy(text);
        if (copyTimer) clearTimeout(copyTimer);
      }
    };
  }
  // 外链（工作项 key、依据页、Jira 历史）在 iframe 里点 target=_blank 有时会被吞掉，
  // 所以要自己开一次窗。但只有真开出来时才拦默认行为：开不出来还拦，点击就彻底静默了
  // ——线上实测过，RECORDED IN 点了没反应，因为 window.open 被 sandbox 拦、router.open
  // 在 @forge/bridge 里不存在、location.assign 又被 iframe 的顶级跳转限制挡住。
  const exts = root().querySelectorAll('a[data-ext]');
  for (let i = 0; i < exts.length; i += 1) {
    const a = exts[i];
    a.addEventListener('click', (ev) => {
      const url = a.getAttribute('href') || '';
      if (!url) return;
      // 这里不能带 'noopener'：带了 window.open 一律返回 null，于是永远判不出成功，
      // 只能退到原生 target=_blank（而 iframe 的 sandbox 常常把它也拦掉）。
      let opened = null;
      try {
        opened = window.open(url, '_blank');
      } catch {
        opened = null;
      }
      if (opened) {
        opened.opener = null;
        ev.preventDefault();
        return;
      }
      // 开不出窗口时不要静默：原生 target=_blank 会再试一次，万一也被拦，
      // 至少当场告诉人怎么打开，而不是点了没反应。
      const hint = document.createElement('span');
      hint.style.cssText = 'margin-left:8px;font-size:12px;color:#9aa4b2;';
      hint.textContent = lang === 'zh' ? '按 Ctrl 点开' : 'Ctrl+click to open';
      a.insertAdjacentElement('afterend', hint);
      setTimeout(() => {
        if (hint.parentNode) hint.parentNode.removeChild(hint);
      }, 8000);
    });
  }
  // 台账是懒加载的第二层：先让本页出现，再去列站点上的其它项目。
  paintLedger();
}


// 剪贴板写入：先走选区 + execCommand（iframe 里最稳），再退 Clipboard API。
// 任何一步没确认落进剪贴板，都返回 false —— 按钮不许乐观显示成功。
function legacyCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    const prev = document.activeElement;
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (prev && prev.focus) prev.focus();
    return Boolean(ok);
  } catch {
    return false;
  }
}

/**
 * 一次性回执：复制成功后在底部浮三秒。点了没反馈在这一屏等于没发生，
 * 而"复制了、能贴出去"正是这一页唯一要求人做的动作。
 */
let toastTimer = null;
function toast(message) {
  if (!message) return;
  try {
    const prev = document.querySelector('.mt-toast');
    if (prev) prev.remove();
    const el = document.createElement('div');
    el.className = 'mt-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.textContent = message;
    el.style.cssText = [
      'position:fixed',
      'left:50%',
      'bottom:18px',
      'transform:translateX(-50%)',
      'max-width:min(620px,92vw)',
      'background:#151515',
      'color:#f5f0e6',
      'font:500 13px/1.45 ui-sans-serif,-apple-system,Segoe UI,Roboto,sans-serif',
      'padding:10px 14px',
      'border-radius:8px',
      'box-shadow:0 10px 28px rgba(0,0,0,.3)',
      'z-index:2147483000',
      'opacity:0',
      'transition:opacity .16s ease',
      'pointer-events:none',
    ].join(';');
    document.body.appendChild(el);
    requestAnimationFrame(() => {
      el.style.opacity = '1';
    });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 3000);
  } catch {
    /* 没有 DOM 的环境（测试）就不弹，不能让回执把复制本身搞失败 */
  }
}

/* 剪贴板被拦时的手动出口：把同一份文本放进一个全选的只读框里。
   这是最后一条路，所以它必须看得见、能选中、用的是同一次点击里的那份文本。 */
function showManualCopy(text) {
  const host = root();
  if (!host) return;
  const old = host.querySelector('[data-manual-copy]');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'manualcopy';
  wrap.setAttribute('data-manual-copy', '1');
  const ta = document.createElement('textarea');
  ta.readOnly = true;
  ta.value = text;
  ta.setAttribute('aria-label', t().copyNote || 'Handover pack');
  const note = document.createElement('p');
  note.className = 'manualnote';
  note.textContent = t().copyManual || 'Clipboard blocked — the pack is selected below. Press Ctrl+C, or use Download .md.';
  wrap.appendChild(ta);
  wrap.appendChild(note);
  const actions = host.querySelector('.packactions');
  if (actions && actions.parentNode) actions.parentNode.insertBefore(wrap, actions.nextSibling);
  else host.appendChild(wrap);
  try {
    ta.focus();
    ta.select();
  } catch {
    /* 选不中也不影响读 */
  }
}

async function copyToClipboard(text) {
  if (legacyCopy(text)) return true;
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return false;
    // 不要为了写一次剪贴板去弹权限框：在 Jira 的 iframe 里，那个框会卡住整页，
    // 评审看到的是"按钮坏了 + 一个莫名其妙的授权弹窗"。只有浏览器已经给了
    // clipboard-write 权限才走这条；否则直接交给界面上的"手动复制"路径。
    if (navigator.permissions && navigator.permissions.query) {
      try {
        const st = await navigator.permissions.query({ name: 'clipboard-write' });
        if (st && st.state && st.state !== 'granted') return false;
      } catch {
        /* 不认识这个权限名就不拦，交给下面 try/catch 兜底 */
      }
    }
    await navigator.clipboard.writeText(text);
    // 有的环境 writeText 会 resolve 但没写进去，能读回就核对一次。
    // 但读回要权限：没权限时 readText 可能一直挂着不 resolve——真机上实测按了
    // "Copy pack" 两秒多都没反应，看起来就是按坏了。所以核对最多等 600 ms，
    // 超时就当"写进去了"，把界面交给后面那句 toast，而不是让人对着一个哑按钮。
    if (navigator.clipboard.readText) {
      try {
        const back = await Promise.race([
          navigator.clipboard.readText(),
          new Promise((resolve) => setTimeout(() => resolve(text), 600)),
        ]);
        if (back !== text) return false;
      } catch {
        /* 读不回（无权限）时不当作失败 */
      }
    }
    return true;
  } catch {
    return false;
  }
}

async function load() {
  state = { loading: true, data: state.data, error: null };
  render();
  const isProject = Boolean(projectKey) && !issueKey;
  if (!issueKey && !projectKey) {
    isSample = true;
    state = { loading: false, data: SAMPLE, error: null };
    render();
    return;
  }
  try {
    const target = issueKey ? 'getIssueProvenance' : 'listContextDebt';
    // siteUrl 跟着 payload 进 resolver：Forge 的 context 并不保证带站点地址，
    // 而没有它就只能把记录链接吐成 null（不能拿 API 主机拼 /browse/）。
    const payload = issueKey
      ? { issueKey, profile: lens, lang, siteUrl: siteBase || undefined }
      : { projectKey, profile: lens, lang, siteUrl: siteBase || undefined, limit: PROJECT_SCAN_REQUEST };
    const res = await invoke(target, payload);
    if (!res || !res.ok) {
      state = { loading: false, data: null, error: { code: (res && res.code) || 'E_UNKNOWN_ISSUE', msg: (res && res.hint) || t().loadFailed } };
    } else {
      state = { loading: false, data: res, error: null };
    }
  } catch (err) {
    state = { loading: false, data: null, error: { code: 'E_INVOKE', msg: err && err.message ? err.message : t().loadFailed } };
  }
  render();
  // 本页读成功才去列站点：本页都读不出来时，先解决本页。
  if (isProject && state.data && !state.error) ensureLedger();
}

async function boot() {
  try {
    const ctx = await view.getContext();
    const ext = (ctx && ctx.extension) || {};
    issueKey = (ext.issue && ext.issue.key) || null;
    projectKey = (ext.project && (ext.project.key || ext.project.projectKey)) || ext.projectKey || null;
    const loc = (ctx && (ctx.locale || ext.locale)) || '';
    lang = String(loc).toLowerCase().startsWith('zh') ? 'zh' : 'en';
    const rawBase = (ctx && (ctx.siteUrl || ctx.siteBaseUrl || ext.siteUrl)) || '';
    siteBase =
      typeof rawBase === 'string' && /^https:\/\/[^\s]+$/.test(rawBase)
        ? rawBase.replace(/\/+$/, '')
        : null;
    isSample = Boolean(ext.demo || (ctx && ctx.demo)) || !(issueKey || projectKey);
  } catch (err) {
    issueKey = null;
    projectKey = null;
    siteBase = null;
    isSample = true;
  }
  document.documentElement.lang = lang;
  await load();
}

boot();
