# COMPETITORS · named, checked, and dated

Checked against public Atlassian Marketplace listings and vendor docs on **2026-11-28**
(second pass: capability-level verification for B6). Feature claims below come from each
vendor's published listing / docs; we did **not** install or benchmark these apps.
"Does not advertise" means the capability is absent from the published feature set, not a
claim about internals.

The point of this page, in one sentence: **they give you a place to record a decision and
assume you will record it; Mandate starts from the issues you already have and answers the
question nobody recorded — where are the 28 with no record at all.**

The three nearest neighbours all **create new approval events**. Mandate reads the record
that already exists behind each item, and refuses to score what it cannot see.

## 1. Group Sign-Off: parallel Multi-Approvals — Werkstack GmbH

- Listing: https://marketplace.atlassian.com/apps/1211104/group-sign-off-parallel-multi-approvals
- Vendor page: https://www.werkstack.dev/products/group-sign-off
- Lineage: originally Polscheit (PSIT), development taken over by Werkstack GmbH in 2026
  (https://www.werkstack.dev/blog/werkstack-continues-the-apps-you-rely-on).
- **What it does:** parallel / conditional multi-person approvals attached to workflow
  transitions; M-of-N quorum per approver group; delegation, timeouts, auto-transitions;
  **full decision history**; JQL-searchable decision state (e.g. `fieldname.pendingBy =
  currentUser()`); optional e-signature re-authentication. Cloud, Data Center, Server.
- **Precise distinction (verified 2026-11-28):** Group Sign-Off audits **who approved and
  whether they approved** — its unit is a vote on a transition, recorded in decision history
  and searchable by JQL. It does not advertise any measure of whether an *already-granted*
  approval still covers in-flight work after the authority record was edited.
- **What Mandate does instead:** reads the approval record that already exists (a Jira issue
  with `MANDATE / approved / owner`, or a linked page), computes P2 as
  `lastEdit − workStart` plus absence of confirmation, and prints `unknown` with a named
  missing edge when the record has no readable date. No new vote, no workflow change.

## 2. Approval Path for Jira — Warsaw Dynamics

- Listing: https://marketplace.atlassian.com/apps/1220490/approval-path-for-jira
- Vendor page: https://app.approval-path.com/
- **What it does:** multi-step approval definitions with conditional routing (JQL, budget,
  fields); sequential / parallel steps; approve from Jira, JSM, Slack, email; delegation,
  reminders, escalation; dashboards, KPIs and audit trail; a **Rovo agent** that answers
  "what waits for my decision" and can approve / reject / vote in chat (admin opt-in),
  with Rovo actions marked "via Rovo" in the audit trail. Cloud Fortified.
- **Precise distinction (verified 2026-11-28):** Approval Path's Rovo surface manages the
  **approval queue and process** (counts, approval rate, median time, stuck approvals); its
  audit trail records approval events. It does not advertise an audit of whether an
  already-granted mandate still authorises the work that depends on it.
- **What Mandate does instead:** the Rovo agent and MCP tools restate the same deterministic
  six-row result the panel prints; no model sits in the scoring path; a missing scope becomes
  a named `unknown`, never a confident paragraph. The question is not "who must approve"
  but "does the old approval still cover this work".

## 3. SealDoc — Electronic Signatures & Audit Trails — be4 Software

- Listing: https://marketplace.atlassian.com/apps/2595855992/sealdoc-electronic-signatures-audit-trails
- Vendor docs (Revert on Edit): https://be4.software/sealdoc/docs/signatures
- **What it does:** two-component e-signatures (Jira session + signer affirmation + personal
  PIN, 21 CFR Part 11 style), six signature meanings; SHA-256 content hash + snapshot at
  signing time; append-only hash-chained audit log with HMAC sealing and gap detection;
  safety classification (ASIL / DAL / IEC 62304) with per-class quorums; **Revert on Edit** —
  when signed content changes (hash mismatch), all active signatures are auto-revoked and
  the revocation is logged with reason "content changed". Runs on Atlassian Forge.
- **Precise distinction (verified 2026-11-28):** Revert on Edit protects **the signed
  document itself**, and it **requires a prior signing ceremony** (PIN + affirmation).
  It answers "was what was signed altered?". It does not advertise a measure of whether
  the *work that depends on* an altered record has re-confirmed — and teams without a
  signing ritual get nothing from it.
- **What Mandate does instead:** no prior signature required. It measures whether in-flight
  work re-confirmed after the authority record changed (`lastEdit − workStart` + absence of
  confirmation), derives evidence from artifacts teams already produce, and prints `unknown`
  when it cannot see enough. The single optional write is one idempotent re-confirm comment
  (`mandate:dd-<8hex>`), not a compliance signature.

## 4. DecisionChain — Meridaxa Software (added 2026-12-04, nearest neighbour)

- Listing: https://marketplace.atlassian.com/apps/291389670/decisionchain (verified 2026-12-04).
- Version 2.0.0, released 2026-11-11, 1 install at check time. Paid/Commercial.
- **What it advertises (verbatim highlights):** "Preserve decision evidence and review what changes";
  register a statement, rationale and criticality with evidence bindings and an immutable digest;
  "Compare immutable native evidence versions and their recorded timestamps and hashes";
  "Review downstream impact — inspect review severity, changed evidence and the explicit dependency
  path to a historical decision." Decision content stays in Forge hosted storage; no AI or external
  backend; screenshots explicitly marked synthetic.
- **Precise distinction (verified 2026-12-04):** DecisionChain requires an **explicitly declared
  dependency path** and a registered decision with rationale/criticality; its unit is a change to
  *evidence that was registered in DecisionChain*. It reviews what changed in the recorded evidence
  and the declared dependency. It does not advertise measuring an **undeclared** authority gap on an
  ordinary work item — i.e. whether a mandate recorded in a Jira issue or page still covers work
  that started before the record was edited, with no confirmation after — nor a three-valued
  evidence rule that suppresses findings when a scope is unreadable.
- **What Mandate does instead:** reads the artefacts teams already produce (Jira approval issue,
  page link, goals, review traces) with no registration step; P2 is a date diff plus absence of
  confirmation, not a declared dependency review; `unknown` suppresses a criterion and prints a
  named gap; `NO SCORE` is published instead of a zero. **Overlap is real** (both care about
  decisions vs downstream work after a change) — the distinction is mechanism and evidence policy,
  not the absence of the problem.

## 5. Decision Register for Jira — SynapseWorks (added 2026-12-04)

- Listing: https://marketplace.atlassian.com/apps/2445040497/decision-register-for-jira (verified
  2026-12-04). Version 2.3.0, 2 installs, free.
- **What it advertises (verbatim):** "Automatically track and audit delivery-impacting changes
  across Jira issues"; highlights changes to estimate, priority, ownership, due date and release
  adjustments in an auditable register; configurable ranges, CSV export, table view.
- **Precise distinction:** this tracks **field-level changes in issue history**, not the validity
  of an authorisation record. An estimate change is not an authority gap. No three-valued evidence,
  no `NO SCORE`, no agent/MCP surface is advertised.
- **What Mandate does instead:** audits the decision record behind the work, not the work's own
  field churn.

## Adjacent, not the same product

- **Seal Docs** (https://marketplace.atlassian.com/apps/1729892988/seal-docs) is Confluence
  document control (Draft → In review → Approved → Published, watermarked PDFs). It shares
  the word "Seal" and the Forge platform, but its unit is a *controlled document*, not a
  Jira work item's authority. Do not confuse the two listings.

- **Handoff Pulse — Shift Handover for Jira** (Vireltix; Marketplace app 3926526090, v2.0.0
  released 2026-09-28, paid via Atlassian; listing checked 2026-12-12) is the closest product
  by name: it creates and carries forward *typed* shift handovers — a person fills in owner,
  priority, blockers, risks, next actions and links the issues, and unresolved items are carried
  into the next shift. The unit is a form a human writes; the evidence is what that person
  chose to type. Mandate's unit is the record that already exists on the item: nothing is typed,
  nothing is carried, and when no record can be read it returns `NO SCORE` instead of an empty
  form. The two are complementary rather than competing — Handoff Pulse hands over shift state,
  Mandate shows which of the handed-over items still rest on an approval nobody has re-confirmed.

## Prior Codegeist winners as a judging frame (verified 2026-12-04)

These are **past winners, not competitors**. They are listed because judges compare against what
won before; the point is to state where Mandate sits on the same axes, not to claim equivalence.
Sources are public posts/listing pages checked this date; details not on those pages are not asserted.

| Past winner | Source (checked 2026-12-04) | What it shows about the judging bar |
|---|---|---|
| **Secure Notes for Jira** — 2025 1st place, Software Teams | Winner's public GitHub profile (`vzakharchenko`), Atlassian 2025 winners post via daily.dev | Enterprise depth wins: custom Forge SQL ORM for audit logs, Zero Trust boundary, later Atlas Camp talk on Forge SQL observability. Depth of implementation is rewarded, not just a working demo. |
| **AI Backlog for Jira** — 2025 3rd place, Software Teams + Best Rovo Apps | Author post on Atlassian Community (forum 3202762) | A concrete daily ritual (backlog grooming) plus an agent surface won both a category prize and a bonus. This supports our read that a real workflow + a real `rovo:agent` is a strong combination. |
| **YardMaster** — 2025 Global Runner-Up | Winner's LinkedIn post referencing the official Atlassian winners blog | A specific industry workflow (yard/warehouse logistics) mapped onto Jira + Forge + AI. Specific audience beats generic framing. |
| **Frank.** — 2025 1st place, Business Teams; **FleetOps** — 2025 1st place, Specialized Industries | Atlassian 2025 winners post via daily.dev | One winner per category; the three categories are judged separately. Our submission targets **Software Teams**, the same category as Secure Notes and AI Backlog. |

**Where Mandate sits on those axes (author's reading, not a predicted score):**

- **Implementation depth:** a deterministic engine with three-valued evidence, structural ceiling, four identical surfaces and a public falsifiable method note — comparable in kind (not magnitude) to the depth the 2025 first-place winner showed.
- **Specific audience:** delivery leads defending a decision in review — narrower than "all teams", which the 2025 winners' specificity suggests is the right shape.
- **Real workflow + agent:** the Rovo agent restates a receipt rather than computing; it is a real `rovo:agent` module, which addresses the same agent-surface axis that won AI Backlog its bonus.
- **Known gap against this bar:** the 2025 winners had shipped products and public talks; Mandate's human pilot and real-site calibration are not done (owner items). We do not claim parity on measured impact.

## One-line positioning

Group Sign-Off and Approval Path audit **who approved, and whether they approved**.
SealDoc revokes signatures **when the signed content changes** (and requires a prior signing).
**Mandate audits whether the approval that already exists still covers the in-flight work
that depends on it — no prior signature, no new vote — and says `unknown` when it cannot
see enough to answer.**

## 5. Handoff Receipt — Dangel Studio (added 2026-12-05)

- Listing: https://marketplace.atlassian.com/apps/78864803/handoff-receipt-assignee-change-tracking-for-jira
- **What it does:** reads the issue **changelog** and prints the handoff trail newest first — who passed the issue to whom, how long each person held it, and the status it changed hands in; the current holder is read from the issue, never guessed; incomplete history shows unknown time instead of a guess, and truncated counts are labelled as lower bounds. Free, Forge-hosted, zero storage, nothing to configure.
- **Precise distinction (verified 2026-12-05 against the public listing):** it answers *who held this item and for how long* from custody history. It does not ask whether an approval record still covers the work, it has no project-level view, and it never refuses to sort — an unknown duration is printed, not withheld.
- **What Mandate does instead:** asks the different question (does a record still cover this item, and when was it last confirmed), refuses to score what it cannot read, and delivers one three-sheet pack for the whole project rather than a per-issue trail.
