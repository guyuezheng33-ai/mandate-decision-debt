# Bonus tracks — what qualifies, and where to check it

Codegeist 2026 pays four bonus tracks at $1,500 each, six winners per track (24 cash slots,
against 9 grand-prize slots across three categories). One entry can win **one** grand prize
**and one** bonus, so the bonus tracks are not a consolation bracket — they are where most of
the money is.

This page exists so a judge does not have to take a claim on faith. Every row points at a file
in this repository or a live surface, plus the command that reproduces it. Where the evidence is
thin, the row says so instead of stretching it.

Status of the app itself: `manifest.yml` at the submitted commit; production deployment
6.37.0; 470 assertions across 62 suites (`node verify.js`).

---

## 1. Best app built with Rovo / assignable agents

**What the track asks for:** an agent (or agent skill/action) that Rovo can run.

| Evidence | Where |
|---|---|
| `rovo:agent` module, key `mandate-context-auditor`, display name **Context Auditor** | `manifest.yml` §"入口 2" |
| System prompt shipped as a Forge resource, not inline text | `manifest.yml` → `resources: key: prompt, path: src/agent` → `src/agent/prompt.md` |
| Four conversation starters written as questions a delivery lead actually asks ("Can we ship this release — what would we be shipping on?", "Why is KAN-3 flagged?") | same block |
| The agent is not a wrapper over search: it calls three read-only actions and returns a verdict | `actions: get-issue-provenance, list-context-debt, trace-drift`; handlers in `src/agent/handlers.js` |

**Reproduce / inspect in 60 seconds:** open `manifest.yml`, find `rovo:agent:` — the three action
keys listed there are the same three the issue panel calls, so the agent answer and the panel
answer cannot drift apart. The prompt is a plain Markdown file in `src/agent/`.

**What this does not prove:** that Rovo ranks the agent well in a crowded tenant's agent list.
That is a platform behaviour we do not control.

---

## 2. Best app with Atlassian MCP

**What the track asks for:** the app exposes an MCP server so external clients (IDE, chat client)
can call it.

| Evidence | Where |
|---|---|
| `rovo:mcp` module, server key **`mandate-mcp`**, three tools, all read-only | `manifest.yml` §"入口 3" |
| The tool list is the action list, not a second implementation | `tools: get-issue-provenance, list-context-debt, trace-drift` |
| Client-side shape: endpoint, tool names, JSON input schemas, one worked example per tool | `docs/mcp-examples.md` |
| Endpoint construction: `https://mcp.atlassian.com/forge/<appId>`, appId = UUID part of `ari:cloud:ecosystem::app/...` | `docs/mcp-examples.md` §"How a client sees it" |
| End-to-end call from a third-party client: `initialize` → `tools/list` → three `tools/call`, all `200`, `source: "rest"` | `runs/mcp-live-2026-12-19.json` |

**Reproduce / inspect in 60 seconds:** `docs/mcp-examples.md` contains the JSON a client receives
and a sample call/response for each of the three tools. The responses are the same objects the
panel renders — one engine, three surfaces: panel, Rovo agent, MCP.

**What the live capture shows (2026-12-19, production app):** the official
`@modelcontextprotocol/inspector` client authorised against `one-atlas-ngpq`, then called all
three tools with no Forge context and no local fixture. `get-issue-provenance {issueKey:"MOBL-57"}`
returned `source:"rest"` with the stale-authority verdict (1703 days, owner Alana Grant);
`list-context-debt {projectKey:"MOBL"}` returned 8 items, 4 counted, `coverageRatio 0.5`;
`trace-drift {issueKey:"MOBL-57"}` returned `drifting:true`, 25 days since the mandate changed.
Raw request/response pairs are stored verbatim in `runs/mcp-live-2026-12-19.json`.

**What this still does not prove:** a call from *your* tenant. Each installation has its own
"Expose tools to MCP-compatible apps" switch, and that switch belongs to the installing admin.
Both of our sites now have it on (main `one-atlas-ngpq` since 2026-11-24, judge copy
`guyuezheng33` turned on 2026-12-19) — a fresh install elsewhere still ships off until its own
admin flips it.

---

## 3. Best app with Teamwork Graph integration

**What the track asks for:** the app reads or writes Teamwork Graph, not only REST.

| Evidence | Where |
|---|---|
| Two graph scopes requested, per object granularity: `read:graph:issue:jira`, `read:graph:user:atlassian` | `manifest.yml` → `permissions.scopes` |
| A dedicated graph port, not an if-branch inside the REST client: `customQuery(first:)` with the platform's 25-node page ceiling, per-edge capability map (`decisions` / `goals` / `reviewTraces` → required scope) | `src/ports/evidence.twg.js` |
| Degradation is explicit: a missing edge becomes `unknown` for that criterion and the panel prints which scope was missing, instead of silently scoring zero | `src/ports/evidence.twg.js` §capability message; `src/ports/chain.js` |
| A scope we tried and dropped, with the error, stays recorded: `read:graph:page:confluence` returned 401 / `UNAVAILABLE_TOKEN_ERROR` on 2026-11-24, so the `decisions` edge is **permanently** scope-missing and the test suite forbids quietly re-adding it | `manifest.yml` comment block; `test/scope-coverage.test.js` |

**Reproduce / inspect in 60 seconds:** `node tools/twg-provenance-check.js`. It prints `PASS`
with a captured payload, `FAIL` on a REST payload mislabelled as graph, and — today —
`INCOMPLETE`, because the live capture on the demo tenant has not been taken.

**What this does not prove (stated plainly):** we ship a graph port and the scopes to use it, and
the fallback path is what the demo tenant actually exercises. A captured graph response would
make this row as strong as rows 1 and 2; until that capture exists, this is a code-level claim.
Judge it as one.

---

## 4. Best Marketplace-published app

**What the track asks for:** published on the Marketplace, or **submitted for listing**.

| Evidence | Value |
|---|---|
| Listing | `1796581168`. The public page is **not live** while approval is pending — it returned 404 on 2026-12-19 |
| Review ticket | https://ecosystem.atlassian.net/browse/ECOHELP-192128 — supplied because the official bonus wording requires either a listing link or a review-ticket link. It is Atlassian-side and access-controlled; opening it with the vendor account prints `You do not have permission to view this space`, so outside readers may not be able to read it |
| Submitted | listing submitted **2026-12-05**; Privacy & Security responses submitted 2026-12-08 (`ECOHELP-194894`) |
| Vendor console, 2026-12-19 | `Visibility: SUBMITTED` (last updated 2026-12-07) · banner `This app is pending approval by Atlassian and cannot be edited` (links to `ECOHELP-192128`) · `Versions pending Marketplace approval: No versions to show` · `Rejected versions: No versions to show` |
| Versions on the listing | 6.14.0 = PUBLIC (released 2026-12-01 by `Marketplace Hub [Atlassian]`); 6.19.0 = PRIVATE (uploaded 2026-12-06). 6.37.0 exists only as a Forge production deploy and is **not** a Marketplace version |
| Distribution | Forge app, `Sharing with anyone` copy used for the judge install link because the listing is not public |

**Reproduce / inspect in 60 seconds:** the ids and dates above. The console strings were copied
verbatim from `marketplace.atlassian.com/manage/apps/1796581168` on 2026-12-19 while signed in as the
vendor account; the install path a judge uses today is the signed copy link on the repository front
page and the site.

**What this does not prove:** that review will complete before judging. It does not need to — the
track accepts "submitted for listing". The listing page is 404 until approval and the review
ticket is access-controlled, so the claim is not publicly inspectable even though the required
review-ticket URL is supplied for sponsor verification. The claim rests on the URL, ids, dates
and console wording quoted above, with the access limitation stated rather than hidden.

---

## How to describe this on the submission without overclaiming

One sentence per track, all defensible:

- **Agents** — *One Rovo agent, three read-only actions, same engine as the panel; prompt shipped as a versioned resource.*
- **MCP** — *One MCP server, three tools, documented client-side schemas; no second implementation to drift.*
- **Teamwork Graph** — *A dedicated graph port with per-edge scopes and explicit degradation; the live capture is still pending and `twg:check` prints `INCOMPLETE`, so this track is **not claimed**.*
- **Marketplace** — *Listing 1796581168, review ticket ECOHELP-192128, submitted 2026-12-05.*

## Which bonus we actually tick (2026-12-16, re-decided 2026-12-19)

One project can win **at most one bonus**, and every ticked track is a claim a judge may try to
falsify in ten minutes. So the field is a choice about *falsifiability*, not about appetite — but
because winning is capped at one, a second defensible tick costs nothing and buys a second way in.

Ticked on 2026-12-19: **MCP + Marketplace**. Teamwork Graph still not ticked; Agents is not ticked
either (its answer stays in the answer bank, unused).

| Track | Ticked? | Why |
|---|---|---|
| **Best app with Atlassian MCP** | **Yes — primary** | The only claim a judge can check without installing anything: three tool names, JSON schemas, captured request/response in `docs/mcp-examples.md`. |
| **Best Marketplace-published app** | **Yes — secondary, always ticked** | The track wording accepts "submitted for listing"; we have a listing id, a submission date and a review ticket, and review timing cannot embarrass the claim. If the form allows only one tick, MCP wins the slot. |
| Best Agents (Rovo) | No (answer kept in the bank) | One agent module, same engine, prompt versioned — defensible, but the field is crowded with agent-first projects and the slot is better spent on Marketplace. |
| **Best Teamwork Graph integration** | **No** | `node tools/twg-provenance-check.js` prints `INCOMPLETE` and the production read falls back to REST. Ticking it invites a judge to verify the one thing we cannot show. A named, dated gap is worth more than a tick. |

**What would flip TWG to "yes":** one captured graph response on the demo tenant with
`customQuery`, stored as `runs/live-provenance-*.json`, after which `twg:check` prints `PASS`.
Until that file exists, the answer is no — and the submission text says so out loud, which is
also why it stays credible on the other three.
