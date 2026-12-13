'use strict';

/**
 * 决策收据（Mandate receipt）：
 * 把一次项目扫描压成一份**可被第三方离线重算**的文件。
 *
 * 为什么要有它：判分本身很容易被复制。收据不是护城河，它降低的是"别人复核我们的
 * 成本"——判分过程可以被任何人当场验证，且验证不联网、不调模型、不需要租户权限。
 * AI 摘要类工具给出的结论只能被信任；收据给出的结论可以被反对——改一个数字、
 * 换一个等级，`verify` 立刻能指出来。
 *
 * 它明确**不**声称的事：
 * - 不证明 Jira 里真的存在那些记录（那需要租户数据）；它证明的是"这份文件从这份证据
 *   按这条规则算出来，没被人改过"。
 * - 不做签名（没有私钥、没有服务端）。防篡改靠内容哈希，能被发现，不能被阻止 ——
 *   所以它叫 receipt，不叫 certificate。
 */

const crypto = require('node:crypto');
const { stableStringify } = require('../io/fingerprint');

const SCHEMA = 'mandate.receipt/1';
const BANDS = { healthy: 15, watch: 35, at_risk: 60 };
const ORDER = { healthy: 0, watch: 1, at_risk: 2, critical: 3 };

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function band(debt) {
  if (debt <= BANDS.healthy) return 'healthy';
  if (debt <= BANDS.watch) return 'watch';
  if (debt <= BANDS.at_risk) return 'at_risk';
  return 'critical';
}

function maxGrade(a, b) {
  return (ORDER[a] ?? -1) >= (ORDER[b] ?? -1) ? a : b;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/** 口径摘要：收据里带上"用哪把尺量的"，尺换了收据就对不上。 */
function rulerOf(profile) {
  const material = {
    profile: profile?.key ?? null,
    weights: profile?.weights ?? null,
    driftDays: profile?.driftDays ?? null,
    bands: BANDS,
  };
  return { ...material, digest: 'rl-' + sha256(stableStringify(material)).slice(0, 12) };
}

function compactItem(item) {
  return {
    key: item.issueKey,
    debt: item.debt,
    grade: item.grade,
    certainty: item.certainty,
    partial: !!item.partial,
    edges: item.edges ?? { decisions: null, goals: null },
    coverage: item.coverage ?? { known: 0, total: 0 },
    criteria: (item.criteria || []).map((c) => ({ p: c.p, w: c.w, state: c.state })),
    flags: (item.flags || []).map((f) => ({ p: f.primitive, w: f.weight, s: f.severity || 'low' })),
    authority: { verdict: item.authority?.verdict ?? 'unknown', state: item.authority?.state ?? null },
  };
}

/**
 * 从 aggregate() 的项目载荷生成收据。
 * `at` 可以固定；不给就写当前时刻 —— 想要字节级复现时显式给。
 */
function buildReceipt(project, profile, opts = {}) {
  const at = opts.at || new Date().toISOString();
  const items = (project.items || []).map(compactItem).sort((a, b) => String(a.key).localeCompare(String(b.key)));
  const body = {
    schema: SCHEMA,
    projectKey: project.projectKey ?? null,
    profile: project.profile ?? profile?.key ?? null,
    at,
    ruler: rulerOf(profile),
    result: {
      debt: project.debt,
      grade: project.grade,
      certainty: project.certainty,
      itemCount: project.itemCount,
      countedCount: project.countedCount,
      unknownCount: project.unknownCount,
      partialCount: project.partialCount ?? 0,
      flaggedCount: project.flaggedCount ?? 0,
      disclosure: project.disclosure ?? null,
      scan: project.scan ?? null,
    },
    items,
  };
  const receiptId = 'r-' + sha256(stableStringify(body)).slice(0, 16);
  return { ...body, receiptId };
}

/** 重算单条：分数是它自己列的权重之和，等级是分数按同一把尺落的带，再叠引擎写明的三条地板。 */
function checkItem(item, problems) {
  const key = item?.key ?? '(no key)';
  const weights = (item.flags || []).reduce((s, f) => s + (Number(f.w) || 0), 0);
  const debt = Math.max(0, Math.min(100, Math.round(weights)));
  if (debt !== item.debt) {
    problems.push(`${key}: debt=${item.debt} but the listed criteria sum to ${debt}`);
  }

  const applicable = (item.criteria || []).reduce((s, c) => s + (Number(c.w) || 0), 0);
  const unknownW = (item.criteria || []).reduce((s, c) => s + (c.state === 'unknown' ? Number(c.w) || 0 : 0), 0);
  const certainty = applicable ? round2((applicable - unknownW) / applicable) : 0;
  if (Math.abs((item.certainty ?? 0) - certainty) > 0.011) {
    problems.push(`${key}: certainty=${item.certainty} but the six criteria re-derive ${certainty}`);
  }

  const unknowable = (item.coverage?.known ?? 0) === 0;
  // 收据从 1 版起才记录边的可见性。更早的记录（例如 11-28 那份真机扫描）没有 edges，
  // 这时用"P2 未知 + 依据状态=present"重推可判性，并把它记成一条 warning：
  // 这不是放宽，是明确告诉读者"这一项的可判性是从两个已记录的字段反推的"。
  const legacy = item.edges?.decisions == null;
  const heroUnknown = legacy
    ? item.authority?.state === 'present' && (item.criteria || []).some((c) => c.p === 'P2' && c.state === 'unknown')
    : item.edges.decisions === 'present' && (item.criteria || []).some((c) => c.p === 'P2' && c.state === 'unknown');
  const severe = (item.flags || []).some((f) => f.s && f.s !== 'low');
  let expected = unknowable || heroUnknown ? 'unknown' : severe ? maxGrade(band(item.debt), 'watch') : band(item.debt);
  const verdict = item.authority?.verdict;
  if (expected !== 'unknown' && (verdict === 'missing' || verdict === 'stale')) expected = maxGrade(expected, 'watch');
  if (expected !== item.grade) {
    problems.push(`${key}: grade=${item.grade} but the score and the floors give ${expected}`);
  }
  return { debt: item.debt, grade: item.grade, certainty: item.certainty, partial: unknownW > 0 };
}

/** 离线校验：只读文件本身，不联网、不读租户、不调模型。 */
function verifyReceipt(receipt) {
  const problems = [];
  const warnings = [];
  if (!receipt || typeof receipt !== 'object') return { ok: false, problems: ['not a receipt object'], warnings, id: null };
  if (receipt.schema !== SCHEMA) problems.push(`schema=${receipt.schema}, expected ${SCHEMA}`);

  const { receiptId, ...body } = receipt;
  const expectedId = 'r-' + sha256(stableStringify(body)).slice(0, 16);
  if (receiptId !== expectedId) {
    problems.push(`content hash does not match: the file says ${receiptId}, re-derived ${expectedId} (the file was edited)`);
  }

  const items = Array.isArray(receipt.items) ? receipt.items : [];
  if (!items.length) problems.push('no items — a receipt with no items cannot hold');

  const legacyCount = items.filter((it) => it.edges?.decisions == null).length;
  items.forEach((it) => checkItem(it, problems));
  if (legacyCount) {
    warnings.push(`${legacyCount}/${items.length} items do not record edge visibility; scoreability is re-derived from the P2 criterion plus the authority state (early receipts)`);
  }
  const scoredCount = items.filter((it) => it.grade !== 'unknown').length;
  if (items.length && scoredCount === 0) {
    warnings.push('zero items scored: this receipt proves only that nothing could be read, so it supports no conclusion about the project');
  }
  const counted = items.filter((it) => it.grade !== 'unknown');
  const unknown = items.length - counted.length;
  const enough = items.length > 0 && counted.length / items.length >= 0.5;
  const avg = counted.length ? Math.round(counted.reduce((s, it) => s + (Number(it.debt) || 0), 0) / counted.length) : 0;

  const severeCount = counted.filter((it) => (it.flags || []).some((f) => f.s && f.s !== 'low')).length;
  const flagged = counted.filter((it) => (it.flags || []).length > 0);
  const flaggedShare = counted.length ? flagged.length / counted.length : 0;
  const partialCount = counted.filter((it) => it.partial).length;

  let g = enough ? band(avg) : 'unknown';
  if (enough && severeCount > 0) g = maxGrade(g, 'watch');
  if (enough && flaggedShare >= 0.6 && avg >= 25) g = maxGrade(g, 'at_risk');
  if (enough && g === 'healthy' && (unknown > 0 || partialCount > 0)) g = 'partial';

  const result = receipt.result || {};
  const expectDebt = enough ? avg : null;
  if (result.debt !== expectDebt) problems.push(`project debt=${result.debt}, re-derived from the items ${expectDebt}`);
  if (result.grade !== g) problems.push(`project grade=${result.grade}, re-derived from the items ${g}`);
  if (Number(result.itemCount) !== items.length) problems.push(`itemCount=${result.itemCount}, the file holds ${items.length}`);
  if (Number(result.countedCount) !== counted.length) problems.push(`countedCount=${result.countedCount}, re-derived ${counted.length}`);
  if (Number(result.unknownCount) !== unknown) problems.push(`unknownCount=${result.unknownCount}, re-derived ${unknown}`);
  if (Number(result.partialCount ?? 0) !== partialCount) problems.push(`partialCount=${result.partialCount}, re-derived ${partialCount}`);

  const expectCertainty = counted.length ? round2(counted.reduce((s, it) => s + (Number(it.certainty) || 0), 0) / counted.length) : 0;
  if ((result.certainty ?? null) !== expectCertainty) {
    problems.push(`certainty=${result.certainty}, re-derived from the items ${expectCertainty}`);
  }

  const known = ['healthy', 'watch', 'at_risk', 'critical', 'unknown', 'partial'];
  if (!known.includes(result.grade)) warnings.push(`grade=${result.grade} is not one of the six published values`);

  return {
    ok: problems.length === 0,
    problems,
    warnings,
    id: receiptId ?? null,
    summary: {
      projectKey: receipt.projectKey ?? null,
      profile: receipt.profile ?? null,
      at: receipt.at ?? null,
      debt: result.debt ?? null,
      grade: result.grade ?? null,
      counted: counted.length,
      unknown,
      items: items.length,
    },
  };
}

/**
 * 两次收据之间的差：这是"连续"的来源。
 * 交接是一次性的，但债不是：新进来的条目、变差的条目，才是评审/复盘要盯的东西。
 */
function deltaOf(nowReceipt, sinceReceipt) {
  const index = (r) => new Map((r?.items || []).map((it) => [it.key, it]));
  const now = index(nowReceipt);
  const since = index(sinceReceipt);
  const RANK = { healthy: 0, partial: 1, watch: 2, at_risk: 3, critical: 4 };
  const fromKey = sinceReceipt?.projectKey ?? null;
  const toKey = nowReceipt?.projectKey ?? null;
  const comparable = !fromKey || !toKey ? true : fromKey === toKey;

  const added = [];
  const removed = [];
  const worse = [];
  const better = [];

  for (const [key, it] of now) {
    const before = since.get(key);
    if (!before) {
      added.push({ key, debt: it.debt, grade: it.grade, carrying: (it.flags || []).length > 0 });
      continue;
    }
    const d = (Number(it.debt) || 0) - (Number(before.debt) || 0);
    const rose = RANK[it.grade] != null && RANK[before.grade] != null && RANK[it.grade] > RANK[before.grade];
    const fell = RANK[it.grade] != null && RANK[before.grade] != null && RANK[it.grade] < RANK[before.grade];
    if (d > 0 || (d === 0 && rose)) worse.push({ key, from: before.debt, to: it.debt, delta: d, fromGrade: before.grade, toGrade: it.grade });
    else if (d < 0 || (d === 0 && fell)) better.push({ key, from: before.debt, to: it.debt, delta: d, fromGrade: before.grade, toGrade: it.grade });
  }
  for (const key of since.keys()) if (!now.has(key)) removed.push({ key, debt: since.get(key).debt, grade: since.get(key).grade });

  const carrying = added.filter((a) => a.carrying);
  return {
    projectKey: toKey,
    comparable,
    reason: comparable ? null : `the two receipts are for different projects (${fromKey} vs ${toKey}) and cannot be subtracted`,
    from: { id: sinceReceipt?.receiptId ?? null, at: sinceReceipt?.at ?? null, grade: sinceReceipt?.result?.grade ?? null, debt: sinceReceipt?.result?.debt ?? null },
    to: { id: nowReceipt?.receiptId ?? null, at: nowReceipt?.at ?? null, grade: nowReceipt?.result?.grade ?? null, debt: nowReceipt?.result?.debt ?? null },
    added,
    removed,
    worse,
    better,
    // "新的带债条目"= 这一轮新出现且确有判据命中的条目；只是新加进来但干净的不算。
    newDebt: carrying.length,
    worsened: worse.length,
    improved: better.length,
  };
}

/** 门禁：默认"新增带债条目必须为 0"；返回非 0 时 CI 该红。 */
function gate(delta, limits = {}) {
  const maxNew = Number.isFinite(limits.maxNew) ? limits.maxNew : 0;
  const maxWorse = Number.isFinite(limits.maxWorse) ? limits.maxWorse : 0;
  const failures = [];
  if (delta.comparable === false) {
    // 不可比就没有"新增"可言：再算一遍数字只会造出一个不存在的 28。
    failures.push(delta.reason);
    return { ok: false, failures, limits: { maxNew, maxWorse } };
  }
  if (delta.newDebt > maxNew) failures.push(`new debt items: ${delta.newDebt}, ceiling ${maxNew}`);
  if (delta.worsened > maxWorse) failures.push(`items that got worse: ${delta.worsened}, ceiling ${maxWorse}`);
  return { ok: failures.length === 0, failures, limits: { maxNew, maxWorse } };
}

// 判决的逻辑放在 release-call.js（无依赖，界面 bundle 也能用），这里只做转出。
const { releaseCall, releaseLine } = require('./release-call');

module.exports = {
  SCHEMA,
  BANDS,
  band,
  rulerOf,
  buildReceipt,
  verifyReceipt,
  deltaOf,
  gate,
  releaseCall,
  releaseLine,
  sha256,
};