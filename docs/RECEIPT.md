# Receipt — a decision record anyone can re-check without trusting us

> Baseline: 2026-12-12. Three commands, no network, no tenant access, no model call.
> Implementation: `src/engine/receipt.js`; CLI: `tools/mandate-receipt.js`; tests: `test/receipt.test.js`.
> Sample receipts in this repo: `receipts/mobl-2026-11-28.json` (30 items, MOBL demo tenant), `receipts/kafka-2026-11-28.json` (30 items, `issues.apache.org/jira`, anonymous, no token).

An app can show a score. It cannot make you believe the score. Mandate's answer is a **receipt**: one JSON file that contains the ruler, every counted item, and the arithmetic that turns them into a grade — written so that `verify` can redo the whole calculation offline and disagree with us.

## The three commands

```bash
node tools/mandate-receipt.js build  --input runs/real-audit-mobl-30.json --out receipts/mobl-2026-11-28.json
node tools/mandate-receipt.js verify receipts/mobl-2026-11-28.json
node tools/mandate-receipt.js gate   --now receipts/this-handover.json --since receipts/last-handover.json
```

| command | what it does | needs network? |
|---|---|---|
| `build` | compresses one project scan into a canonical receipt | no (input is a saved scan) |
| `verify` | re-derives every number, every grade, the project roll-up and the content hash | **no** |
| `gate` | subtracts two receipts by issue key and fails if new debt appeared | no |

Exit codes are 0/1, so the gate can be a CI step (`.github/workflows/ci.yml` runs it).

## What is in the file

| field | meaning |
|---|---|
| `schema` | `mandate.receipt/1` — versioned; a v2 receipt will not silently pass a v1 verifier |
| `projectKey`, `profile`, `at` | which project, which criterion profile, which moment |
| `ruler` | `weights`, `driftDays`, `bands` and `digest` (`rl-…`) — the exact ruler used |
| `result` | `debt`, `grade`, `certainty`, `itemCount`, `countedCount`, `unknownCount`, `partialCount`, `flaggedCount`, `disclosure`, `scan` |
| `items[]` | `key`, `debt`, `grade`, `certainty`, `partial`, `edges`, `coverage`, `criteria[p,w,state]`, `flags[p,w,s]`, `authority.verdict` |
| `receiptId` | `r-` + first 16 hex of SHA-256 over the canonical body |

Every item carries the criteria that produced its score, with their weights and states (`hit` / `clear` / `unknown`). That is what makes the file re-checkable instead of merely signed.

## What `verify` re-derives

1. **Content hash.** Recompute `receiptId` from the body; a field edited after the fact no longer matches.
2. **Per-item score.** `debt = clamp(Σ weights of hit criteria, 0, 100)`.
3. **Per-item certainty.** `(applicable − unknown weight) / applicable`, two decimals.
4. **Per-item grade.** Band plus the three floors: any non-`low` flag → at least `watch`; authority `missing`/`stale` → at least `watch`; unreadable item, or `P2` unknown with a decision record present → `unknown`.
5. **Project roll-up.** `countedCount`, `unknownCount`, `partialCount`, average debt over counted items, the 50% coverage floor, the severe-flag and flagged-share floors, and the `partial` rule.
6. **Project certainty.** Mean of counted items' certainty.

If any of those disagree with what the file says, `verify` prints the line and exits 1.

## Real output, this repo

```text
$ node tools/mandate-receipt.js verify receipts/mobl-2026-11-28.json
PASS  mobl-2026-11-28.json  MOBL · software · 2026-11-28T08:46:14.566Z
      receipt r-49553646aa00b4b9
      debt 24 · grade watch · 29/30 scored · 1 unread
  note  30/30 items do not record edge visibility; scoreability is re-derived from the P2 criterion plus the authority state (early receipts)

$ node tools/receipt-check.js
PASS  kafka-2026-11-28.json        KAFKA  unknown  debt null 0/30 scored · 2026-12-05T04:07:00.239Z · r-0bf58e7af2e176fb
PASS  mobl-2026-11-28.json         MOBL   watch    debt 24   29/30 scored · 2026-11-28T08:46:14.566Z · r-49553646aa00b4b9
receipts OK  2 file(s)

$ node tools/mandate-receipt.js gate --now receipts/mobl-2026-11-28.json --since receipts/mobl-2026-11-28.json
from r-49553646aa00b4b9 (watch · debt 24)
  to r-49553646aa00b4b9 (watch · debt 24)
  added 0 (carrying 0) · worse 0 · better 0 · removed 0
GATE PASS  new debt 0/0 · worse 0/0
```

The `note` line is not decoration: those two scans predate the field that records edge visibility, so `verify` re-derives gradeability from two fields it does have and says so in the output instead of pretending the file is complete.

The KAFKA receipt is the interesting one: 30 items from a public Jira nobody gave us access to, **0 scored**, `debt null`, grade `unknown`. A tool that wanted a nicer number would have called those items "missing evidence" and produced `debt 500`. The verifier accepts `null` because the scan said it saw nothing — and the file has to say that too.

## Tampering

`node tools/receipt-tamper-demo.js` takes the real MOBL receipt and tries 11 edits. Current output:

```text
receipt r-49553646aa00b4b9 · MOBL · 30 items · watch · debt 24

Field edits, hash left alone:
caught  grade watch → healthy          content hash does not match: the file says r-49553646aa00b4b9
caught  project debt 24 → 25           content hash does not match: the file says r-49553646aa00b4b9
caught  one item +5                    content hash does not match: the file says r-49553646aa00b4b9
caught  drop one item                  content hash does not match: the file says r-49553646aa00b4b9
caught  swap the receipt id            content hash does not match: the file says r-0000000000000000

Re-sealed, as if the opponent knows the algorithm:
caught  re-sealed, grade changed       project grade=healthy
caught  re-sealed, project debt +10    project debt=34
caught  re-sealed, one item zeroed     MOBL-25: debt=0 but the listed criteria sum to 25
caught  re-sealed, certainty raised    certainty=0.95
caught  re-sealed, one item dropped    project debt=24
caught  re-sealed, counts rewritten    countedCount=31

ALL CAUGHT  11 changes
```

The second block is the one that matters. If an attacker knows the hash function and re-seals the file, the hash stops helping — and the arithmetic still catches them, because the numbers in the file no longer reproduce the numbers in the file.

## What a receipt does **not** prove

- **It does not prove the underlying Jira records exist.** That needs tenant access; the receipt is derived from a scan, and the scan is a claim about what was read.
- **It is not signed.** There is no server and no private key, so it cannot *prevent* modification — it makes modification *visible*. That is why it is called a receipt, not a certificate.
- **It does not make an unreadable item readable.** `unknown` is preserved as `unknown`, and `debt` can be `null`.

Two consequences we accept, because the alternative is a number nobody can check:

1. A receipt with 30 unreadable items verifies perfectly and scores 0. Verifying integrity is not verifying good news.
2. The hash is not a signature, so a determined forger can rebuild a self-consistent receipt from invented criteria — including by marking items unreadable, which depresses the score instead of inflating it. The defence is not cryptography — it is that the receipt carries the raw criteria and the issue key, so a reader can ask *"where did this `hit` come from?"* and go look. A receipt that scores nothing also says so out loud: `verify` prints `zero items scored: this receipt proves only that nothing could be read, so it supports no conclusion about the project`.

## The release call: one line, four rules

A receipt answers "is this file self-consistent, and what does it say". It does not answer the
question a delivery lead actually asks at 11pm: **can we ship this build.** So the receipt reduces
to one line:

```
$ node tools/mandate-receipt.js verdict receipts/mobl-2026-11-28.json
SHIP  debt 24 · watch · 29/30 scored  MOBL · r-49553646aa00b4b9

$ node tools/mandate-receipt.js verdict receipts/kafka-2026-11-28.json
NO CALL  0/30 scored — nothing was scored  KAFKA · r-0bf58e7af2e176fb
```

The call is a **pure function of the receipt**, checked in this order:

| Condition | Call |
|---|---|
| `debt` is `null`, or nothing was scored | `NO CALL` |
| fewer than half the items could be scored | `NO CALL` |
| the grade is `partial` (a lower bound, not a grade) | `NO CALL` |
| grade `at_risk` or `critical` | `BLOCK` |
| anything else | `SHIP`, with the debt still printed |

Three properties matter more than the wording:

1. **It is not stored in the receipt and not hashed.** Any receipt written before this feature existed can be called again, and no old receipt has to be rebuilt to gain a call.
2. **It is not a second opinion.** `SHIP` with debt 24 is not "fine" — it is "the debt is inside the band, and here is the number". A call that hides the debt would be worse than no call.
3. **`NO CALL` is a result, not an error.** Half a page cannot certify a whole release, so the tool refuses to say `SHIP` on half a page — the same discipline that produces `unknown` instead of a guessed `missing`.

Exit codes make it usable as a gate: `SHIP` → 0, `BLOCK` → 1, `NO CALL` → 3. The same string is
printed by `verify_receipt.py` (`call  SHIP  debt 24 · watch · 29/30 scored`), rendered at the top of
both receipt pages — recomputed in the tab, so a tampered file cannot keep a green call — and opens
the release sheet in the handover pack.

## Why the gate is the part that changes behaviour

A one-off audit is a screenshot. A receipt per handover is a series:

- first receipt = baseline (`gate --now X` with no `--since` prints `BASELINE`, exit 0 — it does not pretend 30 items are "new");
- every later receipt = `gate --now this --since last`, default ceiling 0 new carrying items, 0 worsening;
- receipts from **different projects are refused**, not silently subtracted (`NOT COMPARABLE: the two receipts are for different projects (KAFKA vs MOBL) and cannot be subtracted`, exit 1);
- `--max-new` / `--max-worse` exist so a team can raise the ceiling deliberately, in a diff, instead of drifting.

That is the same shape as a test suite: the first run tells you where you are, every run after that tells you whether you made it worse. "Code has tests; decisions should have receipts."

## Reading it without a terminal

A receipt that only a person with Node installed can check is still a receipt that asks for trust. So the same file is published as a page a judge can open and break:

- `site/receipt.html` embeds `receipts/mobl-2026-11-28.json` verbatim, re-derives every number in the tab with Web Crypto, and renders each check as a row (schema · content hash · 30 items · project totals · id). No request goes out: no Jira call, no token, no model.
- `site/receipt-zero-scored.html` does the same for `receipts/kafka-2026-11-28.json` — the receipt that scores nothing. It verifies, and it says what that is worth: zero.
- `site/assets/receipt-check.js` is that verifier. It is **not** a second implementation of the rules — `test/site-receipt.test.js` loads it and `src/engine/receipt.js` on both real receipts and asserts the same id, the same verdict, the same summary, and that a re-sealed forgery is caught by arithmetic in both. If the two ever drift, the suite fails instead of the page quietly disagreeing with the CLI.
- `tools/receipt-page.js` generates the page from the receipt file; `node tools/receipt-page.js --check` fails CI when the embedded copy is stale. A page that verifies yesterday's byte-for-byte copy is worse than no page.

## A second implementation, in another language

The browser verifier above deliberately shares the engine's rules rather than re-deriving them from the method note: it is the same arithmetic, published in a place you can click. That is convenient, and it is also the limit of what it proves — if the rules themselves are misread, one codebase misreads them twice.

So `verify_receipt.py` is a genuine second implementation, written from `docs/METHOD.md` and this document rather than ported from `src/engine/receipt.js`:

```bash
python verify_receipt.py receipts/mobl-2026-11-28.json receipts/kafka-2026-11-28.json
```

- Standard library only (`hashlib`, `json`, `sys`, `math`). No Node, no npm install, no network.
- It recomputes the same things: per-item debt from the listed weights, per-item certainty from the six criteria, the grade with its three floors, the project roll-up with the coverage/severe/flagged-share floors, and the content hash over the canonicalised body.
- The content hash only agrees if it prints numbers and strings exactly the way `JSON.stringify` does — including the two places Python and JavaScript differ (negative zero, the exponent's leading zero). It does, on both receipts, which is why the ids match.
- `test/python-parity.test.js` (3 assertions) runs both implementations over both real receipts **and** the eleven forgeries, and requires the same verdict **and the same number of problems** for each. A shared blind spot would have to be in the rules, not in one implementation's transcription of them.
- It still proves nothing about Jira. Two implementations agreeing that a file is internally consistent is not evidence that the tenant contains the records.

## Files

- `src/engine/receipt.js` — `buildReceipt`, `verifyReceipt`, `deltaOf`, `gate`, `rulerOf`
- `tools/mandate-receipt.js` — `build` / `verify` / `gate`
- `tools/receipt-check.js` — verify every file in `receipts/` (CI step)
- `tools/receipt-tamper-demo.js` — the 11-edit demo above
- `tools/receipt-page.js` — builds `site/receipt.html` from a receipt file (`--check` for CI)
- `site/assets/receipt-check.js` — the browser verifier, used by that page
- `test/receipt.test.js` — 13 assertions, including "re-sealed forgeries are still caught by arithmetic" and "a receipt that scored nothing says so"
- `test/site-receipt.test.js` — 8 assertions that the browser verifier and the engine agree, and that the published page is not stale
- `receipts/*.json` — two real receipts, both dated, both verifiable
- `verify_receipt.py` — the second implementation, stdlib only; `python verify_receipt.py receipts/*.json`
- `test/python-parity.test.js` — 3 assertions that the two implementations agree on both receipts and on all eleven forgeries, case by case