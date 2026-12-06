# ADR · 十九个决定的合并本

> 2026-12-05 减面：十九份短记录合成一份，正文未删改，只把各篇的二级标题降为三级，避免与章节标题抢层级。
> 单条引用用锚点：`docs/ADR.md#adr-0005`。

## ADR-0001 · Three-valued evidence


**Status**: accepted · **Date**: 2026-11-20

### Context

A Teamwork Graph query that returns nothing has at least four causes: there really is no mandate; the installation was never granted the object-level scope; the call hit the 20s budget; the page exists but cannot be parsed. A scoring product that collapses all four into "no mandate" will produce a wall of false red on someone else's site. One false red costs the trust that the whole product is asking for.

### Decision

Every edge (`decisions`, `goals`, `reviewTraces`) carries one of three states: `present`, `absent`, `unknown`.

- Only `absent` may trigger a finding.
- `unknown` always suppresses the finding and records *which* edge and *which* scope are missing.
- A bundle with zero known edges produces **no score at all**, and the UI says "Not known / no score" instead of "0 = clean".
- Project scans always print coverage (`known/total`) next to the number.

### Consequences

- The panel can look "empty" in under-authorized tenants. That is honest, and the reason is always stated.
- Every rule must be written so it can be suppressed by one edge; the rule layer cannot assume presence.
- `normalizeEdge` additionally downgrades a `present` edge with zero items to `unknown`, because a data source contradicting itself is not evidence.

### Rejected

- **Treat empty as absent.** Cheap, and wrong on exactly the tenants judges will test.
- **Show "0" with a footnote.** A number is read before a footnote; the score would be misread.

## ADR-0002 · Exactly two query shapes


**Status**: accepted · **Date**: 2026-11-20

### Context

The obvious implementation is "for each issue, fetch its provenance". For a 25-item project scan that is 25 round trips; Teamwork Graph is documented to abandon around 20 seconds, and the Rovo surface gives up around 1MB. A scan that fans out per item will time out exactly when the project is interesting.

### Decision

Only two shapes exist, and no others may be added:

- `provenance.bundle` — one issue, all edges, one round trip.
- `provenance.scan` — one project, up to 50 issues, all edges for all issues, one round trip.

The scan result is scored in memory. `listBundles` is capped at 50 (`MAX_SCAN`), deduplicated by issue key, and asserted by a test that counts query calls (`test/hardening.test.js`: "扫描只有一次往返").

### Consequences

- A scan is O(1) in round trips regardless of item count.
- Very large projects are truncated, not paginated. Truncation is visible because coverage is printed.
- The REST fallback cannot do this (Jira REST has no batch provenance), so it uses bounded concurrency (4) with per-item timeouts instead — also asserted.

### Rejected

- **Per-item fan-out.** Turns a 25-item project into 25 failures waiting to happen.
- **Background job that scans the whole site.** No permission story for it, no way for a reviewer to verify it in one session.

## ADR-0003 · The agent selects actions, it never computes


**Status**: accepted · **Date**: 2026-11-20

### Context

A Rovo agent could be given the scoring rules in its prompt and asked to reason about each finding. That reads as "smarter", and it makes the product unauditable: two runs over the same issue can disagree, and nothing in the UI explains why one said 28 and the other said 31.

### Decision

All scoring happens in the resolver, in pure functions with no I/O. The agent's prompt (`src/agent/prompt.md`) contains three actions and six hard rules; rule 1 is *never judge recency, never compute a score, never infer where the evidence is*. The agent picks an action, restates the result, and gives one next step.

The same four actions back the panel (via `@forge/resolver`), the Rovo agent, and the MCP tools — one contract, three surfaces.

### Consequences

- The agent cannot hallucinate a number; the worst it can do is mis-select an action.
- The prompt must forbid "probably / might" phrasing, because a plausible sentence is more damaging than "not available".
- Determinism becomes testable: a golden snapshot (`test/golden.json`) pins 5 fixtures × 3 lenses.

### Rejected

- **Rules in the prompt.** Irreproducible, unexplainable, and impossible to regression-test.

## ADR-0004 · Cache key includes the user, and no cache without one


**Status**: accepted · **Date**: 2026-11-20

### Context

The app queries Teamwork Graph with `asUser()`: the graph returns what *this* user can see. Two people looking at the same `KAN-3` may legitimately see different pages, different contributors, different goals. A process-level cache keyed on the issue alone therefore does not return stale data — it returns **another user's data**.

### Decision

- `createCache` refuses to build a key without a `userId`; the port then simply does not cache.
- The key is `[userId, source, issueKey, lens, asOf]`. Lens is included because weights and thresholds are per-lens, and the payload is already scored.
- Errors (`ok === false`) and `grade === 'unknown'` are never cached: one timeout must not poison the next 60 seconds.
- TTL is 60s, size-capped at 200 entries, LRU on write.
- `userId` is injected once, in the resolver, from `context.accountId` — not read from client payloads, so a caller cannot forge it.

### Consequences

- Cold cache on every new Forge function instance. That is acceptable: the purpose is "pressing Recompute twice does not hit the graph twice", not offline caching.
- Cache effectiveness is measurable in tests: hit/miss counters are exposed.

### Rejected

- **Cache without userId.** Fast, and a data leak.
- **Cache errors for a short TTL.** "Fast wrong" is worse than "slow right".

## ADR-0005 · No external model in the scoring path


**Status**: accepted · **Date**: 2026-11-20

### Context

LLM-based judgement would make "conflicting mandates" and "goal drift" look smarter, and would require sending customer content to a third party. The app's claim on the Marketplace is that it is read-only and sends nothing outside Atlassian. A single outbound call would falsify that claim — and `marketplace/check.js` verifies it mechanically across 16 source files.

### Decision

- Scoring is deterministic and local: 6 criteria over three-valued edges, integer weights, no similarity model beyond token-Jaccard for clustering page titles.
- The only "language" work — resolving a page title, phrasing a sentence — is templated per lens and per locale.
- `manifest.yml` requests no external fetch; the privacy policy states no outbound calls; a test-adjacent script (`marketplace/check.js`) scans the source tree for `fetch`/`axios`/`http` requires on every run.

### Consequences

- The "conflicting mandates" check is lexical, not semantic: two pages on the same topic with different owners and high title overlap. It will miss rephrased conflicts; that is declared, not hidden.
- Reviewers can reproduce every number offline with `node cli.js`.

## ADR-0006 · Read-only by default; the single write is idempotent and gated


**Status**: accepted · **Date**: 2026-11-20

### Context

The product's credibility depends on not being "yet another bot that edits Jira". At the same time, a finding that cannot leave a trace is a finding that dies in a screenshot. Both instincts are right; the resolution is ordering, not compromise.

### Decision

- v1 ships with **no write scope**. `write:jira-work` is present in the manifest only as a comment, and `marketplace/check.js` fails the build if a `write:*` scope appears.
- The one write — a confirmation trace stamped back onto the mandate page — is acceptance item 13, gated behind the first twelve, and implemented as:
  - single item only, never bulk;
  - content-addressed fingerprint (`dd-<8hex>`) posted as a comment, so re-running is a no-op rather than a duplicate;
  - refused with `E_WRITE_DENIED` when the installation lacks the scope, and the UI hides the button rather than failing on click.
- Teamwork Graph is read-only by nature; there is no path where a graph call mutates anything.

### Consequences

- Reviewers can install the app without granting any write permission, which removes the most common Marketplace-review objection.
- The demo must show the trace feature as a described next step, not as a working button. That is a deliberate presentation cost.

### Rejected

- **Ship write on day one.** Changes the review surface from "read-only analysis" to "app that modifies customer pages", for one feature.
- **Store the trace in app storage instead.** It would be invisible to the people who need it, and it contradicts ADR 0004's no-persistence posture.

## ADR-0007 · One port, degraded rather than dead


**Status**: accepted · **Date**: 2026-11-20

### Context

Two failure modes were live at once:

1. `buildPort` picked Teamwork Graph *or* Jira REST at startup, based on whether the install had any `read:graph:*` scope. On a tenant that has the graph client but not the page scope, every panel became a red box.
2. The same rule meant a transient graph error had the same outcome as a permanent permission gap.

For a four-minute demo on a reviewer's own site, "the app is red because your trial org doesn't have Graph Preview" is the single most likely way to lose.

### Decision

The evidence source is a **chain**, not a switch: `TWG → REST`. Three rules, each with its own test:

- When the primary answers usably, the fallback is never called — one tenant, one source of truth, no evidence mixing.
- Degrade only on *total* unavailability (threw, or returned zero known edges). A partial `unknown` is a legitimate three-valued result and stays right where it is.
- On degradation, every edge the fallback cannot prove is forced to `unknown` — even if the fallback claims otherwise — and the bundle carries `degraded: { from, to, reason }`. The panel prints it: `Coverage 2/3 · source rest · degraded twg→rest (E_SCOPE)`.

`goals` and `reviewTraces` are graph-only, so a REST-sourced score can never fire P4 or P6. That is not a bug being hidden; it is the number of criteria that can honestly be judged on that tenant, printed next to the score.

### Consequences

- Same engine, same weights, but the panel on a graph-less tenant reports 1/3 coverage and suppresses three criteria instead of inventing findings.
- Project scans inherit the same rule, capped at 50 items.
- The demo can be recorded on a free Jira site without Graph Preview and still show a working product — with the degradation visible.

### Rejected

- **Red box on missing scope.** Honest, and useless.
- **Merge sources per edge.** Two sources inside one bundle makes the number unexplainable, and unexplainable numbers are the thing this product exists to avoid.

## ADR-0008 · Graph access only through registered queries, and only as the user


**Status**: accepted · **Date**: 2026-11-20

### Context

Teamwork Graph is a GraphQL endpoint that runs Cypher. Two platform facts shape the integration:

- It is **user-scoped**: calls run as the current user (`asUser()`); there is no `asApp` variant, so the graph can never see more than the viewer can.
- For apps, the runtime sends **registered persisted queries** (`customQuery(queryKey, queryParams)`); raw Cypher text is not sent from the running app.

A local prototype that injects a fake `query()` function looks complete and proves nothing about either of those facts.

### Decision

- `src/ports/graph.client.js` calls `@forge/api`'s `requestTeamworkGraph` through `asUser()`, and sends only `customQuery` with a `queryKey` read from `MANDATE_QK_BUNDLE` / `MANDATE_QK_SCAN`.
- If those keys are absent, the client declares itself unavailable **without sending a request**, and the port chain degrades to Jira REST. A misconfiguration must not turn into a red panel or a wasted 20-second call.
- The GraphQL projection selects only stable fields (`__typename`, `id`, `title`, `webUrl`, `displayName`). The mapper tolerates missing fields and never fills a gap with a guess.
- Issue metadata (`summary`, `status`, `inProgressSince`) is hydrated from Jira REST for **single-item** panels only — never during a scan, which would reintroduce N+1.
- Rovo agent and MCP tools are real `action` modules, each with its own forgetting-free function handler (`src/agent/handlers.*`) that maps action payloads onto the same resolver actions. Identity comes from `context.accountId`, never from model-extracted payload.

### Consequences

- On a tenant without registered queries, the product still works (REST path) and says so.
- Registering the persisted queries is a deployment step, not a code change: two environment variables.
- Three entries (panel, agent, MCP) share one contract and cannot drift into three implementations.

### Rejected

- **Send raw Cypher from the app.** Platform disallows it; it would fail in production while passing every local test.
- **`asApp` graph reads.** Would let one user's score rest on documents they cannot open.

## ADR-0009 · The trace is read back, or it did not happen


**Status**: accepted · **Date**: 2026-11-20

### Context

`stampMandate` existed and passed its tests while being, in practice, decorative:

1. It posted a plain-text comment. Jira Cloud REST v3 requires the comment body to be **ADF**; a plain string is rejected with 400 on a real site and accepted by every fake client used in tests.
2. `getComments` mapped `{id, author, created}` and dropped `body`. Even a successful write could never be found again, so the idempotency check always missed and every click wrote another comment.
3. Nothing read the stamp back into the evidence. `lastConfirmAt` came from the graph only, so after a "successful" stamp the score did not move. A write that does not change the conclusion is not a write.
4. Every write failure was reported as `E_WRITE_DENIED`. A timeout told the user to go ask an admin for a permission they already had.

### Decision

A single loop, four steps, each with its own assertion:

- **Write** through exactly one module (`src/ports/write.jira.js`), which converts text → ADF and is the only file in `src/` allowed to contain a write verb. `marketplace/check.js` enforces that boundary.
- **Read back** immediately. If the fingerprint we just wrote is not visible, return `E_WRITE_UNVERIFIED` — never "ok, done". We do *not* retry the POST: a duplicate trace is worse than a missing one.
- **Fold into evidence** in `src/ports/confirm.js`: single-issue reads take `latestStampAt(comments)` and raise `lastConfirmAt` when it is later than what the graph reported. Scans never call it (50 items × comments = the N+1 this product exists to avoid).
- **Invalidate and recompute**: after a write the cache entries for that user + issue + project are dropped, the bundle is re-read, and the payload carries `debtBefore / debtAfter / delta`.

Identity is excluded from the fingerprint, not the confirmation: `fingerprintOf` no longer hashes `lastConfirmAt`, because the act of stamping changes it — hashing it would make the second click look like new evidence and write a second comment.

### Consequences

- `E_WRITE_UNVERIFIED` exists in both languages and in the UI copy table; the `copy` test fails if a code ships without a sentence.
- On a graph-less tenant the loop still works: comments come from Jira REST, which needs `read:jira-work` only.
- A stamp is auditable: actor, UTC timestamp, the fingerprint it reviewed, and the mandate page URLs. If the page changes again, `confirmed < decided` re-fires P2.
- With `write:jira-work` absent — the shipping default — the port is `null` at construction, `canWrite` is false, and the button never appears.

### Rejected

- **Best-effort write with no read-back.** It reports success on a permission error that returned 200 with an error body, which is exactly how Forge surfaces some tenant misconfigurations.
- **Retry the POST on timeout.** Turns an unknown outcome into a guaranteed duplicate.
- **Store the confirmation in app storage.** The claim must live where other people can see it, or it is not a confirmation.
- **Treat any comment as a confirmation.** Only our marker counts; otherwise a casual "looks fine" three years ago would silently clear the debt.

## ADR-0010 · A scan budget that is printed, not hidden


**Status**: accepted · **Date**: 2026-11-20

### Context

Project scans claim "one query, not fifty". That is true for Teamwork Graph, which can return a page of issues in one call. It was **not** true for the REST fallback: every item needed `GET /issue/{key}` plus `GET /issue/{key}/remotelink`. At `limit: 25` the fallback quietly issued 51 requests at concurrency 4 — the exact N+1 pattern the README criticises, hidden behind a number that looked modest.

On a trial tenant without Graph Preview — the most likely reviewer setup — that is also the path that runs. Rate limiting turns it into "everything is unknown", which reads as "the product does not work".

### Decision

The REST fallback has a hard budget of **8 items per load** (`REST_SCAN_CAP`), enforced at three points:

- the JQL search is asked for at most 8 (`maxResults`), not 25-then-slice;
- the map over ids is bounded by the same constant;
- the result array carries `scan: { source, requested, fetched, cap, capped, requestsPerItem }`.

That metadata travels through `aggregate()` → `compactProject()` → the panel, so the project page prints `only 8 of 25 requested scanned · REST caps at 8 per load · more work items exist than this page shows` on its own footer line under the score, not folded into the coverage sentence. `test/copy.test.js` fails if the page stops referencing that copy, because a string that only lives in `copy.json` discloses nothing. The number the user sees is the number we actually looked at — and the 30-item run quoted in the demo comes from the paged audit path (`npm run pack`), which is a different budget on the same engine.

TWG keeps `MAX_SCAN = 50`, because one graph call genuinely covers 50 items.

### Consequences

- Worst case on a REST-only tenant: 1 search + 8 × 2 requests = 17, bounded and predictable, instead of 51 and unpredictable.
- A project page on that tenant ranks the most recently updated 8 items. That is a real limitation, and it is on screen rather than in a footnote.
- The chain propagates the budget through degradation (`scan.degraded = true`), so "8 of 25" and "degraded twg→rest" appear together — one sentence, not two competing disclaimers.
- `ports.test.js` asserts the cap at the JQL layer (20 ids in, `limit === 8` out) so a future refactor cannot silently restore the N+1.

### Rejected

- **Keep 25 and accept the latency.** 51 requests at 4s timeout with 4-way concurrency is a 52-second worst case; a reviewer will close the tab before it finishes.
- **Silently cap without disclosure.** A project score computed on 8 of 25 items, presented as the project's score, is the same class of dishonesty the three-valued evidence model exists to prevent.
- **Batch endpoint.** Jira has no bulk remote-links API; pretending one exists would be a plan, not an implementation.

## ADR-0011 · Two concurrent readers, one query — and no resurrection after a write


**Status**: accepted · **Date**: 2026-11-20

### Context

The panel and the Rovo agent can open the same issue within the same second. Each Forge function
instance keeps its own cache, and the cache only helps **after** a result returns; between "cache
miss" and "result cached" there is a window where both callers hit Teamwork Graph. A single bundle
has an 8-second timeout and a scan has 20 seconds, so duplicate requests are not a bandwidth
problem — they push both callers toward the timeout line.

Separately, a worse ordering bug exists around writes. Where an installation has enabled the
optional write scope, a stamp invalidates that user's entries for the issue. But a read that
departed **before** the stamp can return **after** it, carrying the pre-stamp world, and write it
back into the cache:

```
T0  panel starts reading KAN-3 (cache miss → graph)
T1  user stamps a review → comment posted → cache invalidated
T2  the T0 read returns, still "nobody confirmed"
T3  it writes that result into the cache — the score bounces back for 60 seconds
```

The user's experience at T3 is "I recorded the review and the number didn't move." That is worse
than having no button.

### Decision

Two rules in `src/io/cache.js`, applied identically in all three ports (`evidence.twg.getBundle`,
`evidence.twg.listBundles`, `evidence.rest.getBundle`):

1. **Single-flight.** `cache.single(key, loader)` shares one in-flight promise per key. The first
   caller executes; the rest await it. A rejected loader is removed immediately, so failures do not
   stick.
2. **Epoch refusal.** A read captures `token = cache.epoch()` on departure. `dropWhere()` always
   increments the epoch. `set(key, value, token)` refuses to write when `token !== epoch`. `dropWhere`
   also removes matching in-flight entries so the next call does not join a promise that is already
   doomed.

Each port follows the same shape — cache lookup, capture token, `build()`, `set(ck, value, token)`,
`cache.single(ck, build)` — so there is no second caching path to audit.

### Consequences

- Two surfaces opening the same item now produce one graph call, not two.
- A stamp cannot be undone by a slower request. The number stays at `debtAfter`.
- Any invalidation invalidates **all** in-flight reads, not just the affected key. That is the
  intended semantics: "from this moment, reads that departed earlier do not count."
- `test/cache.test.js` pins both rules: five concurrent reads execute the loader once; a failure
  retries; a stale token is refused; a current token still writes.

### Rejected

- **Rely on the cache alone.** It cannot see the window before the first result is stored, which is
  exactly the window two surfaces collide in.
- **A lock.** Locks serialise work that is already independent (different issues, different users).
  Single-flight is per key and disappears as soon as the promise settles.
- **Cache the write result instead of invalidating.** The write path deliberately re-reads to prove
  the comment is visible (`E_WRITE_UNVERIFIED` otherwise); caching that proof would defeat its purpose.
- **A distributed cache shared across instances.** Forge does not provide one for this app, and
  claiming otherwise in the README would be the kind of statement this project avoids. Duplicate
  requests across instances remain possible and are documented in the risk table.

## ADR-0012 · The score must be divisible


**Status**: accepted · **Date**: 2026-11-20

### Context

The panel shows `28`. It also shows two findings: P2 (20) and P6 (8). The obvious next question is
"why not 40 — what happened to the other four criteria?"

Before this change there was no answer on screen. The payload carried `flags` (what hit) and
`suppressed` (what was unknown), but nothing said "P1 was evaluated and found clear". A user could
not distinguish three very different states:

- this criterion was checked and does not apply (`clear`),
- this criterion could not be checked because an edge is missing (`unknown`),
- this criterion hit (`hit`).

Collapsing `clear` into silence is survivable. Collapsing `unknown` into silence is the exact sin
the product is built to avoid, and a score with no breakdown lets both sins happen invisibly.

### Decision

`evaluate()` returns a fourth value, `criteria`, one row per primitive:

| field | meaning |
|---|---|
| `p` | primitive id (P1–P6) |
| `w` | weight in the active lens |
| `state` | `hit` / `clear` / `unknown` |
| `label` | criterion name in the requested language |
| `why` | only for `unknown`: which edge is missing |

The panel renders these six rows inside a `<details>` block, collapsed by default, headed
"How this number is made". `hit` rows show `+w` in the alert colour; the rest show `0` and are
dimmed. The CLI prints the same information on one line.

The invariant is asserted, not documented: `hit` weights must sum to `debt`, `unknown` must match
the suppressed list exactly, and `hit` must match `flags` exactly.

### Consequences

- A reviewer can verify `28 = 20 + 8` without leaving the panel.
- "Why is this 0 and not flagged?" now has two distinct answers on screen (`clear` vs `unknown`).
- Every issue payload grows by roughly 300 bytes; the fixture maximum is 2KB against a 200KB budget.
- The bench cost rose from ~35ms to ~40ms for 1500 scores. Accepted: an auditable score is worth 5ms.
- The agent prompt must never invent a breakdown: `criteria` is the only authorised source for
  "why this number".

### Rejected

- **Only show the top finding.** It makes the number unexplainable, which is fine for a dashboard and
  fatal for a metric someone is expected to defend in a review.
- **Show the table expanded by default.** It competes with the one action the panel exists to deliver.
  Collapsed keeps the reading order: heaviest finding → next step → proof.
- **Show only the suppressed criteria.** That explains the gap but not the zeros; users still cannot
  tell "checked, fine" from "never checked".

## ADR-0013 · The ceiling is 71, and the label says 0–100


**Status**: accepted · **Date**: 2026-11-20

### Context

Decision Debt is described as a 0–100 index. Six weights in the software lens sum to 96, so the naive
reading is "96 is the maximum, we just never quite reach 100."

That reading is wrong, and wrong in a way a reviewer can disprove in thirty seconds.

P1 fires only when **both** the decision edge and the goal edge are absent — nothing records why the
work exists. P2, P3, P5 and P6 all require the decision edge to be **present**. P4 requires the goal
edge to be present. So the moment P1 fires, every other primitive is structurally unable to fire.
Conversely, if the decision edge is present, P1 is impossible.

The reachable maximum in the software lens is therefore `max(P1, P2+P3+P4+P5+P6) = max(25, 71) = 71`,
not 96 and certainly not 100. Launch reaches 72, portfolio 73.

### Decision

Keep the score as the weighted sum (no renormalisation), and make the ceiling a first-class, tested
property:

- `ceiling(profile)` computes `max(w.P1, Σ w.P2..P6)` and is exported from `score.js`.
- `test/property.test.js` generates 200 deterministic random bundles per lens and asserts that no
  score ever exceeds that ceiling.
- The UI continues to print the number, not the ceiling. The README states the index is bounded and
  that its top is structural.

Renormalising to 100 was rejected because every threshold (`healthy ≤ 15`, `watch ≤ 35`,
`at_risk ≤ 60`) and every golden fixture is calibrated on the raw sum; rescaling would silently move
KAN-3 from 28 to 39 and invalidate the lens comparison.

### Consequences

- "0–100" is an upper bound, not a target. The number that appears on screen is never a percentage
  of some imagined total; it is a sum of named weights, and the breakdown shows each term.
- A reviewer who asks "can this ever be 100?" gets a precise answer with a witness: P1 excludes five
  other rules, so the top of the scale is 71 in software delivery.
- The ceiling is per lens, which is correct: portfolio weights put 26 on P4, so its ceiling differs.
- Any future weight edit automatically re-derives the ceiling; the property test fails if someone
  adds a weight that makes the invariant false.

### Rejected

- **Scale to 100.** Changes every threshold and every golden fixture for cosmetic neatness.
- **Print the ceiling in the panel.** It is a curiosity, not a decision input. The one number that
  matters is the user's own score and its six rows.
- **Drop P1 to keep the six weights summing to something tidy.** P1 is the absence of any mandate —
  the clearest failure state the product has. Renumbering the metric around arithmetic tidiness
  would be backwards.

## ADR-0014 · Read access is not gated on the scope list


**Status**: accepted · **Date**: 2026-11-20

### Context

A new cross-surface test asked one question — does the same issue score the same from all four
entrances? It did not.

Panel and resolver context carry `scopes: [...]`. Rovo action and MCP contexts are not guaranteed to
carry it. `createRestPort` used the list as a capability switch:

```js
const canReadLinks = scopes.includes('read:jira-work');
```

So on the same issue, with the same permissions in reality, the panel got `P2 clear` and the agent got
`P2 unknown`. Debt 0/healthy versus `unknown` — same data, two verdicts, one of them wrong.

Worse, the guess was in the *safe* direction only by accident: it assumed "no scope list means no
scope", which is not what an empty metadata field means. The platform is the authority on permissions;
an unprivileged call fails with 403, which we already classify as `E_SCOPE`.

### Decision

The REST read port no longer consults `scopes`:

```js
const canReadLinks = typeof client?.getIssueLinks === 'function';
```

- If the client can express the call, we make it.
- If the platform denies it, the exception is classified and the edge becomes `unknown` — the same
  outcome the old gate produced, one request later.
- `write:jira-work` keeps its gate, because a write is not a probe: we will not POST and see.

### Consequences

- All four surfaces agree on a given issue (asserted in `test/surface.test.js`).
- A reviewer's site without `read:jira-work` costs one extra denied request per bundle instead of
  silently degrading everything. An honest 403 is cheaper than a silent "no evidence".
- Scope metadata is now used only to decide what we are allowed to *write*, which is the only place a
  pre-flight check is actually worth the risk of being wrong.

### Rejected

- **Require every surface to pass `scopes`.** The Rovo/MCP context shape is not ours to define, and a
  missing field would keep producing two different scores.
- **Default `canReadLinks` to true only when scopes are absent.** Two branches, both guessing, and the
  panel path (the one with real scopes) would never exercise the other one.
- **Gate writes the same way.** A denied write is a user-visible failure and a comment someone may
  read; there the pre-flight check stays.

## ADR-0015 · One scan row is one work item


**Status**: accepted · **Date**: 2026-11-20

### Context

The graph client's scan path mapped the wrong thing. `customQuery` returns a list of **edge nodes**;
for a project scan each edge node is one work item row, carrying three columns (`decisions`,
`goals`, `reviewTraces`). The old code flattened all columns across all rows, took the first
`decisions` column, and then emitted one bundle **per decision page**:

```js
return { issues: mapped.decisions.map((d) => ({ issue: d, decisions: [], goals: [], reviewTraces: [] })) };
```

On a tenant with a registered scan query that is worse than a wrong number: every emitted bundle had
three empty edges, so every work item would be scored as "no mandate" (P1) or as fully unknown —
depending on whether emptiness was read as `absent` or `unknown`. It also meant the row count was the
number of linked pages, not the number of issues.

The path is dormant unless `MANDATE_QK_SCAN` is configured, which is why the test suite had not
caught it: without the key, the port throws `E_SCOPE` and the chain falls back to REST.

### Decision

Mapping is row-first:

- `mapRow(edgeNode)` reads one edge node's columns into `{issue, decisions, goals, reviewTraces}`.
- Each edge column becomes `{state, items, reason}`:
  - column present with nodes → `present`
  - column present and empty → `absent` (we looked, there is none)
  - column missing or null → `unknown` with `reason: 'column-empty'` (we did not get an answer)
- `mapRows(payload)` returns one row per edge node and drops rows with no issue key at all, rather
  than inventing a work item out of a page.
- The bundle path uses the same `mapRow` on the single edge node, so the two shapes cannot drift.

### Consequences

- A scan of 25 items returns at most 25 bundles, each with its own three edges.
- "Present but empty" and "never returned" are distinguishable, which is the whole premise of the
  three-valued evidence model; the mapper now preserves that distinction instead of flattening both
  into an empty array.
- Missing a work item is visible as a shorter list, not as a fabricated one.

### Rejected

- **Keep flattening and tag the shape.** The consumer (`toBundle`) needs per-item edges; a flat
  column bag cannot supply them without a second pass that would be as wrong, only later.
- **Treat an empty column as `absent`.** It would convert a query that forgot a column into a page
  full of confident findings — the exact failure the product exists to prevent.
- **Skip rows without an issue key silently and pad the list.** The list is the evidence; padding it
  would misrepresent the scan budget.

## ADR-0016 · Missing fields are `unknown`, never `clear`


**Status**: accepted · **Date**: 2026-11-20

### Context

The engine already models an edge as `present / absent / unknown`, and every rule declares which
edges it needs. But a rule can also need a **field inside a present edge**, and that was unguarded:

| rule | field it silently assumed | default when absent | conclusion it produced |
|---|---|---|---|
| P2 | `decisions[].updated` | `null` → `test` returns `false` | "change not propagated: no" |
| P3 | `decisions[].owner` | `null` → `ownerSet` size 0 | "no conflicting mandates" |
| P4 | `goals[].status` | `'unknown'` → `isEnded` false | "no goal drift" |
| P5 | issue `reopenedCount` | `0`, hard-coded by the REST shaper | "never re-opened" |
| P6 | `decisions[].contributors`, `reviewTraces[].pageId/actorId` | `[]`/`''` → count 0 | "single author, no review" |

Every one of these is a **false clear** — and a false clear is worse than a false hit, because it
reads as "we checked and it's fine". On the REST port this was live: linked pages never carry an
`updated` timestamp, so P2 would report `clear` for every degraded item. On the graph port it was
latent: the mapper dropped `updated`/`owner`/`contributors` even when the registered Cypher
returned them.

### Decision

Rules may declare `gaps(bundle)`: fields the rule needs that the evidence did not supply. `evaluate`
runs it after the edge check and before `test`:

- any gap → criterion `unknown`, `skipped.reason = "insufficient:<names>"`;
- the criterion carries `why`, so the panel can say **which field** was missing, not just "unknown";
- `normalizeDecision` records `contributorsKnown` and `normalizeBundle` records `reopenedKnown`, because
  "a list that is empty" and "a list that never arrived" are different facts;
- the graph mapper now passes through `updated`, `owner`, `contributors`, `pageId`, `actorId` when
  the query returns them, and leaves them null when it does not.

### Consequences

- On a REST-only install, P2/P3/P4/P6 are `unknown` rather than `clear`. The degradation story
  ("REST can prove the link, not the timestamp") is now literally true in the numbers, not only in
  the prose.
- A project scan over graph rows that do not project `updated` reports partial rows, which the UI
  marks `†` and, below half the weight, refuses to label `healthy/watch/at-risk`.
- Existing goldens do not move: all five fixtures carry complete fields, which is the point of
  fixtures.

### Rejected

- **Threshold heuristics** ("assume `updated` = issue `updated`"). It would turn an issue edit into
  evidence of a page edit — a fabricated timestamp in the exact place the product claims precision.
- **Treat gaps as `absent`.** That is the failure this ADR exists to prevent.
- **Refuse to score the whole item on any gap.** Then a single missing field would blank a page that
  is otherwise fully evidenced; `unknown` per criterion keeps the rest of the score informative.

## ADR-0017 · 看不见主判据时，不出等级


日期：2026-11-20
状态：已采纳（替换 `aggregate` 原来"三条边齐全即可计入分母"的规则）

### 背景

项目页原先把"三条必需边都可知"当作可计入分母的条件：

```js
const counted = items.filter((i) => i.coverage.known === i.coverage.total);
```

这三条边是 `decisions` / `goals` / `reviewTraces`，都不包含 issue 自身的
`updated` / `inProgressSince`。而 P2（变更未传导）恰恰要拿"依据页最后改动时间"
和"执行开始时间 + 观测时间"比先后。结果是：

- 扫描回来、还没有 issue 元数据时，`coverage` 是 3/3；
- 条目照样计入分母，`debt=0`，项目页给出 **8 / healthy**。

数据越缺，看板越干净。这和产品存在的理由正好相反。

### 决定

1. `summarize` 增加三个字段：`certainty`（已判权重/应判权重）、`partial`、`unknownWeight`。
2. **P2 是主判据**：当依据边存在、而 P2 判为 `unknown` 时，该条 `grade` 直接 `unknown`，
   不论其余判据多干净。理由：P2 是"这项工作的授权今天是否还成立"的唯一直接证据，
   它看不见时，任何"健康"结论都是无根据的。
3. `aggregate` 只把 `grade !== 'unknown'` 的条目计入分母；覆盖不足一半时
   项目级 `debt = null`、`grade = 'unknown'`（界面印 `–` / `NO SCORE`），
   并输出 `certainty` 与 `partialCount` 供界面披露。
4. 界面同一条线：项目级 `certainty < 0.5` 时等级位写 `PARTIAL`（中文"判据不足"），
   不写 healthy/watch；单条行早在 01 呈现契约第 11 条已有同样规则，这次把项目级补齐。

### 代价

- `aggregate.debt` 可能是 `null`，调用方必须处理（`compactProject` 透传，UI 印破折号）。
- 项目页在没有批量补水时会显示"不出分"，看起来"更糟"——这是刻意的：
  看不见就说看不见，而不是给一个偏低但好看的数。

### 验证

- `test/data-inbox.test.js`：`inbox/project` 断言补水前 `countedCount=1 / grade=unknown / debt=null`，
  一次批量补水后 `5/5 · 16 · watch · certainty 0.90`。
- `test/golden.test.js` 与五份 golden 未受影响（fixture 里 P2 均可知，KAN-11 本就六条全 unknown）。
- 浏览器复核：`?sample=projectrest` 头部从 `11 健康` 变为 `11 判据不足`，
   The English build renders `11 PARTIAL`; the screenshots were rendered locally from the harness and are not kept in the repository.

## ADR-0018 · 项目页补水用一条 JQL，不做 N+1


日期：2026-11-20
状态：已采纳

### 背景

项目页扫描拿到的是证据链，issue 的 `summary / status / created / updated /
statuscategorychangedate` 通常不在扫描选择集里。没有这些字段，P2 一律 `unknown`，
按 ADR 0017 整页就"不出分"——项目页作为四个入口之一等于废掉。

最直接的补法是逐条 `getIssue(key)`：8 到 50 条就是 8 到 50 次往返。
这正是本产品在文档里反复点名禁止的 N+1，也会让项目页在真实站点上超时。

### 决定

1. `jira.client` 新增 `getIssues(keys)`：一条
   `GET /rest/api/3/search?jql=key in (A,B,…)`，`maxResults = keys.length`，
   字段与单条 `getIssue` 完全一致（两条路径不能喂出不同形状）。
2. 入参做两件事：按 `^[A-Za-z][A-Za-z0-9_]*-\d+$` 过滤（JQL 是拼字符串，
   不能把调用方给的值原样塞进去），去重后**最多 50 个**。
3. `hydrate.js` 新增 `hydrateBundles(bundles, jira, {timeoutMs, max})`：
   只补空字段，图给的值优先；失败时统一记 `metaError=E_PARTIAL` 并保留缺口，
   **绝不退回逐条补水**。
4. `src/index.js` 的 `listBundles` 在端口返回后调用一次 `hydrateBundles`，
   并把端口挂在数组上的 `scan` 预算信息原样带出（预览与披露都依赖它）。

### 为什么不是"扫描查询里直接选这些字段"

能选就该在查询里选。但 TWG 的持久化查询选择集要真站点 schema 点头，
而项目页不能等这件事验证完才能用；批量 REST 是这次就能验证、且成本 O(1) 的路径。
等 extended 选择集在真站点通过后，这一层可以去掉，接口不变。

### 代价与边界

- 多一次 REST 往返（不是 N 次），4–6 秒超时，失败只降级不报红。
- 只补展示与判据需要的字段，不碰评论、不碰 changelog——后者才是真正的 N+1。
- P5（重开次数）仍然拿不到，所以项目页分数带 `†` 与 `certainty`（ADR 0017）。

### 验证

`test/hydrate-batch.test.js`（5 条）：

1. 5 条只打 1 次批量接口，单条接口调用次数必须为 0；
2. 图已经给出的 `status/summary` 不被覆盖，空字段才补；
3. 批量失败后 `metaError=E_PARTIAL`、`asOf` 仍为 `null`（不许填今天），且不退化成 N 次；
4. `getIssues` 的 JQL 去掉单引号、最多 50 个 key；
5. 没有合法 key 时不发请求。

集成断言：`test/data-inbox.test.js` 的 `inbox/project`——扫描 5 条 + 一次补水，
项目页从 `debt=null / counted 1` 变成 `16 / watch / 5 counted / certainty 0.90`。

## ADR-0019 · 选择集被 schema 拒绝时退 basic，但 403 不退


日期：2026-11-20
状态：已采纳

### 背景

`buildGql(fields)` 有两套选择集：

- `basic`：`id / data.title / webUrl` —— 任何 schema 版本都有的最小集；
- `extended`：再加 `lastModified / author / contributors`、`Goal.status`、issue 的
  `created / updated / statusCategoryChangedAt`。

extended 是 P2/P6/P4 能出结论的前提，但它依赖字段存在。数据包
（`graph/05-column-gap.md` G1）明确写了这一点，而默认打开未验证的选择集，
风险会落在评委的第一次点击上。

### 决定

1. 默认 `basic`；`MANDATE_GRAPH_FIELDS=extended` 显式打开。
2. extended 第一次被 **schema** 拒绝（`Cannot query field` / `GRAPHQL_VALIDATION_FAILED` /
   `400`）时，同一函数实例内退 `basic` 重试一次，并在结果上带
   `fields: "basic"`、`fieldsFallback: true`。
3. **403 / `E_SCOPE` 一律不重试**：少取几个字段不能让没权限变成有权限，
   退选择集只会把一条明确的授权错误变成一条模糊的"数据不足"。
4. `basic` 自己失败不重试（没有更低的选择集可退）。

### 代价

- 退回后 P2/P6/P4 会重新变成 `unknown`（这正是 basic 的事实），分数带 `†`，
  按 ADR 0017 的规则可能不出等级。这是对的：宁可说"我看不见"，也不拿残字段凑结论。
- `fieldsFallback` 目前透在端口结果上，还没有单独的错误码文案；界面通过 `unknownPrims`
  已经能说清"哪条判据没判"，暂不新增文案。

### 验证

`test/graph-fields.test.js`（3 条）：extended→basic 的第二次调用必须不含 `lastModified`；
403 只发一次；basic 失败不重试。