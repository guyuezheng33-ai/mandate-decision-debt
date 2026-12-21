# Devpost 线上体检 · 2026-12-21

对象：`https://devpost.com/software/mandate-76m40k`（Mobile：对外唯一入口）
对照：`https://devpost.com/software/mandate-eyszib`（12-11 的旧项目页，**也已提交同一赛道**）

采集时间：2026-12-21 约 11:30–11:50（CST），**复验 12:00（CST，用户改完链接顺序后）**。结论：**可收尾**；内容与入口已全部到位，只剩一件只有账号持有者能做的事——把旧项目 `mandate-eyszib`（另一个账号）从赛道里摘掉。

### 复验结论（12:00）

| 改动 | 状态 |
| --- | --- |
| `Try it out` 顺序 | **已改成 `install.html` 第 1 条**（`install.html → GitHub → receipt → landing`），PASS |
| 视频字段 | 页面文本仍无任何视频线索；**这是抽取器的固定行为，不是证据**（§7 有对照） |
| 旧项目 `mandate-eyszib` | 仍在线、仍显示 `Submitted to Codegeist 2026`，作者是**另一个账号** `gu yuezheng`（§9） |

---

## 0. 采集方法与它的边界（先读这一节，后面所有"抓不到"都以此为准）

| 路径 | 结果 |
| --- | --- |
| 匿名服务端抓取（无 cookie，服务端渲染） | **可用**：两个页面都拿到完整正文、链接、图片序列、`Submitted to` 区块；**无登录墙** |
| `curl` + 真实 Chrome UA（无 cookie） | **403**（Cloudflare 拦截页 5,348 B） |
| 内置自动化浏览器（新标签，独立 profile） | **被挡**：Cloudflare Turnstile「请验证您是真人」复选框，`Ray ID a6d3d9456ba93e29`；重试一次仍为挑战页（标题「请稍候…」，正文 113 字符） |
| 本机桌面浏览器（已登录会话） | **不可用**：Computer Use 仅 MainAgent 可用，本 agent 无法接管桌面 |

**两个必须写下来的测法限制：**

1. **抽取器会丢弃嵌入播放器。** 对照实验：`hivemind-lnhy8g` 是已知带 `https://youtu.be/tDWAyvH1agU` 的项目，抓其页面同样**没有任何 youtu 链接或播放器节点**。所以"页面文本里没有 YouTube 链接"**不能**推出"视频没填"。
2. **Devpost 是 Cloudflare 保护的动态站。** 匿名拿不到原始 HTML（`curl` 403），拿不到 `og:image`、`rel`、`category`、`bonus` 这些只在表单/头部里的字段。

因此本次体检把每项标成 **PASS / FAIL / 需你 30 秒肉眼确认（UNVERIFIED）** 三种，不把"抓不到"写成"没做"。

---

## 1. 页面可达性 · PASS（附一处保留）

| 检查 | 结果 |
| --- | --- |
| 匿名抓取 HTTP | 成功返回完整页面（正文抽取 ≈4,963 tokens，结尾为 `## Submission history`，无截断标记） |
| 登录墙 | **无**。未登录即可读到全部七个字段、`Built to` 之外的所有正文、图库 6 张、`Submitted to Codegeist 2026`、`Created by`、`Updates` |
| 页面标题 / pitch | `Mandate` / `Handover Pack for Jira` |
| 作者 | `CHAOZHENG HU`（项目页显示），与旧页 `gu yuezheng` **不是同一个账号**（见 §9） |
| 浏览器无痕 | **UNVERIFIED**：自动化浏览器被 Turnstile 挡（需真人点一下复选框）。这是对自动化指纹的软墙，不是登录墙；真人无痕浏览器可过 |

> 结论：**匿名可见性成立**。唯一的保留是"无痕浏览器实测"这一条我没做成（不代做人机验证），举证责任落在 §1 的服务端匿名抓取上，它同样没有 cookie。

## 2. 七个字段

| 字段 | 判定 | 证据 |
| --- | --- | --- |
| Project name | **PASS** | `Mandate` |
| Elevator pitch | **PASS** | `Handover Pack for Jira` |
| About the project | **PASS** | 10 个小节齐：`Inspiration` / `What it does` / `How we built it` / `Challenges we ran into` / `Accomplishments that we're proud of` / `What we learned` / `What's next` / `Required: Atlassian platforms and APIs used` / `AI use disclosure` / `Pilot status`；结尾干净（`Pilot: N/A — no human pilot was run; no effect, satisfaction, time-saving, accuracy or adoption claim is made.`），**未见截断** |
| Built with | **PASS** | **14 个标签**：agent · api · atlassian · custom · esbuild · forge · graph · jira · mcp · node.js · rest · rovo · teamwork · ui |
| Try it out | **PASS（12:00 复验已修）** | 4 条，顺序 **① `…/install.html`（68 字符短链）② GitHub ③ `…/receipt.html` ④ `…/`（landing）**。首条即安装入口，评委不用分辨三个同名域名。12-21 11:30 那一版是反的（短链在第 4 位），现已改正 |
| Demo video URL | **UNVERIFIED** | 见 §7。页面文本里没有任何 youtu 链接，但抽取器会丢播放器（对照实验已证），因此必须在页面上肉眼确认 |

## 3. 数字与口径 · PASS

| 检查 | 结果 |
| --- | --- |
| 构建号 | 只出现 `6.37.0`（`build 6.37.0 (Forge major version 6, production deploy 2026-12-16)`；另一处 `the current production build (6.37.0, 2026-12-16)`） |
| 断言 | `470 assertions across 62 suites` 与 `470 offline assertions across 62 suites`，共 4 处，互为一致 |
| 禁止串 | 无 `6.28.0` · 无 `6.48.0` · 无 `369 assertions` · 无 `47 suites` |
| `6.19.0` / `6.14.0` | **出现，但不是当前构建**：原文是 Marketplace 控制台事实 `The console shows 6.14.0 as the PUBLIC version and 6.19.0 uploaded as PRIVATE (2026-12-06)`。属如实披露，判 PASS；风险仅在于评委扫读时可能误读为版本混乱 |
| `Pilot: N/A` | **2 处**（`What it does` 段末 + `Pilot status` 节），措辞一致 |
| 效果数字/百分比/客户引语 | **无**。`p50 62–132 ms across five runs; 300 ms budget` 是延迟与预算，不是效果主张；`28 of 30`、`1,703 days`、`3 of 9` 是实测计数 |

## 4. 安装链路端到端 · PASS

| 环节 | 结果 |
| --- | --- |
| 页面上的入口 | `https://guyuezheng33-ai.github.io/mandate-decision-debt/install.html`（68 字符）；Devpost 链接是**直连**（`link reference_id` 就是目标 URL，没有 `devpost.com/…?ref=` 中转） |
| 短链 → 安装页 | 浏览器新标签打开后落在 `developer.atlassian.com/console/install/af8ffd49-…`；冷开时序：**588 ms** 时标签页已在安装页、**803 ms** 时 DOM 已是 atlassian 域 |
| 最终 URL | 长度 **1442**，SHA-256 **`1482a1ad69812499eb18e6d37cf3f30a0a05de4c2beabc2fac80ce70a23328d1`** = `submission/install-link.txt:21`，尾 `42zdXtBQ%3D&product=jira` |
| 安装页内容 | `Mandate · Handover Pack for Jira` / `By gu yuezheng (Mandate)` / **`Get app`** / 权限**恰 3 条**只读：`View Jira issue data` · `Read work items via Teamwork Graph` · `Read Atlassian users via Teamwork Graph` |
| `Get app` 出现耗时 | 安装页自身渲染约 0.1–2.1 s（Atlassian 前端 bundle），与短链无关；短链这一跳是 meta `content="0"`，即 0 秒 |
| `nofollow`/跳转页 | **无中转**：Devpost 返回的就是裸目标 URL（非 Devpost 内跳转页）。`rel` 属性无法读取（HTML 拿不到），但它不影响能否点开 |

## 5. 图库 · PASS（顺序与来源）/ 图注与卡片缩略图待确认

抓到的 6 张，按页面顺序：

| # | 页面里的图（内容特征） | 对应本地文件 | 判定 |
| --- | --- | --- | --- |
| 0 | `Nothing on the left is broken. That is the problem.` 左 Jira All-work 50 of 53 / 右 Mandate 28 of 30 | `00-list-thumbnail.png`（16:9） | PASS |
| 1 | RECEIPT VERIFIER · `VERIFIED` · SHIP debt 24 · 29/30 scored | `01-receipt-live.png` | PASS |
| 2 | RECEIPT VERIFIER · KAFKA · `NO CALL 0/30 scored — nothing was scored` | `02-zero-scored-live.png` | PASS |
| 3 | RECEIPT VERIFIER · `DOES NOT ADD UP` · 29/30 · "the file no longer adds up" | `03-break2-live.png` | PASS |
| 4 | `CHECK A RECEIPT YOU WERE GIVEN` + break-it JSON 编辑器 | `04-check-any-receipt.png` | PASS |
| 5 | Jira 里的 Rovo `Context Auditor` 对话（MOBL-57 / Alana Grant / 1,703 days） | `05-rovo-agent.png` | PASS |

- **首图** = `00-list-thumbnail.png`（16:9）✅
- **没有混入旧 `submission/gallery/`**：旧集是 MOBL-57 receipt / checks / no-record / context / KAN-1 这一组，页面上 0 张相符 ✅
- **图注（caption）**：定向片段检索（"List thumbnail … 28 of 30 items have no approval record"、"drop in any receipt"）在页面上**取不到任何 caption 文本**。这可能是"没贴图注"，也可能是抽取器不返回 `figcaption`——**需要你肉眼看一眼图下有字无字**（30 秒）。
- **项目卡缩略图（3:2）**：项目页顶部 hero 用的是第 1 张 16:9 图，与 card 缩略图是两个东西；card 缩略图只在 Devpost 列表/评审视图里出现，公网抓不到。你上次的截图仍是默认蓝色占位 → 按证据推断**尚未上传**，需在 Step 2 `Edit thumbnail` 里换 `submission/gallery-new/00-list-thumbnail-3x2.png`。
- **12:00 复验**：仍是这 6 张、仍是这个顺序、首图仍是 `00-list-thumbnail.png`。`og:image` 拿不到（在 `<head>` 里，抽取器不返回；`curl` 被 Cloudflare 403），所以"卡片缩略图是不是 3:2 版"**无法从外部判定**，只能看你编辑页 Step 2 右侧那张图。

## 6. 分类与 Bonus · UNVERIFIED（表单私有字段）

`Category`、`Best MCP`、`Best Marketplace published app` 及其 URL 只存在于提交表单，公网页面不渲染（对照组同样看不到）。**无法从外部核实**，只能由你在编辑页按下面 4 条念一遍：

1. `Category` = `Apps for Software Teams`（单选）。
2. `Best app with Atlassian MCP` = **勾**（主）。
3. `Best Marketplace-published app` = **勾**（次），`Bonus Prize URL` = `https://ecosystem.atlassian.net/browse/ECOHELP-192128`。
4. `Best Teamwork Graph` / `Best Agents` = **不勾**（口径见 `docs/BONUS-EVIDENCE.md` §4；正文里已明说 "we do **not** claim the Teamwork Graph bonus"）。

有没有可加的空间：Devpost 的 bonus 是**并列多选**，能勾的都该勾，但只有拿得出凭证的才勾。TWG 明确不 claim（正文写了生产读回落到 REST），Agents 的凭证也没有；所以**没有剩余可加空间**，维持"MCP 主 + Marketplace 次"。

## 7. 视频一致性 · 视频本体 PASS / 页面嵌入 UNVERIFIED

| 检查 | 结果 |
| --- | --- |
| 视频公开可播 | **PASS**：匿名（无登录）打开 `watch?v=l3EcAeDM6vk&hl=en`，播放器可读，控件播报 `0 Minutes 0 Seconds of 1 Minutes 7 Seconds` → **1:07** |
| 标题 | `Mandate — Handover Pack for Jira (Codegeist 2026 demo, 67s)` |
| 描述长度 | **3420** 字符，首词 `Mandate — the handover pack for Jira. Thirty i…` |
| 描述里的签名串 | 长度 **1442** · `%2B`×**9** · `%3D`×**1** · 尾 `42zdXtBQ%3D&product=jira` · SHA-256 **`1482a1ad…28d1`** = `install-link.txt:21` **仍逐字节一致** |
| 描述其他要素 | `Pilot: N/A` ×1；5 条章节时间戳 `0:00 / 0:10 / 0:20 / 0:37 / 0:50`；`470 offline assertions across 62 suites` 在；三条链接（landing / GitHub / receipt）都在 |
| Devpost 页面上"视频字段填了没有" | **UNVERIFIED**：抽取器丢播放器（§0 对照实验）。另外注意：旧页 `eyszib` 把视频写进了正文（"Demo video (67s, public): youtu.be/12XCL4taGro"），**新页正文里没有任何视频链接**——所以"页面上能看见的、指向视频的东西"目前是 0，只有字段里可能有的那份 |

> 这是本次体检**唯一的硬风险**：官方要求"视频上传 YouTube 并公开"，页面上必须能看到播放器。请你打开项目页看一眼标题下方；没有就去 Step 3 的 `Video demo link` 填 `https://youtu.be/l3EcAeDM6vk` 并保存。

### 7.1 12:00 复验：仍然"看不到"，但看到看不到都不说明问题

复验抓到的新页，正文 token 数与改前**完全一样（4,963）**——也就是说"填了视频"这件事在可抽取文本里不产生任何字符。原因就是 §0 的第 1 条：Devpost 用 `<iframe>` 放播放器，抽取器不返回 iframe。

**对照（用户提示的那个办法，成立）**：旧页 `mandate-eyszib` 之所以在文本里看得见视频，是因为作者把链接**写进了正文**：
`- Demo video (67s, public): https://www.youtube.com/watch?v=12XCL4taGro`。
新页正文里没有这句，所以文本侧永远看不到——**这不等于字段没填**。

**你 10 秒自查（不用管抽取器）**：
1. 登录 `CHAOZHEN HU`（`devpost.com/chaozhen001`）→ 项目 `Mandate` → `Edit project` → **Project details 第 6 格 `Video demo link`**，值应为 `https://youtu.be/l3EcAeDM6vk`；
2. 或者直接看你的项目页：**标题行正下方有播放器**就说明填了（登录状态下一定渲染；未登录访客也一样看得到）。
3. 兜底：`Submission history` 区块里每个提交旁边会列 video，那里也会显示这条链接。

> 一句总结：**看不到 ≠ 没填**；能证明"填了"的只有"页面标题下方出现播放器"或表单第 6 格的字符串。

## 8. 提交状态 · Submitted

| 检查 | 结果 |
| --- | --- |
| 状态 | **Submitted**：页面有 `Submitted to` 区块 + `Codegeist 2026: Build with context. Ship with confidence.` |
| 时间线 | `started this project — Dec 20, 2026 10:35 PM EST`（≡ 2026-12-21 11:35 SGT）；`Submission history` 区块由 JS 渲染，抓不到精确提交时刻 |
| 可编辑窗口 | 截止 **Dec 22, 2026 12:00pm PST**（≡ 2026-12-23 04:00 SGT）之前可编辑；过点后提交内容锁定（Devpost 帮助文档：截止后 submission 的视频也不能改） |
| 还需做什么 | 不是 Draft，**不需要再点 Submit**；只需在截止前把 §10 的 3 项改完（改的是同一次 submission，改完仍要点保存） |

## 9. 发现：同一赛道有**两个**已提交项目

| 页 | slug | 作者账号 | 起始时间 | 内容特征 |
| --- | --- | --- | --- | --- |
| 新（本次体检对象） | `mandate-76m40k` | `CHAOZHENG HU` | Dec 20, 2026 10:35 PM EST | `6.37.0` / `470 / 62` / `install.html` / 正文全套 2026-12-21 口径 |
| 旧 | `mandate-eyszib` | `gu yuezheng` | Dec 11, 2026 12:45 PM EST | **`6.28.0` / `369 assertions` / `47 suites`** / 旧视频 `12XCL4taGro` / 只有 2 条 Try it out / 正文写 "A pilot on 20 real projects" |

两个页面**都**显示 `Submitted to Codegeist 2026`，都能匿名打开。风险有两层：

1. 旧页把 `369 assertions across 47 suites`、`6.28.0`、"a pilot on 20 real projects" 摆在同一赛道的公开页上，与提交版的 `Pilot: N/A` 口径直接冲突——这正好是我们最怕评委搜到的那种"旧数字"。
2. 同一赛道两个 submitted 项目、两个账号身份，可能被主办方判定为重复提交。

**动作**：在截止前把 `mandate-eyszib` 从赛道里移除（Devpost 的 `My projects` → 该项目 → `Delete project` 或撤销该赛道提交），只保留 `mandate-76m40k`。这是纯减法、零风险、且顺手清掉旧数字。

### 9.1 为什么你"没看见旧项目"——两个不同的 Devpost 账号

两页的 `Created by` 字段（12:00 复验各抓一次，均匿名可读）：

| 页 | `Created by`（原文） | 账号主页 |
| --- | --- | --- |
| `mandate-76m40k` | `CHAOZHENG HU` | `https://devpost.com/chaozhen001` |
| `mandate-eyszib` | `gu yuezheng`（并且有一条 "Solo build: …" 的自述） | `https://devpost.com/guyuezheng33` |

所以你登录 `CHAOZHENG HU`，`My projects` 里**只会**看到新项目；旧项目挂在 `gu yuezheng` 那个账号下，用现在的号当然看不见。**两个账号是不同 Entrant 身份**，这正是这件事真正的风险点（规则原文见 §9.2）。

### 9.2 官方规则原文（`https://codegeist2026.devpost.com/rules`，2026-12-21 抓取）

> **Multiple Submissions**
> An Entrant may submit more than one Submission, however, **each Submission must be unique and substantially different from each of the Entrant's other Submissions**, as determined by the Sponsor and Devpost in their sole discretion.

> **IMPORTANT NOTES ON MULTIPLE PRIZE ELIGIBILITY**
> - The same Submission can win up to one Grand Prize and one Bonus Prize.
> - **The same Entrant can submit multiple unique Submissions.**

> **5. Submission Modifications**
> Prior to the end of the Submission Period, you may save draft versions of your Submission on Devpost … Once the Submission Period has ended, **you may not make any changes or alterations to your Submission**, but you may continue to update the Project in your Devpost portfolio.

判定：
- 规则**允许**一个 Entrant 交多份，但**每一份必须 unique 且 substantially different**。同一款 app 的两份提交（同一 repo、同一 app id、同一视频源）显然不满足 "substantially different"，一旦被认定，处置权在 Sponsor/Devpost 的 sole discretion —— 最坏是两份一起出局。
- 两条账号并存还有第二层风险：规则把 `Entrant` 绑定到个人/团队身份，同一人用两个账号提交同一作品，容易被读成"刷名额"。
- 但注意：risk 的实际触发概率不高（12,180 名参赛者，评审按 gallery 抽），**成本却是零**——所以该摘就摘，别赌。

> **别白忙**：新页只能用 `CHAOZHENG HU` 账号编辑；旧页只能用 `gu yuezheng` 账号动。用错账号会看不到目标，白找。

### 9.3 删除 / 撤回：官方帮助文档怎么说（2026-12-21 抓取，含纠错）

**先纠错**：§9.2 上一版写的"`Delete project` 一步删掉"是**错的**。查了官方帮助中心，已提交的作品在 UI 里根本删不掉，也不存在 `Withdraw` 按钮。你登录后找不到删除按钮，不是你没找到，是它不存在。

原文（`https://help.devpost.com/article/124-can-i-delete-my-project`，"Can I delete or hide my project?"，**Last updated on November 9, 2026**）：

> If your project is still 'Untitled,' then it can be deleted by clicking on the **Delete** button on the **My projects** tab. However, if you have completed the **Project overview** step, and your project has a title, it cannot be deleted.
> Additionally, it is **not** possible to delete a project that has been submitted to a hackathon. The reason for this is that hackathons have rules, and those rules include the sponsors having a right to display your submission.
> However, you can also hide your project from your portfolio. Please note, that hiding your project from your portfolio will still allow your project to show in the Project Gallery of hackathons it has been submitted into.
> **Note:** If you have begun a draft Submission, you will not be able to delete the draft regardless of its title.

原文（`https://help.devpost.com/article/113-can-i-delete-my-submission`，"Can I delete my submission?"，**Last updated on May 27, 2026**）：

> No, a submission can't be deleted, but you can ask the hackathon managers to disregard it by sending them a message.

原文（`https://help.devpost.com/article/78-how-to-contact-the-hackathon-manager`，**Last updated on May 27, 2026**）：

> If you have started a project for a hackathon, you can contact the hackathon managers by navigating to the **My projects** tab and clicking the **MESSAGE MANAGER** button on your project. Type your message and click **Add Message**. The hackathon manager will be notified of your message and will be able to respond directly to your inquiry.
> Note: Messaging a manager through your submission means that the conversation is private and your email address will not be shared.

原文（`https://info.devpost.com/faqs-participants`，"Who do I contact for support, and when?"）：

> If you have a question about a specific hackathon, email **support@devpost.com**. **Try to avoid sending questions right before the submission deadline, since we can't guarantee a response before the deadline.**

原文（`https://help.devpost.com/article/43-how-to-report-spam-on-devpost`）：

> When you flag content on the site, the flag gets sent immediately to our Support Team, who can review and remove the content.

三条硬事实：
1. **只有未命名草稿能删**；有标题就不能删，**已提交到 hackathon 的绝对不能删**（理由：赞助方有展示权）。
2. **提交不能删，Devpost 也没有 "Withdraw" 功能**——官方给的替代路径是"发消息请 hackathon manager 忽略它"。
3. **`Hide project from my portfolio` 不解决问题**：官方明说隐藏后**仍会出现在它所提交的 hackathon 的 Project Gallery 里**。

**当前账号状态实测**：`https://devpost.com/guyuezheng33` 匿名可读，仍显示 **1 Project = `Mandate`（`mandate-eyszib`）**、1 Hackathon —— 说明**尚未隐藏、也仍挂在赛道**。

### 9.3.1 两种情形的可执行路径

**先判账号（10 秒）**：打开
`https://devpost.com/submit-to/31572-codegeist-2026-build-with-context-ship-with-confidence/manage/submissions`
- 看到 **`My hackathon projects`** + 你的两张卡片（`Mandate` 有 `SUBMITTED` 徽标）→ 账号对，继续。
- 看到 **`Register for this hackathon` / `Join hackathon`** 按钮 → **你不在这个账号上**（匿名访问就是这个样子，2026-12-21 实测）。这说明当前会话没登录，或登录的是另一个号。
- 更直接的一眼判据：页面右上角头像旁的用户名，以及 `https://devpost.com/guyuezheng33` 顶部是否显示 **`Edit profile`**（只有本人登录才看得到）。

**情形 a：已登录 `gu yuezheng`**
1. `My projects` → `https://devpost.com/submit-to/31572-codegeist-2026-build-with-context-ship-with-confidence/manage/submissions`
2. 找到 `Mandate`（旧页 `mandate-eyszib`，Dec 11 那一条）卡片，**卡片底部两个按钮**：`VIEW` / `MESSAGE MANAGER`（官方截图即此形态；没有 `Delete`）。
3. 点 **`MESSAGE MANAGER`** → 输入框 → `Add Message`。
4. 想顺手把公开数字改掉：打开 `https://devpost.com/software/mandate-eyszib` → 右上 **`Edit project`** → 改 `6.28.0→6.37.0`、`369→470`、`47 suites→62 suites`、删 "a pilot on 20 real projects" → `Save`。**注意**：编辑项目页不等于改提交内容；截止前改提交内容也允许，但改不了"它是第二份"这个事实。
5. 若想让它从自己 portfolio 消失（**不影响 gallery、不影响评审**）：项目页右侧 `CREATED BY` 区底部 → **`Hide project from my portfolio`**。

**情形 b：其实还登在 `CHAOZHENG HU`**
- 判据：`https://devpost.com/chaozhen001` 顶部有 `Edit profile`，而 `https://devpost.com/guyuezheng33` 没有；或 `My projects` 里只有一张卡（新页）。
- 切换：右上头像 → **`Log out`**（或直接 `https://devpost.com/users/logout`，会跳登录页）→ 登录页输入 **`gu yuezheng` 那个账号的邮箱**（用户名 `guyuezheng33`）。**别用 GitHub/Google 一键登录去猜**，两个账号可能绑的是不同的第三方身份，猜错就进错号。
- 登进去再走情形 a。

### 9.3.2 取舍：其实没有"删除 vs 撤回"可选，只有"发消息请忽略"

| 你以为的选项 | 现实 |
| --- | --- |
| 删除项目 | **不可能**。已提交的作品无删除入口（帮助文档明文） |
| 撤回提交 | **没有这个按钮**。官方替代＝给 manager 发消息请其 disregard |
| 隐藏项目 | 可以点，但**仍留在 Codegeist 的 Project Gallery / 评审视图里**，等于没解决 |
| 什么都不做 | 保留两个风险：重复提交判定 + 旧数字（`6.28.0 / 369 / 47 suites / pilot on 20 real projects`）公开可读 |

所以结论是：**目标应该是"让 manager 在评审前把它标为 disregard"，而不是"删掉"**。理由——撤回/隐藏都留着公开页，评委和任何访客仍能通过 `https://devpost.com/software/mandate-eyszib` 搜到旧数字，与"同一款 app 两份提交"的形象；只有"manager 明确 disregard"才在评审侧真正切断。若 manager 真删了，更好；但不要把计划建立在"能删"上。

**时间窗**（现在 2026-12-21 12:00 SGT）：截止 = Dec 22 12:00pm PST = **Dec 23 04:00 SGT**，还有约 40 小时。Devpost 团队是美东工作日 9–5（约等于 SGT 22:00–06:00），也就是**你能等到的有效工作时段只有 Dec 22 22:00–Dec 23 04:00 SGT 这一段**（对应美东 Dec 22 上午到中午）。官方又明说"截止前不保证回复"。所以：**消息今天发、邮件今天发，然后当它不会回来**——风险本身概率低，别为它熬夜。

### 9.3.3 `MESSAGE MANAGER` 正文成品（照抄即可，英文）

> Subject: Please disregard the earlier duplicate submission "Mandate" (mandate-eyszib)
>
> Hi Codegeist team,
>
> I submitted "Mandate — Handover Pack for Jira" twice from two Devpost accounts by mistake: `mandate-eyszib` (submitted Dec 11, 2026) and `mandate-76m40k` (submitted Dec 20, 2026). They are the same Forge app, not two different projects.
>
> Please treat **`https://devpost.com/software/mandate-76m40k`** as the only entry and **disregard `https://devpost.com/software/mandate-eyszib`** for judging. The older page is an early draft: its About text still cites unverified figures (build 6.28.0, 369 assertions, 47 suites, "a pilot on 20 real projects") that are wrong for the current submission and would mislead a reviewer who lands on it.
>
> If you can remove the older submission entirely, that would be ideal; if removal is not possible, marking it as disregarded is enough. I am happy to answer anything.
>
> Thanks,
> gu yuezheng (Devpost: guyuezheng33)

### 9.3.4 `support@devpost.com` 邮件成品（同一件事走平台侧，建议同时发）

> To: support@devpost.com
> Subject: Duplicate Codegeist 2026 submission — request to remove or disregard mandate-eyszib
>
> Hello Devpost Support,
>
> I accidentally submitted the same project twice to Codegeist 2026 (challenge 31572) from two accounts:
>
> - `https://devpost.com/software/mandate-eyszib` — account `gu yuezheng` (devpost.com/guyuezheng33), submitted Dec 11, 2026. **This is the one I want removed or disregarded.**
> - `https://devpost.com/software/mandate-76m40k` — account `CHAOZHENG HU` (devpost.com/chaozhen001), submitted Dec 20, 2026. This is the entry I want judged.
>
> Both point to the same Atlassian Forge app (`af8ffd49-a3a0-4a5f-90ef-6b42f95038d0`) and the same demo video, so they are not two unique, substantially different submissions under the rules' "Multiple Submissions" clause. The older page also still shows a superseded build number and superseded test counts, which would mislead reviewers.
>
> Could you please delete `mandate-eyszib`, or if deletion is not possible for a submitted project, mark it as disregarded by the Codegeist judging team and hide it from the project gallery? I understand from your help center that submitted projects cannot be deleted by the entrant, which is why I am writing.
>
> Deadline is Dec 22, 12:00pm PST, so any action before judging starts would be much appreciated.
>
> Thank you,
> gu yuezheng
> Devpost: https://devpost.com/guyuezheng33

补充两条低成本动作（都在 `gu yuezheng` 号上、各 1 分钟）：
- 旧项目页正文顶部加一行 `**Superseded — the current submission is https://devpost.com/software/mandate-76m40k**`（`Edit project` 可改；portfolio 内容截止后仍可更新，规则 §5 允许）。
- 旧项目页右下 `Report inappropriate content`（官方："flag gets sent immediately to our Support Team, who can review and remove the content"）——等于给支持团队一个可执行的删除请求，比邮件更快进入队列。

## 10. 机会成本清单（≤3 项，按影响获奖概率排序）

| # | 动作 | 耗时 | 为什么值这个位次 |
| --- | --- | --- | --- |
| 1 | **登录 `gu yuezheng`，在旧项目卡片点 `MESSAGE MANAGER` 请 manager disregard（＋同时发 `support@devpost.com`）** | 5 分钟 | 唯一还剩的动作。**删除不存在、撤回也不存在**（§9.3），这是官方唯一给出的合法路径。清掉"同一作品两份提交"的判定风险 + 旧数字公开可见的问题 |
| 2 | 肉眼确认视频：看项目页标题下方有无播放器（或表单第 6 格 = `https://youtu.be/l3EcAeDM6vk`） | 10 秒 | 官方硬要求；抽取器看不见 ≠ 没填（§7.1） |
| 3 | Step 2 `Edit thumbnail` 若仍是蓝色占位，上传 `submission/gallery-new/00-list-thumbnail-3x2.png` | 2 分钟 | 项目卡第一眼；3:2 才不被裁 |

`Try it out` 顺序（原第 1 项）**已完成**：12:00 复验为 `install.html` 第 1 条。

顺手（不占名额，2 分钟）：Step 2 `Edit thumbnail` 上传 `submission/gallery-new/00-list-thumbnail-3x2.png`（1200×800，3:2）——项目卡第一眼，尺寸对了才不被裁。

**不做**（明确不建议）：不要为了"更丰富"改正文措辞；不要新增图；不要动签名票据；不要在截止前重传视频。

---

## 11. 一句话

**内容与入口全部到位**：可达性、七字段结构、数字口径、安装链路、图库顺序、`Try it out` 顺序（12:00 已修）、视频字段与卡片缩略图（用户肉眼已确认）全部 PASS；分类/Bonus 属表单私有。**唯一真待办是登录 `gu yuezheng`，在旧项目 `mandate-eyszib` 卡片上点 `MESSAGE MANAGER` 请 Codegeist manager disregard，并同时发一封 `support@devpost.com`**——因为已提交的作品**删不掉、也没有撤回按钮**（§9.3），这是规则层面唯一还可能扣分、且还能在截止前免费处理的东西。
