'use strict';

/**
 * 决策收据（Mandate receipt）：
 * 把一次项目扫描压成一份**可被第三方离线重算**的文件。
 *
 * 为什么要有它——这是这个产品唯一别人抄不走的东西：
 * 判分很容易被复制，但"判分过程可以被任何人当场验证、且验证过程不联网、不调模型、
 * 不需要租户权限"不容易被复制。AI 摘要类工具给出的结论只能被信任；收据给出的结论
 * 可以被反对——改一个数字、换一个等级，`verify` 立刻能指出来。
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
    problems.push(`${key}: debt=${item.debt}，但列出的判据权重和为 ${debt}`);
  }

  const applicable = (item.criteria || []).reduce((s, c) => s + (Number(c.w) || 0), 0);
  const unknownW = (item.criteria || []).reduce((s, c) => s + (c.state === 'unknown' ? Number(c.w) || 0 : 0), 0);
  const certainty = applicable ? round2((applicable - unknownW) / applicable) : 0;
  if (Math.abs((item.certainty ?? 0) - certainty) > 0.011) {
    problems.push(`${key}: certainty=${item.certainty}，按六条判据重算是 ${certainty}`);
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
    problems.push(`${key}: grade=${item.grade}，按分数与地板重算是 ${expected}`);
  }
  return { debt: item.debt, grade: item.grade, certainty: item.certainty, partial: unknownW > 0 };
}

/** 离线校验：只读文件本身，不联网、不读租户、不调模型。 */
function verifyReceipt(receipt) {
  const problems = [];
  const warnings = [];
  if (!receipt || typeof receipt !== 'object') return { ok: false, problems: ['不是收据对象'], warnings, id: null };
  if (receipt.schema !== SCHEMA) problems.push(`schema=${receipt.schema}，期望 ${SCHEMA}`);

  const { receiptId, ...body } = receipt;
  const expectedId = 'r-' + sha256(stableStringify(body)).slice(0, 16);
  if (receiptId !== expectedId) {
    problems.push(`内容哈希对不上：文件写的是 ${receiptId}，重算是 ${expectedId}（文件被改过）`);
  }

  const items = Array.isArray(receipt.items) ? receipt.items : [];
  if (!items.length) problems.push('没有任何条目，收据无法成立');

  const legacyCount = items.filter((it) => it.edges?.decisions == null).length;
  items.forEach((it) => checkItem(it, problems));
  if (legacyCount) {
    warnings.push(`${legacyCount}/${items.length} 条没有记录边的可见性，可判性由 P2 判据 + 依据状态反推（早期收据）`);
  }
  const scoredCount = items.filter((it) => it.grade !== 'unknown').length;
  if (items.length && scoredCount === 0) {
    warnings.push('0 条计入：这张收据只证明"什么也没读到"，不构成任何关于项目的结论');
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
  if (result.debt !== expectDebt) problems.push(`项目 debt=${result.debt}，按条目重算是 ${expectDebt}`);
  if (result.grade !== g) problems.push(`项目 grade=${result.grade}，按条目重算是 ${g}`);
  if (Number(result.itemCount) !== items.length) problems.push(`itemCount=${result.itemCount}，文件里有 ${items.length} 条`);
  if (Number(result.countedCount) !== counted.length) problems.push(`countedCount=${result.countedCount}，按条目重算是 ${counted.length}`);
  if (Number(result.unknownCount) !== unknown) problems.push(`unknownCount=${result.unknownCount}，按条目重算是 ${unknown}`);
  if (Number(result.partialCount ?? 0) !== partialCount) problems.push(`partialCount=${result.partialCount}，按条目重算是 ${partialCount}`);

  const expectCertainty = counted.length ? round2(counted.reduce((s, it) => s + (Number(it.certainty) || 0), 0) / counted.length) : 0;
  if ((result.certainty ?? null) !== expectCertainty) {
    problems.push(`certainty=${result.certainty}，按条目重算是 ${expectCertainty}`);
  }

  const known = ['healthy', 'watch', 'at_risk', 'critical', 'unknown', 'partial'];
  if (!known.includes(result.grade)) warnings.push(`grade=${result.grade} 不在已公布的六个取值里`);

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
    reason: comparable ? null : `两份收据属于不同项目（${fromKey} vs ${toKey}），不能相减`,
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
  if (delta.comparable === false) failures.push(delta.reason);
  if (delta.newDebt > maxNew) failures.push(`新增带债条目 ${delta.newDebt} 条，上限 ${maxNew}`);
  if (delta.worsened > maxWorse) failures.push(`变差条目 ${delta.worsened} 条，上限 ${maxWorse}`);
  return { ok: failures.length === 0, failures, limits: { maxNew, maxWorse } };
}

module.exports = {
  SCHEMA,
  BANDS,
  band,
  rulerOf,
  buildReceipt,
  verifyReceipt,
  deltaOf,
  gate,
  sha256,
};