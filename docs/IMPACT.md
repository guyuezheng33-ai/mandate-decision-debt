# Impact thesis and pilot — Mandate

This page is judge-facing. It separates three things that are easy to blur in a hackathon
submission: the impact we intend, the measurements that would prove it, and the evidence we
actually have today.

**Status line, read this first:** the impact model and the pilot instrument are real and
runnable. External delivery teams have **not** been run through the human pilot yet, so no
quote or time-saving claim appears in the submission. We *have* run the engine against a live
Atlassian demo tenant: the measured audit below is a live-instance sample with its scope and
limits stated.

---

## 1. The problem, stated as a decision gap

A work item is not authorised by its status. It is authorised by a decision record: a Confluence
page, a goal, a review trace. Delivery breaks when that record changes and the work keeps going:

- the page was edited on **2026-08-14**;
- work started on **2026-06-20**;
- nobody confirmed after the edit;
- the ticket still says `In Review`, and every stand-up re-asks a question the toolchain cannot
  answer.

The cost shows up in three mechanics, none of which needs a percentage to be real:

- **handover restarts old arguments.** The person who inherits the project re-opens decisions that
  were settled, because the settlement was never written where the work lives;
- **rework hides its own reason.** When an item is rebuilt, nobody can find the trade-off that was
  made the first time — so it is made again, possibly differently;
- **the review question has no citable answer.** "Why is this still allowed to ship" is answered
  from memory, and memory is not evidence.

That is not a stale-document problem. It is an **authority gap** between a decision and the work
that depends on it. Status dashboards aggregate work; they do not audit the authority behind it.

### 1b. Measured on a real site (first run 2026-11-24; the saved run is from 2026-11-28)

We ran the same REST port the panel uses against a live Atlassian demo tenant
(`one-atlas-ngpq.atlassian.net`, project `MOBL`, 30 most recent issues, company-managed). The project
is a seeded demo, not a customer export; it is a live instance, not a benchmark population.
The exact run is saved at `runs/real-audit-mobl-30.json` and reproducible with
`LIMIT=30 node scripts/real-audit.js`.

| Result | Count (of 30) |
|---|---|
| No approval record at all (`missing`) | 28 |
| Record exists but expired (`stale`) | 1 |
| Current / contested | 0 |
| Not scorable (`unknown`) | 1 |

The only recorded approval (`MOBL-57` → `MDEMO-2`) is **1,703 days old** (approved
2022-03-26, owner Alana Grant) and has never been re-confirmed. The receipt therefore says
`NOT CURRENT`, not because a page is missing, but because the approval itself outlived its
review window.

The one unscorable item (`MOBL-27`) has a linked page record whose last-edited date could not be
read, so it returns `NO SCORE` instead of inventing a date. That is the intended behaviour, not a
failure to hide.

What this sample does **not** prove: it is a seeded demo tenant, one project, 30 issues, and
REST-only, so goals and review traces are `unknown`. It is not a benchmark of all Jira sites.
It is evidence that the authority gap is observable on a live instance, and that the tool reports
`missing`, `stale` and `unscorable` separately instead of collapsing them into a single "risk" number.

### 1c. A Monday without Mandate, on the run we can show

Who: the delivery lead who takes over `MOBL` on a Monday. This is a role, not a person we interviewed,
and `MOBL` is a seeded demo project, not a customer. Every number below points at a file and line
(line numbers as of 2026-12-05).

1. Jira shows 30 items with ordinary statuses: 25 To Do, 3 Done, 1 Accepted, 1 Architecture Review
   (`npm run impact:contrast`, line "workflow statuses"). Of the 28 items with no approval record,
   24 are To Do, 3 Done and 1 Architecture Review. Nothing on those screens says which items carry a record.
2. Without the app, the only way to find out is to open each of the 30 items and follow its links.
   28 have no record to follow (`runs/real-audit-mobl-30.json` lines 9–12).
3. One item, `MOBL-57`, links an approval record owned by Alana Grant, dated 2022-03-26, 1,703 days
   before the run, with no re-confirmation (`runs/real-audit-mobl-30.json` lines 3196, 3203, 3205,
   3209, 3210, 3211). That is the one conversation the successor actually needs to have.
4. One item, `MOBL-27`, links a page on another site whose last-edited date cannot be read
   (`runs/real-audit-mobl-30.json` lines 3296, 3303, 3308, 3309). By hand, this looks like "has a page";
   the product says it cannot sort it.
5. With the app, the same facts arrive as one file: release sheet 3 of 9, one name to ask, 0 to pick up,
   1 to ask first, 3 to get on record, 4 that cannot be sorted (`preview/pack-en.md` lines 3, 5, 18–19,
   21–30; that file is byte-for-byte the `handover-mobl.md` a real download produced on 2026-12-09). It is
   one page of the project — `This page shows 8 of 8 items`, because the REST scan caps at 8 per load — so
   the pack says 8, not 25; the offline path (`npm run pack` on `runs/real-audit-mobl-30.json`) prints the
   same three sheets for a saved 30-item run.
6. On a second, empty site the first item opened (`KAN-1`) reads `NO RECORD`, coverage 1/3, source rest,
   instead of a clean bill (`docs/INSTALL-SECOND-SITE.md` lines 11, 13, 23, 26).

What this does not show: how long the manual route takes, or whether a real successor would act
differently. Those are what the pilot in §5 would measure, and it has not run.

## 2. Who this is for

Primary user: **delivery lead / program manager** who owns a release or a multi-team workstream
and has to defend "why is this still allowed to ship" in a review.

Secondary users, all named by role rather than by team:

- **PMO / portfolio owner** deciding which work still serves a goal on the books;
- **engineering lead** receiving a "next action" that must be executable, not another report;
- **QA / compliance manager** who needs the page, the dates and the gap, not a sentiment;
- **the person inheriting someone else's project** — the handover case this build is aimed at.

Explicit non-users: teams looking for velocity forecasting, performance ranking or a generic
AI summary of Jira. Mandate does none of those.

## 3. The behaviour we intend to change

| Today | With Mandate | Why it matters |
|---|---|---|
| "It's approved, I think" | Receipt: who, which page, when, still valid | The answer becomes a citation, not a memory |
| Search Confluence for the page and reconcile dates | Open the issue, read four facts | Time to evidence falls; no new process |
| A stale approval is found in a release review | The issue is flagged before review | Rework moves earlier and gets cheaper |
| "We should re-confirm" in a meeting | One named next action + copyable audit note | The fix has an owner and a paper trail |
| A dashboard says "0 findings" because a scope is missing | `UNVERIFIABLE · NO SCORE` | Silence is not reported as safety |

The product's only ask is one comment when a decision is re-confirmed. It introduces no new form,
no new field and no new ritual; the evidence already exists in Jira, Confluence and goals.

## 4. Outcomes and how they would be measured

These are the four outcomes the pilot is designed to test. They are deliberately narrow enough to
falsify.

| Outcome | Instrument | Unit |
|---|---|---|
| **O1 · Faster provenance** | Time from task start to a correct owner + page + date | seconds |
| **O2 · Faster validity judgement** | Time from seeing the receipt to a correct `current / not current` answer | seconds |
| **O3 · Higher confidence** | Self-rated confidence in the answer, 1–5 | points |
| **O4 · Correct escalation** | Did the participant choose the right next action (re-confirm vs close vs investigate)? | 0/1 |

We do **not** measure "reduced rework" or "hours saved" in the pilot. Those require a longitudinal
site study and would be a fabricated number at this stage.

## 5. Pilot design — 5 participants, 10 issues

The protocol is this section; consent language is in `pilot/CONSENT.md` (the separate protocol
document `08_真人测评协议.md` is no longer kept). Runnable kit in [`../pilot/`](../pilot/):
`scorecard.csv` (20 rows), `ground-truth.csv` (researcher-filled, source-backed), `CONSENT.md`,
`TIMING-SHEET.md`, `quotes.md`. The row count is the gate: `pilot/scorecard.csv` stands at **0/20 rows filled** (2026-11-28, unchanged), so no comparison or percentage is written until real rows exist.

**The gate is now a command, not a promise.** `npm run pilot:stats` reads the sheet and prints either the three descriptive sentences or `INCOMPLETE` plus exactly what is missing. It refuses to print a median below three filled observations per condition and three distinct participants — `test/pilot-stats.test.js` pins that refusal, including the case where only the baseline half has run. The earlier validator was removed for always printing INCOMPLETE against an empty sheet; this one is different in kind: it has a passing path, and the path is exercised by a synthetic six-row fixture in the tests.

**If the calendar is tight, run the 3×2 slice instead of the full 5×4.** Three participants, two tasks each (one baseline, one Mandate), same four questions, same ground truth filled beforehand. Six filled observations clear the statistical gate above and nothing more: the output is a median pair and an out-of-three count per condition, no percentages. A smaller run reported as a smaller run is worth more than a five-person design that never happens. The step-by-step runner (who to recruit, what to read aloud, where each number goes, and the three rules against staging it) is in [`docs/PILOT-RUN.md`](PILOT-RUN.md).

Design in one paragraph: five participants, each handling **four tasks** (20 observations total,
10 per condition), two in the **baseline** condition (Jira search + Confluence search as they
normally work) and two in the **Mandate** condition. Conditions are assigned so that no participant
sees the same issue twice, and across the five participants each issue appears in both conditions.
The task is identical in both conditions: name the authorising owner, the decision record, the last
change date, and whether the approval still holds. Ground truth is filled by the researcher from
page history and the Jira timeline **before** the session, never from the product's output.

Primary analysis is descriptive: median seconds to the four-part answer per condition, plus the
count of correct answers per question. Confidence is recorded per session but is not part of the
tool's output, so it is not quoted as a median. With N=5 we do not report p-values or percentages.
If the direction is consistent, the claim is "in a five-person pilot, the median time to a correct
provenance answer was X seconds with Mandate vs Y seconds with the current process" — and only if
X and Y come out of `npm run pilot:stats`.

**Stop rule:** if fewer than three participants complete both conditions — or either condition has
fewer than three filled observations — the pilot is reported as incomplete and no comparison is
made. Five is the design ceiling, not a minimum; `npm run pilot:stats` is the gate that counts,
and it refuses below three-plus-three. Incomplete evidence never becomes a sentence in the video.

## 5c. External anchors — the requirement is not invented here

Four published regimes already require a decision or a change to be traceable. Mandate maps to the
**category of requirement**, not to a certification outcome:

| Regime | The requirement category it corresponds to |
|---|---|
| ISO 27001 (2022) | A.8.32 *Change management* and A.5.1 *Policies for information security* — changes are authorised and the authorisation is retained |
| IEC 62304 | §8 *Software configuration and change control* — every change traceable to an approved request |
| SOX §404 (ICFR) | Change authorisation and documented evidence of who approved what, retained for review |
| ITIL 4 / ISO 20000 | Change enablement: the decision record is part of the change, not a separate wiki page |

What this table does **not** claim: that Mandate helps anyone pass an audit, or that any of these
frameworks prescribes a Jira app. It claims the demand side exists on paper, so a delivery lead does
not have to invent a reason to keep decision records current.

## 6. What would make the impact claim stronger after the pilot

1. **A second site.** One team can be a fluke; two teams with different Confluence hygiene is a
   pattern.
2. **A holdout.** Ten issues the product was not tuned on, scored blind by the team's own owner.
3. **A repayment event.** One stale approval re-confirmed, with debt moving down because the
   evidence changed — not because the threshold moved.
4. **A false-positive review.** Every finding a participant judged wrong gets written down; the
   product's precision claim depends on it.

## 7. Adoption path (why this can ship beyond the demo)

- **Forge, read-only by default.** No write scope, no stored content, no external model in the
  scoring path. `write:jira-work` ships disabled; the only write is an opt-in, idempotent trace
  comment.
- **No migration.** It reads the links, pages and goals a team already has. If a scope is missing,
  it degrades and says which criterion was suppressed.
- **Four surfaces, one contract.** Issue panel for the daily user; project page for the owner;
  Rovo agent for a question in chat; MCP for the editor. Same engine, same six rows, same action.
- **Proportional scopes.** Issue and page edges plus user identity; no team roster, no admin
  scope. The permission request is explainable in one sentence.

## 8. The honest boundary

Mandate cannot tell you whether a decision was **good**. It tells you whether the authority behind
the work is **still on record, still current, and still owned**. That is a narrower claim than
"AI understands your project", and it is the claim the product can defend under audit.
