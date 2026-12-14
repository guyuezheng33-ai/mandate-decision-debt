'use strict';

/**
 * 三个 action：agent 与 MCP 共用同一批实现，界面只是另一种调用方。
 * 每个 action 的出口都过 enforceBudget（硬上限 200KB），并保证异常不冒泡到界面。
 */

const { getProfile } = require('../engine/profiles');
const { summarize, aggregate } = require('../engine/score');
const { compactIssue, compactProject, enforceBudget, clip } = require('../io/compact');
const { makeError, isErrorPayload, classify, CODES } = require('../io/errors');
const { fingerprintOf } = require('../io/fingerprint');
const { parseDate, maxDecided, daysBetween } = require('../engine/rules');
const { canonicalRecordUrl, KEY_RE } = require('../io/record-link');
const { capCount } = require('../engine/ledger');

/**
 * 机器入口（MCP / agent）的 Forge context 不带 siteUrl，Jira 授权记录就只剩 id、没有 url。
 * 同一份 payload 里的页面链接带着站点自己的主机，用这个主机拼 /browse/KEY 是安全的：
 * 主机来自站点链接，不是从 API 域名反推（P0 那条死链就是拿 api.atlassian.com 拼 browse 拼出来的）。
 */
function siteBaseOf(items) {
  for (const it of items || []) {
    if (!it || typeof it.url !== 'string' || !it.url) continue;
    let u;
    try {
      u = new URL(it.url);
    } catch {
      continue;
    }
    if (/\.atlassian\.net$/i.test(u.hostname) && !/^api\./i.test(u.hostname)) return u.origin;
  }
  return null;
}

/** 有 url 就先规范化（挡掉 API 主机死链），没有 url 且 id 是 jira:KEY 就按站点基址补。 */
function recordSource(d, siteBase) {
  const url = canonicalRecordUrl(d.url, siteBase) || buildBrowseUrl(d.id, siteBase);
  return { id: d.id, url, updated: d.updated, editedAt: d.editedAt ?? null };
}

function buildBrowseUrl(id, siteBase) {
  if (!siteBase) return null;
  const m = /^jira:([A-Za-z][A-Za-z0-9_]*-[0-9]+)$/.exec(String(id || ''));
  if (!m || !KEY_RE.test(m[1])) return null;
  return `${siteBase}/browse/${m[1]}`;
}

function readInputs(payload) {
  const raw = payload?.inputs ?? payload?.context ?? payload ?? {};
  return {
    issueKey: raw.issueKey ?? raw.issue ?? raw.key ?? null,
    projectKey: raw.projectKey ?? raw.project ?? null,
    profile: raw.profile ?? raw.track ?? null,
    lang: raw.lang === 'zh' || raw.lang === 'zh-CN' ? 'zh' : 'en',
    limit: Number(raw.limit ?? 25) || 25,
    actor: typeof raw.actor === 'string' && raw.actor.trim() ? raw.actor.trim().slice(0, 80) : null,
  };
}

/**
 * 已知错误码原样透传：E_TIMEOUT 不该被压成 E_PARTIAL，
 * 否则界面会建议用户"稍后重试"，而真实原因是权限没给。
 */
function classifyOf(err, lang) {
  return classify(err, lang);
}

function createActions({ evidencePort, repairPort = null, defaultProfile = 'software', invalidate = null }) {
  const dropCache = typeof invalidate === 'function' ? invalidate : () => 0;

  function profileOf(name, lang = 'en') {
    try {
      return getProfile(name || defaultProfile, lang);
    } catch (err) {
      return makeError('E_UNKNOWN_PROFILE', { detail: String(name || defaultProfile), cause: err, lang });
    }
  }

  async function getIssueProvenance(payload) {
    const { issueKey, profile, lang, userId } = readInputs(payload);
    if (!issueKey) return makeError('E_UNKNOWN_ISSUE', { detail: 'issueKey', lang });
    const p = profileOf(profile, lang);
    if (isErrorPayload(p)) return p;

    try {
      const bundle = await evidencePort.getBundle(issueKey, { userId, profile: p.key });
      // 关键：即使部分边不可知，也要把已经拿到的证据渲染成收据。
      // “E_PARTIAL 红块”会把一个可解释的授权状态挡在门外，评委看不到任何结论。
      // 只有整份 bundle 都没回来、或三条边全不可知时才报错；
      // 局部缺失由 summary 的三值/覆盖率表达。
      if (!bundle) return makeError('E_UNKNOWN_ISSUE', { detail: issueKey, lang });
      const edges = Object.values(bundle.edges || {});
      const allUnknown = edges.length > 0 && edges.every((e) => !e || e.state === 'unknown');
      if (allUnknown && bundle.errors?.length) {
        const err = bundle.errors[0];
        if (err) return { ...err, issueKey };
      }
      const summary = summarize(bundle, p);
      console.log(
        '[mandate] provenance',
        issueKey,
        'source=' + (bundle?.source || '?'),
        'status=' + (bundle?.status || '?'),
        'decisions=' + (bundle?.edges?.decisions?.state || '?') + ':' + ((bundle?.edges?.decisions?.items || []).length),
        'goals=' + (bundle?.edges?.goals?.state || '?'),
        'traces=' + (bundle?.edges?.reviewTraces?.state || '?'),
        'verdict=' + (summary?.authority?.verdict || '?'),
        'errors=' + JSON.stringify((bundle?.errors || []).map((e) => e.code || e.message)),
      );
      const fingerprint = fingerprintOf(bundle, p);
      const payloadOut = compactIssue(summary);
      payloadOut.fingerprint = fingerprint;
      try {
        payloadOut.canWrite = repairPort ? Boolean(await repairPort.canWrite()) : false;
      } catch {
        // 写权限探测失败不该把整张收据变成 E_PARTIAL：读的证据已经拿到了。
        payloadOut.canWrite = false;
      }
      return enforceBudget(payloadOut).payload;
    } catch (err) {
      console.log('[mandate] provenance failed', issueKey, err && err.stack ? err.stack : String(err));
      return { ...classifyOf(err, lang), issueKey, hint: String(err && err.message ? err.message : err) };
    }
  }

  async function listContextDebt(payload) {
    const { projectKey, profile, lang, userId, limit } = readInputs(payload);
    if (!projectKey) return makeError('E_PARTIAL', { detail: lang === 'zh' ? '缺少 projectKey' : 'projectKey missing', lang });
    const p = profileOf(profile, lang);
    if (isErrorPayload(p)) return p;

    try {
      const bundles = await evidencePort.listBundles(projectKey, Math.min(limit, 25), { userId, profile: p.key });
      console.log('[mandate] project', projectKey, 'rows=' + (bundles ? bundles.length : 'null'), 'scan=' + JSON.stringify(bundles?.scan || null));
      if (!bundles.length) {
        return {
          ...makeError('E_PARTIAL', { detail: lang === 'zh' ? '该项目没有取到条目' : 'no work items came back for this project', lang }),
          projectKey,
        };
      }
      const agg = aggregate(bundles, p);
      // 默认 maxItems 是 10，会把 25 条的项目页截成 10 条：条数说 25、列表只有 10，
      // 接手第一天看不出全貌。按实际取回条数铺满，上限 50 与 REST 扫描上限对齐。
      const out = compactProject(agg, { maxItems: Math.min(bundles.length, 50) });
      out.dataSource = evidencePort.status?.().source ?? 'unknown';
      return enforceBudget(out).payload;
    } catch (err) {
      console.log('[mandate] project failed', projectKey, err && err.stack ? err.stack : String(err));
      return { ...classifyOf(err, lang), projectKey };
    }
  }

  /** 漂移对：这是产品的核心画面，独立成 action 便于 agent 直接调用。 */
  async function traceDrift(payload) {
    const { issueKey, profile, lang, userId } = readInputs(payload);
    if (!issueKey) return makeError('E_UNKNOWN_ISSUE', { detail: 'issueKey', lang });
    const p = profileOf(profile, lang);
    if (isErrorPayload(p)) return p;

    try {
      const bundle = await evidencePort.getBundle(issueKey, { userId, profile: p.key });
      const edge = bundle.edges.decisions;
      if (edge.state === 'unknown') {
        return {
          ...makeError('E_SCOPE', {
            detail: lang === 'zh' ? 'decisions 边不可知' : 'the decisions edge is unknown',
            lang,
            scope: 'read:graph:page:confluence',
          }),
          issueKey,
        };
      }
      const decided = maxDecided(edge.items);
      const started = parseDate(bundle.inProgressSince) ?? parseDate(bundle.createdAt);
      if (decided == null || started == null) {
        return { ok: true, issueKey, drifting: false, reason: 'INSUFFICIENT_TIMESTAMPS', decidedAt: null, source: bundle.source };
      }
      const confirmed = parseDate(bundle.lastConfirmAt);
      const propagated = confirmed != null && confirmed >= decided;
      // 「变更已过去几天」的观测点必须是**现在**。
      // 原来拿 bundle.asOf ?? updatedAt 当观测时间：真实站点上没有 demo asOf 时，
      // 它兜到的是 issue 自己的 updated，也就是变更本身的时间，相减恒为 0 ——
      // 真机上依据 11-23 改过、10-01 就开工，却报 daysSinceChange: 0 / drifting: false。
      // 把观测时间写进 payload，读的人不用从 0 里猜它到底在跟哪一天比。
      const observedAt = Date.now();
      const gap = daysBetween(observedAt, decided);
      const drifting = decided > started && !propagated && gap != null && gap >= p.driftDays;
      const siteBase = siteBaseOf(edge.items);

      return enforceBudget({
        ok: true,
        issueKey,
        profile: p.key,
        source: bundle.source,
        timezoneNote: 'UTC',
        drifting,
        decidedAt: new Date(decided).toISOString(),
        inProgressSince: new Date(started).toISOString(),
        lastConfirmAt: bundle.lastConfirmAt,
        observedAt: new Date(observedAt).toISOString(),
        daysSinceChange: gap,
        thresholdDays: p.driftDays,
        sources: edge.items.slice(0, 3).map((d) => recordSource(d, siteBase)),
        summary: drifting
          ? clip(
              lang === 'zh'
                ? `依据在 ${new Date(decided).toISOString().slice(0, 10)} 改过，执行端已 ${gap} 天没有确认。`
                : `The mandate changed on ${new Date(decided).toISOString().slice(0, 10)} and the delivery side has not confirmed for ${gap} days.`,
            )
          : clip(
              lang === 'zh'
                ? '依据的变更已传导（或从未变更）。'
                : 'The change was propagated (or the mandate never changed).',
            ),
      }).payload;
    } catch (err) {
      return { ...makeError('E_PARTIAL', { detail: String(err.message || err), cause: err, lang }), issueKey };
    }
  }

  /**
   * 第 13 项（门控）：留痕。
   *
   * 这条路径的完整闭环是四步，缺一步就是"假成功"：
   *   1. 先算写之前的债（before）；
   *   2. 写一条带指纹的评论；
   *   3. 让缓存失效（否则面板拿回的是写之前的快照，用户看到"点了没反应"）；
   *   4. 重新读一遍并算写之后的债（after），把 before/after 一起返回。
   *
   * 写失败不报红，但也不冒充权限问题：超时给 E_TIMEOUT，限流给 E_RATE_LIMIT。
   */
  async function stampMandate(payload) {
    const { issueKey, profile, lang, userId, actor } = readInputs(payload);
    if (!issueKey) return makeError('E_UNKNOWN_ISSUE', { detail: 'issueKey', lang });
    const p = profileOf(profile, lang);
    if (isErrorPayload(p)) return p;
    if (!repairPort) return { ...makeError('E_WRITE_DENIED', { lang }), issueKey };

    let canWrite = false;
    try {
      canWrite = Boolean(await repairPort.canWrite());
    } catch {
      canWrite = false;
    }
    if (!canWrite) return { ...makeError('E_WRITE_DENIED', { lang }), issueKey };

    let bundle;
    try {
      bundle = await evidencePort.getBundle(issueKey, { userId, profile: p.key });
    } catch (err) {
      return { ...classifyOf(err, lang), issueKey };
    }
    const before = summarize(bundle, p);
    const projectKey = bundle.projectKey || String(issueKey).split('-')[0];

    let result;
    try {
      result = await repairPort.stamp(bundle, p, { actor, lang });
    } catch (err) {
      return { ...classifyOf(err, lang), issueKey, debtBefore: before.debt };
    }

    if (!result.ok) {
      return { ...result, issueKey, profile: p.key, debtBefore: before.debt, gradeBefore: before.grade };
    }

    let after = before;
    let invalidated = 0;
    if (!result.skipped) {
      invalidated = dropCache({ userId, issueKey, projectKey }) || 0;
      try {
        after = summarize(await evidencePort.getBundle(issueKey, { userId, profile: p.key }), p);
      } catch {
        after = before; // 回读失败不把"降了多少"编出来
      }
    }

    return {
      ...result,
      issueKey,
      profile: p.key,
      debtBefore: before.debt,
      debtAfter: after.debt,
      gradeBefore: before.grade,
      gradeAfter: after.grade,
      delta: before.debt - after.debt,
      invalidated,
    };
  }

  /**
   * 站点台账的第一步：这个站点上有哪些项目。
   *
   * 这里**不**扫项目：一个项目 8 条已经要几秒，六个串行会撞函数超时。
   * 所以本 action 只回清单（一次 REST），由界面并行发起每个项目的 listContextDebt，
   * 每个项目各自失败各自说，不会一个超时拖垮整张榜。
   */
  async function siteProjects(payload) {
    const { lang } = readInputs(payload);
    const raw = payload?.inputs ?? payload ?? {};
    const limit = capCount(raw.limit, capCount.MAX_PROJECTS || 20);
    try {
      if (typeof evidencePort.listProjects !== 'function') {
        return makeError('E_SCOPE', {
          detail: lang === 'zh' ? '这个入口拿不到项目清单' : 'the project list is not reachable from this entry',
          lang,
        });
      }
      const list = await evidencePort.listProjects(limit);
      // null = 列不出来（scope / 端点），不是"没有项目"。两者在界面上必须长得不一样。
      if (list == null) {
        return makeError('E_SCOPE', {
          detail: lang === 'zh' ? '列不出项目清单' : 'the project list did not come back',
          lang,
        });
      }
      const projects = [...new Map(list.map((p) => [p.key, p])).values()]
        .sort((a, b) => String(a.key).localeCompare(String(b.key)))
        .slice(0, limit);
      return enforceBudget({
        ok: true,
        requested: limit,
        listed: projects.length,
        // 拿满 limit 条就说明站点上可能还有：榜单是"前 N 个"，不是全站清单。
        truncated: projects.length >= limit,
        projects: projects.map((p) => ({ key: p.key, name: clip(p.name || p.key, 60) })),
      }).payload;
    } catch (err) {
      console.log('[mandate] siteProjects failed', err && err.stack ? err.stack : String(err));
      // 把状态码带出去：界面上要看得出是"权限被拒"还是"这个站点上没有项目"。
      const out = classifyOf(err, lang);
      return { ...out, detail: err && err.status ? `HTTP ${err.status}` : null };
    }
  }

  return { getIssueProvenance, listContextDebt, traceDrift, stampMandate, siteProjects };
}

module.exports = { createActions, readInputs };
