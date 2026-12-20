# Product — Mandate

> This file is the single entry point for product intent. If it conflicts with README or
> marketing copy, this file wins. Method and formal model: `docs/PRODUCT-DEFINITION.md`.

## Theme card (frozen 2026-12-05)

1. **Theme** — Handover Pack.
2. **Protagonist** — the delivery lead who has just taken over a running project. Not an auditor; a successor.
3. **One-line value** — turn "can I keep going on this?" into a sheet that can be sent out today.
4. **The object the user gets** — one pack, three sheets, in this order: the sign-off sheet (9 ticks, and 3 blank signature slots that only get a name when all nine pass), the ask-first list (every owner the run can name, with the days since they last touched the page — one name on MOBL, and the sheet says one), then the item list (pick up / ask first / get it on record / cannot sort). No invented headcount: whatever the run can name is what the sheet lists.
5. **The one action demonstrable in 5 minutes** — open the project page, read the count band, name the person, copy or download the pack. All three sheets leave the screen as one Markdown file: the project page has copy/download buttons, and `npm run pack` produces the same file headlessly for a judge who never installs.
6. **Where the audit lives** — screen 3, a collapsed "why this split" block. The pack itself carries no audit vocabulary at all (asserted in `test/handover.test.js`): its header names the project and how many items were read, and that is the only provenance line. It never appears in the title, the tagline, the first screen or the first 30 seconds of the demo.
7. **Denominator** — real: 28 of 30 items carry no record, 1 expired 1703 days ago (live `MOBL` tenant, seeded demo, not a customer export); hours / rework / adoption = **not claimed** (pilot N/A, no study run).
8. **Rubric landing** — Tech: deterministic engine unchanged · Design: conclusion on the first screen, `unknown` stated explicitly · Impact: a named successor and a reusable pack · Innovation: from "judging one item" to "sorting three routes and opening a gate" · Presentation: end-to-end runnable, honest failure state.

## Change record

- **2026-12-05 — theme frozen (GATE 3).** Previous theme: authority audit for Jira ("who approved this, and does that approval still hold"). The audit is demoted to the evidence layer — it answers only "why this split", on screen 3. Criteria, weights, anchors, thresholds, profiles and the six-criteria engine are unchanged; nothing was deleted.