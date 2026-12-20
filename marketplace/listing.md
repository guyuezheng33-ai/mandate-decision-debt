# Marketplace listing · 文案与截图脚本

上架界面以英文为主，下面英文可直接粘；中文只供核对。

## 1. 基础字段

- **Name**：Mandate — Authority Audit for Jira（37 字符，≤60；无 Atlassian/plugin/beta/add-on/app 禁词）
- **Tagline（短描述，≤130）**：Who approved this — and whether that approval still holds
- **Summary（搜索摘要，≤250）**：Mandate audits the authority behind each Jira work item: who authorised it, in which record, when, and if it still holds. A deterministic 0–100 debt receipt; missing, stale, unscorable evidence stay separate. Read-only, no model in scoring.
- **Category**：Productivity；次选 DevOps
- **Supported product**：Jira Cloud
- **Languages**：English
- **Support email**：guyuezheng33@gmail.com
- **Privacy policy**：https://guyuezheng33-ai.github.io/mandate-decision-debt/privacy.html（2026-12-20 起主链接；镜像 https://telegra.ph/Privacy-Policy--Mandate-12-08-2）
- **Security policy**：https://guyuezheng33-ai.github.io/mandate-decision-debt/security.html（镜像 https://telegra.ph/Security-Policy--Mandate-12-08）
- **Terms of service**：https://telegra.ph/Terms-of-Service--Mandate-11-23（仍 200；冲突处以 12-08 两页为准）
- **Pricing**：Free（收费会带 license，直接和"评审能装"冲突）

## 2. 长描述（英文，直接粘）

```
Every Jira item is supposed to rest on a decision: a page, a goal, a review trace. The
question a delivery lead actually needs answered is narrower and harder: who authorised
this, in which document, when was that document last changed — and does the authorisation
still hold today?

Mandate answers it as an authority receipt, not a dashboard.

Open any issue and the first screen is a verdict: CURRENT, NOT CURRENT, CONTESTED,
NO RECORD, or UNVERIFIABLE. Under it, four facts:

• Authorised by — the owner behind the decision.
• Last changed — the date the decision record was last edited.
• Recorded in — the exact page that authorises the work.
• Still valid — whether anything confirmed the decision after that change.

The reason line states the gap in one sentence ("1,703 days since it was granted · no
re-confirmation recorded"), and the Decision Debt score sits as a small chip in the
corner. The evidence stays the headline; the number is the footnote.

Expand "6 checks" and the chip can be taken apart. Six criteria, each marked counted,
clear, or not judged, each with its weight. The weights that counted must sum to the
number on screen; a score you cannot audit is just an opinion with a font.

The six criteria are facts, not model guesses:

• No mandate — no linked decision page and no goal.
• Change not propagated — the decision page was edited after work started, and nobody
  confirmed since.
• Conflicting mandates — two pages describe the same topic with different owners.
• Goal drift — the linked goal has ended, but the work is still moving.
• Repeated reversal — reopened twice or more with no new evidence.
• Single author, no review — one contributor, no second reviewer trace.

Where it differs from a status report: it distinguishes "absent" from "unknown". If a
permission is missing, a query times out, or a page cannot be parsed, Mandate suppresses
the finding and shows exactly which scope is missing — instead of painting the project
red for data it never saw. Coverage is always displayed, and when nothing is knowable it
refuses to produce a score: UNVERIFIABLE, NO SCORE. Unknown is not clean.

The project page holds the same line. PROJECT AUTHORITY prints coverage before the
score, then one row per item, each carrying its own verdict. An item with no score
names the edges it could not see. If the scan hits a per-load budget, it prints how
many items were scanned instead of averaging a missing half into a comfortable number.

Works as a Jira issue panel, a project page, a Rovo agent, and an MCP server. The same
three read-only actions return the same receipt inside Jira, in chat, and in your IDE.
The agent does not compute a score; it selects an action and restates the engine's rows,
coverage and caveats. One engine, four surfaces.

Mandate is read-only in this release. It never edits, transitions, or deletes anything,
and it never sends your data to an external model — scoring is deterministic and runs
inside Forge. The index is bounded by construction: two criteria are mutually exclusive,
so the scale has a fixed ceiling rather than an open-ended 100. Trace stamping exists
behind an optional write:jira-work scope that this release does not request; without it
the button is not rendered at all.
```

## 3. 中文核对（不必提交）

每条工作项都该能回答：谁授权的、在哪份文档、那份文档最后什么时候改的、今天还成不成立。Mandate 首屏是一张授权收据：先给判决（CURRENT / NOT CURRENT / CONTESTED / NO RECORD / UNVERIFIABLE），再给四格事实（授权人 / 最后修改 / 依据页 / 是否仍有效），分数只做右上角小注脚。六条判据可展开、可加总；看不到就抑制并说明缺哪条边，全不可知时拒绝出分。

## 4. Scope 合理性说明（逐条填进控制台）

**read:jira-work**
Needed to read issue keys, summaries, status, links and the timestamps that anchor every
finding (work start, reopen counts, issue completion).

**read:graph:issue:jira**
Needed to resolve issue → decision page and issue → goal edges. Without it the app cannot
distinguish "no mandate" from "mandate unknown".

**read:graph:page:confluence — deliberately not requested.**
A Jira-hosted app could not mint the cross-product Confluence token on the live site
(measured `401 Authentication Required`, then `UNAVAILABLE_TOKEN_ERROR`). An unused scope
is worse than an absent one, so the app reads Jira-native approval records instead; when a
page link appears, its date stays `unknown` rather than being invented. This matches
`manifest.yml` and `marketplace/check.js` (未申请跨产品 Confluence scope).

**read:graph:user:atlassian**
Needed to resolve contributor identity, so the app can count how many distinct people
authored or reviewed a decision page. No profile data is displayed beyond display name.
When the scope is not granted, P6 is suppressed and reported as unknown
(reviewTraces-scope-missing) — the app does not ask for team membership, because no check
needs a roster.

> The app requests no storage scope: the selected lens lives in the UI session only.
> There is nothing to persist, so nothing is claimed.

## 5. 截图与 highlights（官方规格）

源图：`submission/gallery/` live 实拍；标准化渲染在 `marketplace/listing-assets/`
（重生成：`python marketplace/prep-assets.py`）。

### 5.1 Primary screenshots（1840×900，caption ≤220 字符，附 alt text）

| 槽位 | 上传文件 | Caption（≤220） | Alt text |
|---|---|---|---|
| 必需图 1 | `primary-1-context.png` | Mandate receipt inside a live Jira issue: who authorised it, when, which record, and whether it still holds. | Screenshot of a live Jira issue showing the Mandate authority receipt for MOBL-57: NOT CURRENT, 1,703 days unconfirmed, owner Alana Grant, approved 26 Mar 2022. |
| 必需图 2 | `primary-2-checks.png` | Expand 6 checks to see each criterion counted, clear, or not judged, with its weight. | Screenshot of the expanded six-checks breakdown on MOBL-57, listing individual criteria and their weights. |
| 必需图 3 | `primary-3-no-record.png` | NO RECORD: no linked decision record or goal — the absence itself is the finding. | Screenshot of MOBL-56 with the NO RECORD verdict: zero authority records, no owner recorded, no linked decision record. |
| 可选图 4 | `04-live-context-mobl57.png` | Receipt embedded in the full issue context, beside the native Jira detail panel. | Screenshot of the full MOBL-57 issue view with the Mandate panel and native Jira details side by side. |
| 可选封面 | `00-cover.png` | Brand cover; not a site capture. | Mandate brand cover image. |

### 5.2 Rule of 3 highlights（title ≤50，summary ≤220，crop 580×330）

| # | Title（≤50） | Summary（≤220） | 裁切文件 |
|---|---|---|---|
| H1 | One receipt: who, when, which record, still valid | Every issue opens with an authority receipt instead of a dashboard: authorised by, approved on, recorded in, and whether the approval still holds. Stale authority prints the days unconfirmed. | `highlight-1-receipt.png` |
| H2 | Unknown is not clean — evidence stays separate | No record at all is reported as NO RECORD; unreachable evidence returns NO SCORE and names the missing scope. The app never paints a project green for data it could not see. | `highlight-2-no-record.png` |
| H3 | Six checks you can take apart and re-add up | Expand the receipt to six criteria, each marked counted, clear, or not judged with its weight. The weights that counted must sum to the score on screen, so the number can be audited rather than trusted. | `highlight-3-checks.png` |

> KAN-11 `UNVERIFIABLE · NO SCORE` 是离线 fixture，只用于本地 harness 彩排；
> 若任何位置出现，必须带 `Sample data` 标注，**不得冒充 live 截图上传**。

## 6. Privacy & Security 标签页（逐题粘贴）

- **Data stored by the app**：None. No app storage, database, or persistent files. Issue descriptions, comments, names and computed scores are recalculated on every read and never persisted.
- **In-memory cache**：Each Forge function instance keeps a cache of at most 60 seconds; entries are lost when the instance stops. The cache key includes the acting user's account id, so one user's entry is never served to another; no cross-installation or cross-tenant cache.
- **External services / remote hostnames**：None. The app makes no fetch or API call to any external host, third-party model, analytics or telemetry endpoint. All scoring runs inside the Forge runtime.
- **Personal data**：Only what the signed-in user can already see in Jira; access runs as that user (`asUser()`). Display names are shown; no profile data beyond display name.
- **Encryption / residency**：Data stays inside the Atlassian tenant the signed-in user can access; no PII is replicated externally. In-transit security is provided by the Forge/Atlassian platform.
- **Compliance certifications**：None held at this time.
- **Write access**：No write scope requested. The app cannot create, edit, transition or delete any Jira object; all remediation steps are performed by a human.
- **Scope justifications**：见 §4，逐条与 `manifest.yml` 一致。
- **Support channel**：guyuezheng33@gmail.com；文档：https://github.com/guyuezheng33-ai/mandate-decision-debt#readme 。

## 7. 提交前最后一分钟核对

- 隐私政策 / 条款 / 安装说明 URL 匿名可打开（已验 200）
- 图标 144×144 清晰，48×48 也能看清（已验尺寸）
- 三条 read scope 说明与代码真实使用一致；未申请 Confluence/team/storage/write
- listing 里没有"提升效率 X%"这类无样本数字，没有客户引语；真人试点为 N/A（未开展），故无任何试点结果可写
- production 版本装到干净站点后，第一条收据能在 10 秒内出现
- 截图数字与 `runs/real-audit-mobl-30.json` 可逐一对上；fixture 镜头带 `Sample data`

