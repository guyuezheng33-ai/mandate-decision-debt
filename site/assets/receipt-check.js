/**
 * Browser-side receipt verifier.
 *
 * This file is the same arithmetic as src/engine/receipt.js, rewritten to run in a
 * page with no network access. It exists so a reader does not have to trust the
 * repository, the terminal, or us: open site/receipt.html, and the file verifies
 * itself in the browser before you scroll.
 *
 * It is NOT a second implementation of the rules. test/site-receipt.test.js loads
 * this module and the engine together on the same two real receipts and asserts
 * they produce the same id and the same verdict. If they ever drift, the suite
 * fails instead of the page quietly disagreeing with the CLI.
 *
 * What it does not do: it does not contact Jira, so it cannot tell you the records
 * exist. It tells you the numbers follow from the evidence listed in the file and
 * that the file has not been edited since it was written.
 */

export const SCHEMA = 'mandate.receipt/1';
export const BANDS = { healthy: 15, watch: 35, at_risk: 60 };
export const ORDER = { healthy: 0, watch: 1, at_risk: 2, critical: 3 };

/** Key-sorted serialisation: same input, same bytes, wherever it runs. */
export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

const HEX = '0123456789abcdef';

function toHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += HEX[bytes[i] >> 4] + HEX[bytes[i] & 15];
  }
  return out;
}

/** SHA-256 over UTF-8. Web Crypto is available in every current browser and in Node 20+. */
export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return toHex(new Uint8Array(digest));
}

export function band(debt) {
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

/** The id a receipt would have if its body is unchanged: "r-" + first 16 hex of sha256. */
export async function receiptIdOf(receipt) {
  const { receiptId, ...body } = receipt;
  return `r-${(await sha256Hex(stableStringify(body))).slice(0, 16)}`;
}

/** One item, re-derived. Returns null when the item agrees, or a sentence saying why it does not. */
function checkItem(item) {
  const weights = (item.flags || []).reduce((s, f) => s + (Number(f.w) || 0), 0);
  const debt = Math.max(0, Math.min(100, Math.round(weights)));
  if (debt !== item.debt) return `debt ${item.debt} but the listed criteria add up to ${debt}`;

  const criteria = item.criteria || [];
  const applicable = criteria.reduce((s, c) => s + (Number(c.w) || 0), 0);
  const unknownW = criteria.reduce((s, c) => s + (c.state === 'unknown' ? Number(c.w) || 0 : 0), 0);
  const certainty = applicable ? round2((applicable - unknownW) / applicable) : 0;
  if (Math.abs((item.certainty ?? 0) - certainty) > 0.011) {
    return `certainty ${item.certainty} but the six criteria re-derive ${certainty}`;
  }

  const unknowable = (item.coverage?.known ?? 0) === 0;
  const legacy = item.edges?.decisions == null;
  const heroUnknown = legacy
    ? item.authority?.state === 'present' && criteria.some((c) => c.p === 'P2' && c.state === 'unknown')
    : item.edges.decisions === 'present' && criteria.some((c) => c.p === 'P2' && c.state === 'unknown');
  const severe = (item.flags || []).some((f) => f.s && f.s !== 'low');
  let expected = unknowable || heroUnknown ? 'unknown' : severe ? maxGrade(band(item.debt), 'watch') : band(item.debt);
  const verdict = item.authority?.verdict;
  if (expected !== 'unknown' && (verdict === 'missing' || verdict === 'stale')) expected = maxGrade(expected, 'watch');
  if (expected !== item.grade) return `grade ${item.grade} but the score and the three floors re-derive ${expected}`;
  return null;
}

/**
 * Verify a receipt object.
 * `checks` is what the page renders; `problems` is the same list flattened, so the
 * terminal (`npm run receipt -- verify`) and this page can be compared word for word.
 */
export async function verifyReceipt(receipt) {
  const problems = [];
  const warnings = [];
  const checks = [];
  const items = Array.isArray(receipt?.items) ? receipt.items : [];

  const schemaOk = receipt?.schema === SCHEMA;
  if (!schemaOk) problems.push(`schema is ${receipt?.schema ?? '(missing)'}, expected ${SCHEMA}`);
  checks.push({
    label: 'Schema',
    ok: schemaOk,
    detail: schemaOk ? SCHEMA : `expected ${SCHEMA}`,
  });

  const expectedId = receipt?.receiptId ? await receiptIdOf(receipt) : null;
  const hashOk = expectedId !== null && receipt.receiptId === expectedId;
  if (!hashOk) {
    problems.push(
      `content hash does not match: the file says ${receipt?.receiptId ?? '(missing)'}, re-deriving gives ${expectedId} — the file has been edited`,
    );
  }
  checks.push({
    label: 'Content hash',
    ok: hashOk,
    detail: hashOk
      ? `${receipt.receiptId} re-derived from the body`
      : `file says ${receipt?.receiptId ?? '(missing)'}, re-derived ${expectedId ?? '(none)'}`,
  });

  const itemProblems = [];
  items.forEach((it) => {
    const why = checkItem(it);
    if (why) itemProblems.push(`${it.key}: ${why}`);
  });
  if (!items.length) itemProblems.push('no items: a receipt with no items cannot stand');
  problems.push(...itemProblems);
  checks.push({
    label: `Items re-derived (${items.length})`,
    ok: itemProblems.length === 0,
    detail: itemProblems.length === 0
      ? items.length
        ? `debt from its own weights, certainty from its six criteria, grade from the bands plus three floors — all ${items.length} agree`
        : 'no items'
      : `${itemProblems.length} disagreement(s) — ${itemProblems[0]}`,
  });

  const counted = items.filter((it) => it.grade !== 'unknown');
  const unknown = items.length - counted.length;
  const enough = items.length > 0 && counted.length / items.length >= 0.5;
  const avg = counted.length ? Math.round(counted.reduce((s, it) => s + (Number(it.debt) || 0), 0) / counted.length) : 0;
  const severeCount = counted.filter((it) => (it.flags || []).some((f) => f.s && f.s !== 'low')).length;
  const flagged = counted.filter((it) => (it.flags || []).length > 0);
  const flaggedShare = counted.length ? flagged.length / counted.length : 0;
  const partialCount = counted.filter((it) => it.partial).length;

  let grade = enough ? band(avg) : 'unknown';
  if (enough && severeCount > 0) grade = maxGrade(grade, 'watch');
  if (enough && flaggedShare >= 0.6 && avg >= 25) grade = maxGrade(grade, 'at_risk');
  if (enough && grade === 'healthy' && (unknown > 0 || partialCount > 0)) grade = 'partial';

  const result = receipt?.result || {};
  const expectDebt = enough ? avg : null;
  const projectProblems = [];
  if (result.debt !== expectDebt) projectProblems.push(`debt ${result.debt}, re-derived ${expectDebt}`);
  if (result.grade !== grade) projectProblems.push(`grade ${result.grade}, re-derived ${grade}`);
  if (Number(result.itemCount) !== items.length) projectProblems.push(`itemCount ${result.itemCount}, file holds ${items.length}`);
  if (Number(result.countedCount) !== counted.length) projectProblems.push(`countedCount ${result.countedCount}, re-derived ${counted.length}`);
  if (Number(result.unknownCount) !== unknown) projectProblems.push(`unknownCount ${result.unknownCount}, re-derived ${unknown}`);
  if (Number(result.partialCount ?? 0) !== partialCount) projectProblems.push(`partialCount ${result.partialCount}, re-derived ${partialCount}`);

  const expectCertainty = counted.length
    ? round2(counted.reduce((s, it) => s + (Number(it.certainty) || 0), 0) / counted.length)
    : 0;
  if ((result.certainty ?? null) !== expectCertainty) {
    projectProblems.push(`certainty ${result.certainty}, re-derived ${expectCertainty}`);
  }
  problems.push(...projectProblems.map((p) => `project: ${p}`));
  checks.push({
    label: 'Project totals',
    ok: projectProblems.length === 0,
    detail: projectProblems.length === 0
      ? `debt ${result.debt ?? 'null'} · grade ${result.grade} · ${counted.length}/${items.length} scored · certainty ${result.certainty}`
      : projectProblems.join('; '),
  });

  const legacyCount = items.filter((it) => it.edges?.decisions == null).length;
  if (legacyCount) {
    warnings.push(`${legacyCount}/${items.length} items do not record edge visibility; sortability is re-derived from the P2 criterion plus authority state (early receipt)`);
  }
  if (items.length && counted.length === 0) {
    warnings.push('zero items scored: this receipt only proves that nothing could be read. It says nothing about the project.');
  }
  const known = ['healthy', 'watch', 'at_risk', 'critical', 'unknown', 'partial'];
  if (!known.includes(result.grade)) warnings.push(`grade ${result.grade} is not one of the six published values`);

  checks.push({
    label: 'Receipt id',
    ok: hashOk,
    detail: `${receipt?.receiptId ?? '(missing)'} · written ${receipt?.at ?? '(no date)'}`,
  });

  return {
    ok: problems.length === 0,
    id: receipt?.receiptId ?? null,
    checks,
    problems,
    warnings,
    summary: {
      projectKey: receipt?.projectKey ?? null,
      profile: receipt?.profile ?? null,
      at: receipt?.at ?? null,
      debt: result.debt ?? null,
      grade: result.grade ?? null,
      counted: counted.length,
      unknown,
      items: items.length,
      certainty: result.certainty ?? null,
    },
    perItem: items.map((it) => ({
      key: it.key,
      debt: it.debt,
      grade: it.grade,
      certainty: it.certainty,
      why: checkItem(it),
    })),
  };
}