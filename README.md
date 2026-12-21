# Mandate · Handover Pack

**Site** [guyuezheng33-ai.github.io/mandate-decision-debt](https://guyuezheng33-ai.github.io/mandate-decision-debt/) · **Demo** [59.4 s, synthetic narration, captions burned in, live Jira REST](https://youtu.be/aexBX6gFPqI) — 0:06 the project page inside Jira · 0:13 the release sheet · 0:24 the MOBL-57 receipt · 0:37 the MOBL-53 panel · 0:40 the same three tools called from an MCP client · 0:52 the site ranking · **Install** [one click, no login](#install-on-your-jira) · **CI** [green](https://github.com/guyuezheng33-ai/mandate-decision-debt/actions/workflows/ci.yml) · **Source** this repository (proprietary, all rights reserved)

> You take over a running project on Monday. Thirty items are moving. **Which can you pick up tomorrow, which need a record before anyone can ship them, and who do you ask before you touch the rest?**
> Mandate answers that with one pack — not a score.

**Positioning, one sentence:** no pre-registered decision, no write scope — Mandate builds its handover pack, its offline-recomputable receipt and its importable Fix list straight from the Jira you already have. (Checked against this edition's field on 2026-12-16; see `docs/COMPETITORS.md` §0 for who else does what, including the apps that already ship stronger offline tamper-evidence.)

## Install on your Jira

One click, no CLI: **[install Mandate](https://developer.atlassian.com/console/install/af8ffd49-a3a0-4a5f-90ef-6b42f95038d0?signature=AYABeEJ812Gm6%2BjIHwNfPipyqy0AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBwBpMqjdQTprSv9czNf7RmgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMYHcQq6IgJGd3x4qAIBEIA7An5hhNsV0Vml1kQJ09g1Boyn96K9FUNGLUrXcKkvyPHE1MsEa2AkIP5feovwa3kqHI0ovuIpqmKS1AQAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEz2tgnViaNQ9p77KBk%2BsBNAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMDe90hy48Wa5dvYqtAgEQgDsp5nooMJBu8zPRUXi09swL7jBvZdEhR%2Bz0iSOKEmSjsM9bPRJ3vkMv1kmslP%2BT%2BvAEW%2FrICsBKB7TASAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAQxnCkdwfR8EwTdGPy62vyYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzGE3YxQqznv%2BjTdl8CARCAO4Df3RChdg8KEIsR4aOKmlXAE5DQa44%2FTI1inXgiw4fnFe52lXUvVuzIqoHYXdNMr3g60Yk3Y9Qidv9NAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGBkL6D%2FZGid6kT8OG2ZxIb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIyOH7UgWdaXBdVzKPlRwwpnQO6TIxojtinOdsR5cTO%2F3KsZ7PmKs5h4FEhZn7Fpfho7z02OMP0ZjJNakm42zdXtBQ%3D&product=jira)**. That link is a signed install page for a build of this app — the main listing is still in Marketplace review, so this copy is how a judge can open it today. It asks for three read-only scopes and nothing else.

Mandate is a Forge app for Jira that reads the record behind each item and sorts it into four routes: **pick up**, **ask first**, **get it on record**, and **cannot sort** when the record is unreadable. It hands back a **release sheet** (nine checks), a **who-to-ask list** and the **item list**, from one deterministic read per item, inside a **300 ms** budget (`npm run bench`; p50 measured 62–132 ms across five runs on 2026-12-05); the **30-item MOBL** sample is reproducible by one command. All three sheets leave the screen together: the pack copies or downloads as one Markdown file.

**Short definition:** Mandate turns a Jira project into a Handover Pack — three sheets from one deterministic read of each item's record.

**Strength, checkable without installing:** 470 assertions across 62 suites · two implementations (JavaScript and Python) that must print the same `receiptId` · eleven forged receipts, eleven caught, six of them re-sealed by someone who knew the algorithm.

Each scan can also be written out as a **receipt** — one JSON file a stranger can re-derive offline, hash included, so the conclusion can be argued with instead of trusted ([`docs/RECEIPT.md`](docs/RECEIPT.md)).

**The 60-second path (judge-facing, no install required to follow):**

1. Open the project page. The counts strip reads `0 pick up · 1 ask first · 3 on record · 4 cannot sort` — that is one REST load, and the footer says so in the product's own words: `8 of 25 requested scanned · REST caps at 8 per load`. The strip is not a summary of the project; it is a summary of what was actually read.
2. Each row carries its route label, the person to ask, and the age of the record. The score sits at the bottom of the row, folded away.
3. Press **Copy handover pack** (or download `.md`). One file, three sheets in the order a successor reads them: the release sheet (3 of 9 checks pass on MOBL, and the six that fail are named), the who-to-ask list with the one name this run can actually name, then the item list. Example: `preview/pack-en.md`.
4. Nothing is written to Jira. The only write verb in `src/` ships commented out, and `npm run marketplace` asserts it.

**The boundary, in one line:** when a record cannot be read, Mandate does not score the item — it prints `UNVERIFIABLE · NO SCORE` and names the missing scope. Refusing is the honest output.

**No Jira site at all?** `npm run pack` prints the same pack from the saved 30-item run — same projection, same text generator, no tenant and no install. `npm run pack -- --zh` gives the Chinese sheets. That is the reusable path: take a run JSON from your own site and get the three sheets without opening the UI.

**Second week, same command.** `npm run pack -- --history` keeps a one-line state file next to the output and puts a `Since the last handover` block at the top of the next pack: what changed route, what appeared, what fell off the page. It says "no longer on this page — not the same as fixed", because a handover is a weekly action, and a disappearing item is not a repair. First run says so instead of inventing a delta.

**The diagnosis comes with a work order.** `Fix list (.csv)` on the project page turns the same run into a Jira-importable task table — default columns, so no field mapping: one row per item that still needs a record, a re-confirmation, or a tie-break, each row naming the missing criteria, who can sign, and the issue it belongs to. For the saved 30-item MOBL run that is **29 tasks** (28 records to write, 1 record to re-confirm); the one item nobody could judge is not in the list, because it does not owe a record — it owes a readable read. The app still writes nothing: the file is imported by a person, and `write:jira-work` stays commented out in the manifest. Same function from the terminal: `npm run fixlist -- runs/real-audit-mobl-30.json --out preview/fixlist-mobl.csv`.

**The same page, one level up: the site, ranked.** When the project page loads, it also lists the other projects on the site — up to six, eight items each, same engine, same criteria — and ranks them by how many items still need a record. On the live site the strip reads `ENGS 8 to file · EO 8 · FAC 8 · DESIGN 7 · CLSD 5 · CX 5 · MOBL (this page) 3`, with the footer saying `7 projects scanned · 8 items each · lower bound` because eight per project is Jira's REST cap, not a choice. A project that cannot be listed or read is shown as such, never as a zero: `debt` stays `null` all the way to the row.

Canonical definition (formal model, category, value, proof obligations): [`docs/PRODUCT-DEFINITION.md`](docs/PRODUCT-DEFINITION.md).

**Where the evidence lives (it stays in the background):** the pack itself carries no audit vocabulary — one header line names the project and how many items were read. The evidence sits on the issue panel behind a collapsed receipt row: the record, its date and its owner. The panel's verdicts are five states, not a binary: `CURRENT`, `NOT CURRENT`, `CONTESTED`, `NO RECORD`, `UNVERIFIABLE · NO SCORE`. `NO RECORD` means the absence is the finding; `UNVERIFIABLE` refuses to split the item and names what scope to restore. The 80-second demo shows the `UNVERIFIABLE` case at 0:42, not only the happy path.

**Measured on the live tenant (run saved 2026-11-28, `runs/real-audit-mobl-30.json`):** 30 issues → 28 `missing`, 1 `stale` (`MOBL-57`, 1,703 days), 1 unscorable (`NO SCORE`). That run predates the per-load cap the page now prints for itself, so it stays labelled as a saved run, not as "what the page shows today". Scope: one seeded demo project, REST-only; not a benchmark of all Jira sites.

**Measured on a site we do not own (2026-12-05):** `issues.apache.org/jira`, project KAFKA, 30 issues, anonymous read, no account. Result: **30 of 30 `UNVERIFIABLE · NO SCORE`**. That project keeps no records in the shape Mandate reads, so the engine refuses to judge any of them instead of printing a wall of findings. It is the boundary doing its job, not a result to brag about — and it is the reason the pack never leaves the page without saying what it could not read.

**Live evidence (tenant captures):** [MOBL-57 receipt](https://github.com/guyuezheng33-ai/mandate-decision-debt/blob/master/preview/real-panel-mobl57-en.png) · [MOBL-57 six checks](https://github.com/guyuezheng33-ai/mandate-decision-debt/blob/master/preview/real-panel-mobl57-en-checks.png) · [MOBL-56 no record](https://github.com/guyuezheng33-ai/mandate-decision-debt/blob/master/preview/real-panel-mobl56-en.png) · [30-item audit](runs/real-audit-mobl-30.json) · [live project page](https://one-atlas-ngpq.atlassian.net/jira/software/projects/MOBL/apps/c3df8fe6-3626-4829-9025-47d55b1bde54/696b5366-aa30-42fd-8cd6-1f4b2e7c8383). The gallery holds five live issue captures (four MOBL, one second-site KAN) plus a cover (`docs/GALLERY.md`); the project-page route is live and renders rows again — a REST scan caps at 8 items per load and the page prints that cap in its footer (`8 of 25 scanned · REST caps at 8 per load · this project has items not shown here`) — but the five gallery captures predate that fix, so the route is not used as a gallery hero; the captures stay dated in `docs/GALLERY.md` rather than being replaced by mock-ups.

Built for Atlassian Codegeist 2026. Primary user: the **delivery lead** — someone running several workstreams who has to explain "why is this being built" every week.

**What changes for that person, in one week.** Before: the new owner opens the project page and asks 25 questions in chat, because the items carry no record of who approved what — and the answers come back as opinion, per person, again next quarter. After: one pack reads `0 pick up · 1 ask this person · 3 need a record first · 4 nobody can sort`, with the one name the record actually names, the six failed checks named, and the gap printed as a gap — so the first conversation is "sign this" instead of "what is this". The pack is a file, so the next person who inherits the project gets the same page without the meeting — and any team can produce it from their own run JSON with `npm run pack`, no install.

Architecture (read path, write path, offline evaluation): [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## What it does

Four surfaces, one set of criteria:

| Surface | The question it answers |
|---|---|
| Jira issue panel | Why does this item exist, and is its mandate still valid? |
| Jira project page | How much debt does this project carry, and which item do I look at first? (coverage printed above the ranking) |
| Rovo agent | Which work in this project is resting on evidence that needs re-confirmation? |
| MCP (Cursor / Claude) | Same criteria, callable from the IDE. |

The project-page module is live on the company-managed `MOBL` project: [open the project page](https://one-atlas-ngpq.atlassian.net/jira/software/projects/MOBL/apps/c3df8fe6-3626-4829-9025-47d55b1bde54/696b5366-aa30-42fd-8cd6-1f4b2e7c8383). The page title is `Mandate · Handover Pack`. On this tenant the page renders partial evidence (`E_PARTIAL`) and marks unconfirmed items `unknown` rather than inventing a score; that state is preserved in `preview/real-project-live2.png`, not promoted to a gallery hero.

All four call the same three read-only actions (`get-issue-provenance`, `list-context-debt`, `trace-drift`); the panel reaches them through `@forge/resolver`, the agent and MCP through `action` modules. Nothing is computed twice, and nothing is computed in a prompt.

## Six criteria (facts, not model guesses)

| ID | Name | Test | Weight |
|---|---|---|---|
| P1 | No mandate | Neither a mandate document nor a linked goal | 25 |
| P2 | **Change not propagated** | The mandate page was edited after work started, with no confirmation since | 20 |
| P3 | Conflicting mandates | Two or more mandate documents on the same topic with different owners | 15 |
| P4 | Goal drift | The linked goal is closed (or stale), yet work continues | 18 |
| P5 | Re-litigation | Reopened ≥2 times with no new mandate document in between | 10 |
| P6 | Single author, no review | The mandate page has exactly one contributor and no second review trace | 8 |

**P2 is the hero criterion** because it is a diff, not a threshold. It does not say "this document is old". It says "this document changed, and nobody carried the change down to the people executing it."

## Three lenses (one engine, different heroes)

| Lens | Main question | Hero criterion |
|---|---|---|
| Software delivery | Which decision does this work rest on — and is it still valid? | P2 |
| Launch & marketing | Is the story we tell outside the same story we agreed inside? | P3 |
| Portfolio governance | Is the work in flight still serving a goal that is on the books? | P4 |

The lenses differ in **main question + hero criterion + what we call the evidence + weights + thresholds**. The engine is shared.

---

## The one direction we write

Everything is read-only except a single, gated step: `stampMandate` adds **one** comment recording that someone re-checked the mandate against the work — actor, UTC time, the fingerprint of what was reviewed, and the page URLs.

It is a loop, not a POST: the comment is read back (`E_WRITE_UNVERIFIED` if it cannot be seen), folded into `lastConfirmAt`, and the panel returns `debtBefore / debtAfter`. If the mandate page changes again, `confirmed < decided` re-fires P2 with no extra bookkeeping.

`write:jira-work` ships commented out; without it the port does not exist, `canWrite` is false, and the button never renders. `src/ports/write.jira.js` is the only file in `src/` allowed to contain a write verb, and `npm run marketplace` asserts it.

---

## Three-valued evidence

An empty graph query can mean "there really is no mandate" or "the scope was missing / the call timed out / the page could not be parsed". Treating both as "no mandate" would paint a wall of false red on someone else's site — and one false red costs all the trust.

So every edge carries one of three states: `present` / `absent` / `unknown`.

- Only `absent` can trigger a "no mandate" style finding
- `unknown` always suppresses the finding, and the panel says so: which edge is missing, which scope is needed
- Project scans always print coverage ("18/25 items covered, 7 unknown"), and a bundle with no known edge produces **no score at all**
- The scan budget is printed too ("only 8 of 25 requested scanned · REST caps at 8 per load · more work items exist than this page shows"), on its own line under the project score, and a test fails if the page stops printing it; every **score** stays inside a **300 ms** budget (p50 62–132 ms across five runs on 2026-12-05, `npm run bench`), because a score computed on a subset is a subset score
- A scan does not read comments, so it also prints `confirmations not read in a scan` — the one place where the item panel and the project page can legitimately disagree is named on the page instead of left to be discovered
- Every score can be taken apart: a folded six-row table lists each criterion as `hit` / `clear` / `unknown` with its weight, and the weights that hit must sum to the number on screen (asserted)
- A project page answers the second question too: `Debt mix: P1 26% · P2 21%` — weight contribution, not hit count, so one P1 (25) is not outvoted by two P6 (8)
- Concurrent reads of the same item are coalesced (single-flight), and a read that departed before an invalidation is refused when it comes back — a stamp cannot be undone by a slower request

In one line: **it never reports "not there" when the truth is "could not see".**

---

## Receipts: the score you can re-derive offline

A grade you have to trust is a grade you cannot argue with. So every scan can be compressed into a **receipt** — one JSON file holding the ruler (`weights`, `driftDays`, `bands`, digest), every counted item with the criteria that produced its score, and a content hash:

```bash
node tools/mandate-receipt.js build  --input runs/real-audit-mobl-30.json --out receipts/mobl-2026-11-28.json
node tools/mandate-receipt.js verify receipts/mobl-2026-11-28.json   # no network, no tenant, no model
node tools/mandate-receipt.js gate   --now receipts/this-week.json --since receipts/last-week.json
```

`verify` recomputes per-item debt (`Σ hit weights`, clamped), certainty, grade (band + three floors), the project roll-up (counts, average, 50% coverage floor, severe/flagged-share floors) and the hash. Change one byte in the file and it fails; change a byte *and* re-seal the hash, and the arithmetic still fails — 11 forgeries, all caught (`node tools/receipt-tamper-demo.js`). Two real receipts ship in `receipts/`: MOBL (30 items, `watch`, debt 24) and a public Apache Jira nobody gave us access to (30 items, **0 scored**, `debt null`, `unknown`) — the second one verifies perfectly while proving nothing, which is the point.

`gate` subtracts two receipts by issue key: new items that carry criteria are "new debt", and the default ceiling is 0. Receipts from different projects are refused rather than silently subtracted. `npm run ci` runs `receipt:check` on every committed receipt, so a hand-edited receipt turns CI red.

**No terminal? The receipt verifies itself in a browser.** [`site/receipt.html`](site/receipt.html) embeds one real receipt verbatim and re-derives every number in the tab with Web Crypto — no request, no token, no model. Edit a digit and the page names the row that stops following. [`site/receipt-zero-scored.html`](site/receipt-zero-scored.html) does the same for the receipt from a Jira we do not own: it verifies perfectly and scores nothing, which is the difference between checking integrity and checking for good news. The browser verifier is not a second set of rules: `test/site-receipt.test.js` runs it and `src/engine/receipt.js` on both real receipts and requires the same id and the same verdict, and `node tools/receipt-page.js --check` fails CI when a published page is stale.

**A third implementation, in another language.** `verify_receipt.py` re-implements the published rules from `docs/METHOD.md` — standard library only, no shared code with the engine — so a reviewer who does not run Node can still check a receipt:

```bash
python verify_receipt.py receipts/*.json      # exits non-zero if any receipt does not hold
```

It must print the same `receiptId` as the JS engine, byte for byte. `test/python-parity.test.js` pins both real receipts **and** the same eleven forgeries: the two implementations have to agree on every verdict *and* on how many problems each forgery produces. If they ever disagree, one of them is wrong — and that is cheaper to find in CI than in front of a judge.

Full contract, real output, and what a receipt does **not** prove: [`docs/RECEIPT.md`](docs/RECEIPT.md).

### The receipt reduces to one line: the release call

A receipt says what is true; a delivery lead needs to know what to do at 11pm. So the receipt folds into a single line:

```bash
node tools/mandate-receipt.js verdict receipts/mobl-2026-11-28.json
# SHIP  debt 24 · watch · 29/30 scored  MOBL · r-49553646aa00b4b9
node tools/mandate-receipt.js verdict receipts/kafka-2026-11-28.json
# NO CALL  0/30 scored — nothing was scored  KAFKA · r-0bf58e7af2e176fb
```

`SHIP` / `BLOCK` / `NO CALL` is a pure function of the receipt: nothing scored → `NO CALL`; fewer than half the items scored → `NO CALL`; grade `partial` (a lower bound) → `NO CALL`; `at_risk` or `critical` → `BLOCK`; otherwise `SHIP` with the debt still printed. It is not stored in the receipt and not hashed, so any old receipt can be called again. Exit codes `0 / 1 / 3` make it usable as a release gate, the Python implementation prints the same line, both receipt pages render it (and recompute it in the tab, so a tampered file cannot keep a green call), and the handover pack opens with it. Rules and rationale: [`docs/RECEIPT.md`](docs/RECEIPT.md#the-release-call-one-line-four-rules).

---

## Run it (no Forge CLI, no site required)

```bash
npm run verify       # 470 assertions, one line of output
python verify_receipt.py receipts/*.json   # the same receipts, re-derived without Node
node tools/mandate-receipt.js verdict receipts/mobl-2026-11-28.json   # the release call, one line
npm run seed:dry     # self-test for the seed grader (fictional samples)
npm run preview      # renders preview/panel.html — open it in a browser
npm run ui:build     # bundles the real Forge panel UI (esbuild)
node cli.js          # list samples
node cli.js KAN-3    # delivery lens card for one work item
node cli.js KAN-20 launch   # same item, different lens — different colour
node cli.js KAN-3 --en     # English output
node bench.js              # 500 items × 3 lenses, p50 varies with machine load (62–132ms on 2026-12-05; 7 rounds, budget 300ms), payload sizes, single-score p95
npm run manifest          # offline manifest wiring check (actions / tools / handlers)
npm run harness           # rebuild the local panel harness (also emits preview/dev/payloads.json)
npm run proof             # regenerates docs/verification.md from the real TAP output
npm run corpus            # 21-sample corpus × 3 lenses → docs/corpus-report.md (re-checks manifest sha256)
npm run eval              # baseline / 95% CI / time holdout / P2 counterfactual → docs/evaluation.md
npm run eval:incremental  # watermark replay: 21 → 0 new → 1 new → 0 new at 10× → docs/incremental-eval.json
npm run docs:check        # fails if any doc still quotes an old assertion count
npm run check             # everything, twice: verify ×2, corpus ×2, eval, incremental, bench p50, probe, marketplace, submission (submission reads the owner-side 07 doc; on a fresh clone it reports OWNER-DOCS-ABSENT)
pwsh scripts/check.ps1    # one-command entry on Windows (runs npm run check)
make check                # one-command entry on macOS/Linux (runs npm run check)
npm run receipt:check # verify every committed receipt offline (also a CI step)
npm run ci                # ui:build + manifest + verify + receipt:check + bench
```

`preview/ui-harness.html` renders the **actual panel UI** (`src/ui/`) against fixture payloads, with no Jira tenant. `?sample=kan11` shows the unknown state, `?sample=degraded` shows the REST-degraded state (the one a trial org without Graph Preview will see), `?sample=project` shows the project page, `?lang=zh` shows the Chinese locale.

The panel follows the system colour scheme (`prefers-color-scheme`); Jira does not re-theme a Forge iframe for you, so the dark palette is declared in `src/ui/style.css` rather than assumed.

What MCP clients actually receive — three tool schemas, three real requests, three responses produced by the fixture port, and what is deliberately **not** exposed — is in [`docs/mcp-examples.md`](docs/mcp-examples.md); the same page ends with a 2026-12-12 live check, where a third-party MCP client is connected to the deployed app on `one-atlas-ngpq.atlassian.net` and gets real tenant payloads back (`grade: partial`, `drifting: true, 19 days`). The column contract the site's registered query has to satisfy (which field each criterion needs, and what happens when it is missing) is in [`docs/registered-queries.md`](docs/registered-queries.md).

Before this goes on a real site there is one gate: **`npm run seed`**. Load 21 real work items into `seed/seed-sheet.csv` (the grader accepts JSON or CSV), and it tells you whether the criteria have material on that site. If three or more criteria are empty, what must change is the content, not the thresholds.

`verify` prints something like:

```
verify 2026-11-20  agent-entry 15/15  cache 4/4  chain 9/9  compact 10/10  contract 9/9  copy 8/8
                   data-inbox 10/10  entry 9/9  golden 2/2  grade-floor 6/6  graph-fields 4/4
                   hardening 11/11  hydrate-batch 8/8  ports 21/21  profiles 4/4  property 4/4
                   robustness 3/3  rules 27/27  score 7/7  surface 4/4  tri 6/6  write 8/8
                   |  total 470/470  => PASS
bench  500 items × 3 lenses · 1500 scores · p50 117.9ms (min 84.8 / max 132.7, 7 rounds, budget 300ms) · aggregate 932KB → project payload 4KB (cap 200KB)
       issue payload max 3KB avg 2KB · single-score p95 0.10ms
```

`npm run proof` turns that output into [`docs/verification.md`](docs/verification.md): one row per assertion, with what it protects. It is generated from real TAP output rather than written by hand, so it cannot quietly go stale.

`npm run corpus` runs the 21-sample evidence corpus through all three lenses and writes [`docs/corpus-report.md`](docs/corpus-report.md): per-lens project numbers side by side, the grade distribution, the 21 rows with their flags, top-of-list precision (does the ranked page put the items with gaps first), and every place the engine and the corpus's own labels disagree. It also re-checks the corpus manifest sha256 (26/26) on each run. The report states in its own first paragraph that the corpus is simulated and that label agreement is pipe-consistency, not calibration — a number without that sentence would be overselling.

`npm run check` is the one command to trust, and it runs things **twice** on purpose: `verify ×2` (same assertions, same totals), `corpus ×2` (byte-identical report), `eval` + `incremental` (same counts on re-run), `bench` as a p50 over 7 rounds, the corpus probe, and the marketplace audit. The submission step reads `07_Devpost提交稿.md` from the owner workspace one level above this repo; on a fresh clone that file is absent by design, so the step reports `OWNER-DOCS-ABSENT` (SKIP) rather than failing — run `npm run submission` in the owner workspace for the full 15-check. It ends in one of four states, because conflating them is what makes a rerun look broken:

| verdict | meaning | exit |
|---|---|---|
| `CLEAN` | everything passed | 0 |
| `CLEAN-EXCEPT-PLACEHOLDERS` | engineering passed; only fields that require a registered site/account remain (`app.id`, icon URL, support email, privacy URL) | 0 |
| `CLEAN-EXCEPT-SKIPS` | engineering passed; a material-only check had nothing to read on this machine (corpus inbox, or the owner-side submission docs on a fresh clone) | 0 |
| `BLOCKED` | a real regression | 1 |

`bench` is deliberately a median, not a single reading: one number that swings between 67ms and 330ms on a busy laptop cannot gate a 300ms budget without turning machine load into a fake red.

## Layout

```
src/
├─ engine/     normalise / three-valued edges / six criteria / three lenses / scoring   ← zero I/O, fully testable offline
├─ io/         payload clipping (200KB cap) / error codes / evidence fingerprint
├─ ports/      chain(twg→rest) / twg / graph client / jira client / rest / hydrate / confirm / fixture / repair / write   ← one contract, ten implementations
├─ resolvers/  the four actions (shared by the agent, MCP and the panel)
├─ agent/      Rovo agent prompt + the three action handlers (same contract as the panel)
├─ ui/         the Forge panel + project page (custom UI, bundled with esbuild)
└─ fixtures/   KAN-3 drift · KAN-7 conflict · KAN-9 no mandate · KAN-11 all unknown · KAN-20 lens difference
test/          470 assertions · 62 suites (rules · tri · profiles · score · ports · entry · agent-entry · hardening · write · property · contract · surface · data-inbox · grade-floor · hydrate-batch · dd-audit · twg-provenance · submission-rules …)
verify.js      one command for everything
verify_receipt.py  the same rules again, in Python, sharing no code — for reviewers who don't run Node
```

## What the tests actually pin

Not "it runs" — the ways this product can quietly become wrong:

| Risk | Test |
|---|---|
| A timeout is reported as "no mandate" | `hardening`: an edge that fails stays `unknown`; a missing `read:graph:page` scope makes decisions `unknown` even when data comes back |
| One user's visibility leaks into another's score | `hardening`: same key, two `userId`s, no cross-read; the cache refuses to build a key without one |
| A 25-item project turns into 25 round trips | `hardening`: scan performs exactly one query; `limit: 999` is clamped to 50 |
| Malformed graph data turns the panel white | `robustness`: 200 seeded mutations — no throw, debt stays 0–100, coverage stays consistent |
| The score shifts by a day on another timezone | `robustness`: same fixtures under `Asia/Singapore`, `UTC`, `America/Los_Angeles` produce identical numbers |
| The number drifts because someone "tuned" a weight next Tuesday | `golden`: 5 fixtures × 3 lenses, `debt / grade / flags / coverage` frozen |
| A trial org without Graph Preview sees a red box | `chain`: primary `E_SCOPE` → fallback answers, graph-only edges forced to `unknown`, `degraded {from,to,reason}` printed in the panel |
| An agent or MCP call reaches a function expecting a different payload | `agent-entry`: action payload + context merged, `accountId` taken from `context` only, errors returned as data |
| A new error code ships with no user-facing sentence | `copy`: every code in `errors.CODES` must have a title and body in both languages |
| The trace writes a comment, the score never moves | `write`: comment → `lastConfirmAt` → `debtBefore 28 / debtAfter 8`, through the real ADF round trip |
| A retried click writes a second trace | `write`: fingerprint excludes `lastConfirmAt`, so the second stamp returns `skipped` |
| A write reports success that cannot be read back | `write`: `E_WRITE_UNVERIFIED` instead of a green tick; a 500 is `E_SERVER`, not `No write permission` |
| The REST scan issues 51 requests while claiming not to | `ports`: 20 ids in, JQL asked for 8, 8 `getIssue` calls out; the project page prints `only 8 of 25 requested scanned` |
| Two surfaces open the same item at the same second, and both hit the graph | `cache`: single-flight — five concurrent reads execute the loader once; a failure does not stick |
| A stamp lands, then an in-flight read writes the pre-stamp world back into cache | `cache`: read captures the cache epoch on departure; after `dropWhere` the stale token is refused, so the number cannot bounce back for 60 seconds |
| A project row with no score says "no criterion hit" (= "nothing wrong") | `compact`: an `unknown` item must carry the names of the missing edges |
| The debt mix counts hits, so two small findings outrank one big one | `score`: driver sums must equal the weight of every hit, and `P1 25` sorts above `P2 20` |
| The panel prints 28 and nobody can say why the other four rows are 0 | `score` / `compact`: `criteria` stays aligned with `flags` and `skipped`, and the `hit` weights sum to `debt` |
| A page arrives without a timestamp / owner / contributor list, and the rule reports "no finding" | `rules` `gaps`: a missing field is `unknown` with the field name in `why`; `normalize` records `contributorsKnown` so an empty list is not a missing list |
| A score built from 45% of the weight is labelled "healthy" | `compact`: `partial` + `certainty < 0.5` → the UI prints "partly judged", never a grade |
| Swap in another data set and some invariant quietly breaks | `property`: 200 random bundles × three lenses, ten invariants, and no score above the structural ceiling of 71 |
| Switching a port (TWG → REST) would require touching the layer above | `contract`: one contract suite runs against all three ports; failures degrade to `unknown` instead of throwing |
| The panel says 28 and the agent says `unknown` for the same item | `surface`: the four entrances (panel / resolver / agent / MCP) return one debt, one grade and the same six rows |
| Someone quotes "40% faster" with no study behind it | `pilot`: under 3 participants or under 3 timed sessions per condition, every median is `null` and the report says `INCOMPLETE`; an unfilled cell is missing, never zero. No pilot was run for this submission, so no such number appears anywhere |
| The submitted video is silent, 6 minutes long, or upscaled 720p | `video-check`: reads the container, not the filename — no audio track is a failure, not a warning |

Plus 11 checks on retry semantics: 429 is retried, `E_SCOPE` is retried zero times (a permission problem is not weather), and a single failing REST item does not empty the list.

`node bench.js` reports the shape of the real workload: `500 items × 3 lenses · 1500 scores · p50 62–132ms (five runs on one machine, 2026-12-05) · aggregate 932KB → project payload 4KB · issue payload max 3KB avg 2KB (cap 200KB) · single-score p95 0.10ms`.

## Decisions, with the alternatives that lost

Nineteen short records, now one file, in [`docs/ADR.md`](docs/ADR.md): three-valued evidence · two query shapes · the agent never computes · cache key includes the user · no external model · read-only by default · one port degraded · graph via registered queries · the trace read back · scan budget · single-flight with epoch refusal · the score must be divisible · the ceiling is 71 · reads are not gated on the scope list · one scan row is one work item · a missing field is `unknown`, never `clear` · an unknown hero criterion means no grade · project-page hydration is one batched JQL · a rejected selection set falls back to basic, a 403 does not. Each one names the option I rejected and why — including the ones that would have been faster to ship.

## Deliberately not built

- **No workflow gate** — that turns into yet another approval plugin and breaks the reviewers' own testing flow
- **No bulk write-back** — the single trace stamp is idempotent and gated behind the 13th acceptance item
- **No external LLM** — semantics belong to Rovo; the scoring must be reproducible
- **No i18n of the data model / multi-tenancy / billing wrappers** — engineering that buys no points
- **No "X% faster" claims** — a number without a sample is caught by any reviewer in one glance
- **No pilot numbers** — no human pilot was run (N/A for this submission), and nothing here is narrated: `npm run pilot:report` prints `INCOMPLETE` and refuses a median until three people have been timed under both conditions

## Known limits

- Teamwork Graph is read-only; writes go through Jira REST, and `write:jira-work` ships disabled in v1
- Page edit timestamps and contributor sets only come from TWG; on the REST fallback P2/P6 report `unknown` rather than guessing
- `manifest.yml` wiring is verified offline by `npm run manifest` (action → function → handler export, `mcp.tools` → action keys); `forge lint` itself needs a login and a registered app id
- Graph access needs two registered persisted queries (`MANDATE_QK_BUNDLE`, `MANDATE_QK_SCAN`). Without them the app runs on Jira REST and says so — it does not fail


