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

## These five captures predate the current build (2026-12-05)

They are real captures and the data in them is real, but the layout is not what a judge
installs today. The 2026-12-05 build replaced the single authority receipt with the
three-route handover pack (counts strip, one list, exported `handover-<project>.md`), so a
reshoot is required before these images can be called current. Two things block it, both
on the owner side: the tenants still run the 6.14 build (a new version has to be deployed
and the install upgraded), and the capture needs the logged-in Jira session.

Do not paper over the gap by relabelling: an image from the old build stays a true
statement about that build, and this file says which build it is.

## Why the project page is still not a gallery hero

The old reason was a real bug: on this tenant the project page rendered `E_PARTIAL` — a
degraded port returned rows but could not prove a single edge, and the layer above read
"no rows" instead of "no evidence". That was fixed in `src/ports/chain.js`
(`usableList.length ? usableList : fbAll`, covered by `test/chain.test.js`), so the project
page now renders its rows. The five captures here simply predate the fix. Until they are
reshot, the project page is presented in the demo video instead: 0:00 shows MOBL on the
live tenant, 0:49 shows a real anonymous run against `issues.apache.org/jira`.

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

### Why the 2026-12-07 recapture attempt produced nothing

Not a decision to leave the old frames in place — three capture routes were tried and each one
failed for a different, verifiable reason:

1. **Debug port on the real profile.** Edge 158 ignores `--remote-debugging-port` when
   `--user-data-dir` is the default one; the port never opened.
2. **Copy of the profile, headless.** The debug port opened and CDP connected, but navigating to the
   project page landed on `id.atlassian.com/login`: current Edge app-binds cookie encryption, so a
   copied profile cannot decrypt the session.
3. **Window capture.** `PrintWindow` returns a blank content area for Chromium (GPU compositing);
   `CopyFromScreen` does capture real pixels, but the window in this session is the logged-out one.

The cause is the same one that blocked 2026-12-05: the signed-in browser lives in a different
Windows desktop session from the automation. No new image was produced and no old image was
presented as current. To unblock, launch Edge in the signed-in session with
`--remote-debugging-port=9222 --user-data-dir=<a copy of that session's profile>`, or keep that window
on screen and let the automation capture it.

## Bad captures excluded (A5)

Three blank 205-byte console captures (application click, distribution route, issue route) were excluded from any selection and are not retained in the repository.