# TWG live capture · owner procedure (Forge runtime)

Status 2026-11-28: the `source: "twg"` blocks in `docs/mcp-examples.md` are **fixture /
synthetic illustrations**, honestly labelled. A live Teamwork Graph capture requires the
Forge runtime on the installed site and is **pending owner action**. No fixture is called live.

## Why this is owner-side

The TWG port (`src/ports/evidence.twg.js`) reads the graph through the Atlassian GraphQL
endpoint **as the signed-in Forge app**, with the object-granular scopes the site granted.
That token only exists inside the Forge runtime on `one-atlas-ngpq.atlassian.net`; it cannot
be minted from a local REST script. So the capture must run where the app runs.

## Steps (owner)

1. On the installed site, open the Rovo agent / MCP client that calls `get-issue-provenance`
   for `MOBL-57` through the **TWG port** (not the REST fallback). Confirm the app is using
   `read:graph:issue:jira` + `read:graph:user:atlassian` (the shipped scopes).
2. Capture the **full unabridged** response payload (not the abridged doc excerpt).
3. Save it unmodified to `runs/live-provenance-mobl57-twg.json`. The payload's `source` field
   must read `"twg"` (the port self-reports it; do not hand-edit a REST/fixture payload to say twg).
4. Add a `## Call 1c — TWG live capture` block to `docs/mcp-examples.md` quoting the payload,
   labelled `source: "twg"` **live**, with the capture date.
5. Run `npm run submission` — `sourceHonesty` must stay green and the new twg block must be
   labelled live; `npm run matrix:live` should still show four-surface equality.

## Acceptance

- `sourceHonesty` 5/5 (every response block self-reports its true port).
- The new MOBL-57 twg block is labelled `live` and backed by `runs/live-provenance-mobl57-twg.json`.

## Counterexample (must FAIL)

- Taking the existing fixture/synthetic twg block and relabelling it `live` without a real
  Forge-runtime payload → `sourceHonesty` FAIL (fixture passed off as live). The gate rejects
  any block whose declared source contradicts its provenance.

## Slot

`runs/live-provenance-mobl57-twg.json` does **not** exist yet by design — creating it with
fabricated content would be fixture-as-live. It is created only by step 3 above.