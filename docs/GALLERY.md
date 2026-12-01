# GALLERY · five live captures across two tenants, no fixture

Rows 01–04 are captured from the live Jira tenant `one-atlas-ngpq.atlassian.net` (project MOBL),
2026-11-24 / 2026-11-28. Row 05 is a second clean tenant `guyuezheng33.atlassian.net` (project KAN),
captured 2026-12-01 to verify the app installs and renders a receipt on a fresh site. Every gallery
image below is a real screen capture; none is a fixture passed off as live. The former fixture
project-page image (`04-project-sample.png`, labelled `Sample data`) was **removed** on 2026-11-28 (A5).

| Gallery file | Source capture | What it shows | Kind |
|---|---|---|---|
| `00-cover.png` | `preview/devpost-cover.png` | 1200×630 submission cover (designed graphic, labelled as cover) | cover |
| `01-receipt-mobl57.png` | `preview/real-panel-mobl57-en.png` | MOBL-57 authority receipt: NOT CURRENT · 1703 days · Alana Grant · 26 Mar 2022 | live |
| `02-checks-mobl57.png` | `preview/real-panel-mobl57-en-checks.png` | MOBL-57 with the six checks expanded | live |
| `03-no-record-mobl56.png` | `preview/real-panel-mobl56-en.png` | MOBL-56: NO RECORD (the intended finding, not an error) | live |
| `04-live-context-mobl57.png` | `preview/real-screen-mobl57-en.png` | MOBL-57 full-screen in real Jira context (receipt panel + issue chrome) | live |
| `05-second-site-kan1.png` | second-tenant live capture, `guyuezheng33.atlassian.net/browse/KAN-1` (2026-12-01) | KAN-1 on a fresh tenant: NO RECORD receipt, 0 authority records, coverage 1/3, source rest | live |

## Why no live project-page image in the gallery

The project page module is live on MOBL, but on this tenant it renders partial evidence
(`E_PARTIAL`) and marks unconfirmed items `unknown` rather than inventing a score. That
honest-degradation state is preserved as evidence in `preview/real-project-live2.png`,
not promoted to a gallery hero image. The four gallery captures above are the issue-level
receipts, which render fully.

## Bad captures excluded (A5)

Three 205-byte blank captures were excluded from any selection:
`preview/edge-appclick.png`, `preview/edge-distribution2.png`, `preview/edge-issue-approute.png`.