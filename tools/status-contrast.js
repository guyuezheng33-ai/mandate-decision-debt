'use strict';

/**
 * Status-report vs authority-audit contrast, computed from the live audit run.
 *
 * This is not a claim about all Jira sites and not an impact measurement. It is a
 * deterministic reading of one saved live run: a status report would show these items
 * with ordinary workflow states, while the authority audit reports the recorded mandate
 * is absent/stale/unreadable. Every number is recomputed from the JSON, not hand-copied.
 */
const fs = require('node:fs');
const path = require('node:path');

const RUN = path.join(__dirname, '..', 'runs', 'real-audit-mobl-30.json');

function contrast(run) {
  const items = (run && run.aggregate && run.aggregate.items) || [];
  if (!items.length) throw new Error('live audit run has no aggregate.items');

  const statuses = {};
  const verdicts = {};
  let missingWithStatus = 0;
  let staleWithStatus = 0;
  for (const it of items) {
    const st = it.status || '(none)';
    statuses[st] = (statuses[st] || 0) + 1;
    const v = (it.authority && it.authority.verdict) || 'unknown';
    verdicts[v] = (verdicts[v] || 0) + 1;
    if (v === 'missing' && st !== '(none)') missingWithStatus += 1;
    if (v === 'stale' && st !== '(none)') staleWithStatus += 1;
  }

  return {
    site: run.site,
    project: run.project,
    generatedAt: run.generatedAt,
    itemCount: items.length,
    statuses,
    verdicts,
    missingWithStatus,
    staleWithStatus,
    claim: 'A status report shows workflow state; Mandate reports whether the recorded authority still holds.',
  };
}

function main() {
  const run = JSON.parse(fs.readFileSync(RUN, 'utf8'));
  const c = contrast(run);
  console.log(`live audit: ${c.site} / ${c.project} · ${c.itemCount} items · ${c.generatedAt}`);
  console.log('workflow statuses:', JSON.stringify(c.statuses));
  console.log('authority verdicts:', JSON.stringify(c.verdicts));
  console.log(`items with a workflow status but NO authority record: ${c.missingWithStatus}`);
  console.log(`items with a workflow status but STALE authority: ${c.staleWithStatus}`);
  console.log(c.claim);
  if (c.missingWithStatus === 0 && c.staleWithStatus === 0) {
    console.error('contrast has no signal — live run does not demonstrate the gap');
    process.exit(1);
  }
}

if (require.main === module) main();
module.exports = { contrast };
