# GALLERY · five live captures across two tenants, no fixture

Rows 01–04 are captured from the live Jira tenant `one-atlas-ngpq.atlassian.net` (project MOBL),
2026-11-24 / 2026-11-28. Row 05 is a second clean tenant `guyuezheng33.atlassian.net` (project KAN),
captured 2026-12-01 to verify the app installs and renders a receipt on a fresh site. Every gallery
image below is a real screen capture; none is a fixture passed off as live.

| Gallery file | Source capture | What it shows | Kind |
|---|---|---|---|
| `00-cover.png` | `preview/devpost-cover.png` | 1200×630 submission cover (designed graphic, labelled as cover) | cover |
| `01-receipt-mobl57.png` | `preview/real-panel-mobl57-en.png` | MOBL-57 authority receipt: NOT CURRENT · 1703 days · Alana Grant · 26 Mar 2022 | live |
| `02-checks-mobl57.png` | `preview/real-panel-mobl57-en-checks.png` | MOBL-57 with the six checks expanded | live |
| `03-no-record-mobl56.png` | `preview/real-panel-mobl56-en.png` | MOBL-56: NO RECORD (the intended finding, not an error) | live |
| `04-live-context-mobl57.png` | `preview/real-screen-mobl57-en.png` | MOBL-57 full-screen in real Jira context (receipt panel + issue chrome) | live |
| `05-second-site-kan1.png` | `preview/real-panel-kan1-second-site.png` (same bytes as the gallery file; captured at `guyuezheng33.atlassian.net/browse/KAN-1`, 2026-12-01) | KAN-1 on a fresh tenant: NO RECORD receipt, 0 authority records, coverage 1/3, source rest | live |

## Why no live project-page image in the gallery

The project page module is live on MOBL, but on this tenant it renders partial evidence
(`E_PARTIAL`) and marks unconfirmed items `unknown` rather than inventing a score. That
honest-degradation state is preserved as evidence in `preview/real-project-live2.png`,
not promoted to a gallery hero image. The five gallery captures above are the issue-level
receipts, which render fully.

## Fixture frames in the demo video (not in the gallery)

The gallery above has no fixture image. The 80-second demo (`preview/video/handover-pack-80s.mp4`)
does contain two offline fixture panels. Both carry the product's own `Sample data` marker in the
panel footer (string `demo` in `src/ui/src/copy.json`):

- 0:28 — `KAN-3`, frame source `preview/shot-kan3.png`; footer `coverage 3/3 · source fixture · Sample data`
- 0:42 — `KAN-11` (`UNVERIFIABLE`), frame source `preview/shot-kan11.png`; footer `coverage 0/3 · source twg · Sample data`.
  `source twg` here is the fixture standing in for the graph port, not a live Teamwork Graph capture.

Timestamps and the rest of the cut: `docs/VIDEO-CUT.md` §0.

## Capture dates versus the shipped UI

Rows 01–04 were captured on 2026-11-24 / 2026-11-28, before the 2026-12-05 panel change that put
the one-line next action first and folded the authority receipt behind a disclosure row. They show
the same verdicts and facts, in the earlier expanded layout. The cover (`00-cover.png`) still carries
the earlier headline "Who approved this — and is it still valid?". Recapturing is an owner action.

## Bad captures excluded (A5)

Three blank 205-byte console captures (application click, distribution route, issue route) were excluded from any selection and are not retained in the repository.