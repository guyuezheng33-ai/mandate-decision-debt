# gallery 上传清单（12-16 定稿）

七张图，全部是**线上页面的真截图**或**真机截图**，没有设计稿充当产品图，也没有把旧构建当现值。
每张后面的 `Kind` 必须原样抄进 Devpost 图注——评审分不清"截图"和"渲染图"时，先怀疑的是我们。

> 2026-12-21 增补第 6 张 `06-mcp-live-call.png`：原六张没有任何 MCP 画面，而本提交勾选的 bonus 是
> **Best app with Atlassian MCP**。这张是真实客户端调用本 app MCP server 的实拍，属于补证，不是凑数。

## 顺序与图注（按 Devpost 上传顺序）

| # | 文件 | Devpost 图注（英文，直接抄） | Kind | 拍摄日期 / 来源 |
|---|---|---|---|---|
| 0 | `../gallery-1212/thumb-side-by-side.png` | **List thumbnail.** Left: Jira's own All-work view — nothing looks broken. Right: the same project read by Mandate — 28 of 30 items have no approval record. Nothing on the left is broken; that is the problem. | live capture, two real screenshots side by side (1200×630) | 12-13 |
| 1 | `01-receipt-live-3x2.png` | The receipt re-derives itself in your browser: hash, per-item debt, project totals, release call — no request sent. | live capture of `receipt.html` | 12-16 |
| 2 | `02-zero-scored-live-3x2.png` | A receipt that proves nothing still verifies. 30 items, 0 scored, `debt null`, `unknown` — and the page says so. | live capture of `receipt-zero-scored.html` | 12-16 |
| 3 | `03-break2-live-3x2.png` | Break it yourself: one weight 25 → 5 **and** the hash re-sealed. The seal passes, the arithmetic does not, and it names the item. | live capture of `receipt.html?break=2` (a demo the page performs on a real receipt) | 12-16 |
| 4 | `../gallery-1212/g4-check-any-receipt.png` | Drop in any receipt this engine wrote — including one we never gave you — and it is re-derived in the tab. | live capture | 12-12 |
| 5 | `../gallery-1212/g5-rovo-agent.png` | Ask in Jira, get both clocks and a named owner: "changed 20 days ago · approved 1,703 days ago · Alana Grant re-confirms MOBL-57." | real Jira Rovo conversation screenshot (1280×960, 1× pixels) | 12-13 |
| 6 | `06-mcp-live-call.png`（仓库外：项目文件夹 `submission/gallery-new/`） | **MCP, called for real.** The same three read-only tools from an official MCP client: `get-issue-provenance` on MOBL-57, a 4,668 ms round trip in the call log, and a response carrying `"ownerName": "Alana Grant"`, `"daysSinceUpdate": 1703` and `"source": "rest"` — the same numbers the panel shows. | real screen capture of the MCP Inspector client calling the live MCP server (1938×1038) | 12-21 |

第一张（页面主图）用 `site/assets/jira-page.png`：12-13 真机整屏裁切，判决带 `NO CALL 4/8 scored`、
四栏计数、八行判定都在同一张图里。**它是 12-13 的构建**，页脚之后又改过（页脚去重与行首孤点），
所以图注写 `captured 2026-12-13`，不要写 "current build"。若要换成 12-16 的构建，需要 owner 在真机上重截一次。

## 为什么是这个顺序

1 与 2 挨着放：先给"能自己重算"，紧接着给"重算通过不等于好消息"——主动自曝短板比自夸更能说明校验不是摆设。
3 是唯一一张"我们让你亲手弄坏它"的图，评审看完会知道这不是录屏剪辑。
5 放最后：它是唯一一张"人在 Jira 里问一句、产品作答"的画面，视觉上最弱，但把 Impact 从"没人用过"变成"在真站点里被问过一次"。

## 不要做的事

- 不要把 `?break=1` / `?break=2` 的截图说成"证明我们的加密最强"。这两张证明的是**页面会拒绝不成立的算术**，不是密码学。
- 不要用 `preview/` 下的 fixture 帧充当 gallery。当前成片（59.40s）里**没有 fixture 帧**，MCP 那镜（0:40）也是真实客户端调用。
- 不要为了凑数放第 8 张。七张的分工已经覆盖：冲突（0）→ 自证（1）→ 自曝（2）→ 可破坏（3）→ 对陌生人成立（4）→ 有人在用（5）→ MCP 被真客户端调用（6）。第 6 张是为 bonus 补证，若哪天 bonus 不再勾 MCP，这张可以撤。

## 文件在哪

- 本轮新截：`docs/gallery-1216/`（`receipt-live.png` 等为 2560px 全页原图，`*-3x2.png` 是裁到 3:2 的上传版）
- 12-12/12-13 既有：`docs/gallery-1212/`
- 落地页同源图：`site/assets/jira-page.png`、`gap-left.png`、`gap-right.png`、`site-ranked.png`