> **作废（2026-12-21）**：本文是 2:30 长片的计划稿，未执行。当前成片是 59.40s 的 `preview/video/handover-pack-live-final.mp4`，分镜见 `docs/VIDEO-CUT.md` §0b。

# 2:30 版视频 · 分镜、旁白与录制清单（制作前必读）

> **2026-12-16 决定：本方案不采用，保留作记录。** 交付的仍是 67 秒成片
> （`preview/video/handover-pack-80s.mp4`，2,953,058 B / 67.0s / 九段合成旁白 / 八镜），
> 理由三条：① 第 6 段（Rovo）要登录态、第 7 段（MCP 客户端调用）卡在租户管理员的 Expose tools 开关，
> 拍不到就不该写进旁白，而少这两段就只剩"无真人的屏幕录制"，比现在的片子强不到哪里去；
> ② 七段素材要重排时间轴、重录九段旁白、重改 `build-v3.py` 与 `mix2.py`，任何时长变化都会连锁
> 撞到 `test/video-size-consistency.test.js` 与四份文案，截止前只剩一次上传机会，不值得押在一个没渲染过的剪辑上；
> ③ 已验收的这一版过 `video:check` READY，换上它本身就是对现网旧剪的净改进。
> 下面旁白里的断言数已按现状改正（470 / 62 套）；`9/9 python parity` 这句在仓库里没有对应输出
> （`python verify_receipt.py` 打的是两份收据 `2/2`），若真要启用本方案，先按 `docs/RECEIPT.md` 改词。

现状：上线的是 `preview/video/handover-pack-80s.mp4`，67.00 秒，八镜合成旁白、无真人。
它的问题不是画质，是**前 30 秒没有"人"**，而评委通常只保证看前 3 分钟——我们必须在前 30 秒把
"这是谁的问题"和"这人手上有硬证据"同时说完。

本文件是重剪的施工图：每段时长、旁白逐字稿、要录哪个页面、录到什么程度算合格、以及改时长会撞到哪些断言。
**按本文件录制，不要临场改词**——旁白里的数字都要对着 `node verify.js` 与 `docs/RECEIPT.md` 再核一遍。

---

## 1. 结构（总长 2:30 · 决定性问题全部在前 3 分钟）

| # | 时间 | 画面 | 旁白（逐字） | 为什么在这里 |
|---|---|---|---|---|
| 1 | 0:00–0:08 | **真人出镜**，中景，光在正面，背景是一块屏（可虚焦） | I took over this project on Monday. Thirty items. Nobody wrote down why. | 8 秒建立"人 + 场景"，不占叙事 |
| 2 | 0:08–0:36 | 终端 + 收据页：`470 assertions` / `2/2 receipts` / `11 forgeries` 三行同屏（`python verify_receipt.py` 的实际输出是两份收据 `2/2`，不是 `9/9`） | Three things you can check without trusting me. Four hundred and seventy assertions across sixty-two suites. Two implementations — JavaScript and Python — that have to print the same receipt id. And eleven forged receipts: eleven caught, six of them re-sealed by someone who knew the algorithm. | Tech Impl 是并列时的第一顺位，必须最早 |
| 3 | 0:36–1:12 | 真机 MOBL 项目页整屏：判决带 `NO CALL · 4/8 scored` → 四栏 `0 / 1 / 3 / 4` → 八行明细 → 页脚 `8 of 25 requested scanned` | This is a real Jira project. Twenty-five items on the page, eight read per load — and the page prints that limit instead of hiding it. Four of eight could be scored. Twenty-eight of thirty carry no approval record at all. The one record that exists is seventeen hundred and three days old. | 问题本身，且所有数字都在屏幕上 |
| 4 | 1:12–1:42 | 按 `Copy pack` → 落盘的 `handover-mobl.md` 两屏（三张表）→ 收据页 `receipt.html` | Copy pack writes three sheets and one line — the thing you paste into the thread on Monday. Nothing is uploaded. The receipt is the part I care about: it carries the ruler, every criterion, and a content hash, so a stranger can recompute the same verdict offline. | 产物 + 可重算，这是护城河 |
| 5 | 1:42–2:02 | 收据页 `?break=1`：改一个权重 25 → 26，判定翻成 `NO CALL`；再演"改字节 + 重封 hash"仍失败 | Change one weight from twenty-five to twenty-six and the verdict flips to NO CALL. Change a byte and re-seal the hash, and the arithmetic still fails. There is no model in that path. | 反伪造是"科技实现"的实证 |
| 6 | 2:02–2:22 | Rovo 里问一句 → 回答带 owner / page / date / 一条 action；切 MCP 客户端一次调用 | Same engine, two more doors. In Rovo, ask why an item is flagged and you get the owner, the page, the date, and one next action. Over MCP, an editor calls the same three read-only tools. | 同时喂 Best Agents 与 Best MCP |
| 7 | 2:22–2:30 | 尾卡：`read-only · deterministic · NO CALL when it cannot tell` + 安装页 + 仓库 | Read-only, deterministic, and it says NO CALL when it cannot tell. Install link and source are on screen. | 收口，只留一句可复述的话 |

旁白总字数约 300，按 2.3–2.5 词/秒留了停顿；每段末尾留 0.4–0.6 秒静默再切镜（沿用 v6 的 `TAIL 0.72` 节拍）。

---

## 2. 录制清单（6 段素材 + 1 段真人）

| 素材 | 从哪来 | 合格标准 | 文件名 |
|---|---|---|---|
| **C1 真人开场** | 手机或笔记本摄像头，1080p 起，横向 | 正脸、能听清、8 秒一条说完不喘；背景不要出现别人的屏幕内容 | `preview/video/owner/coldopen.mov` |
| C2 三数字屏 | 终端跑 `node verify.js` / `node tools/receipt-tamper-demo.js`；再切 `receipt.html` | 三行数字在 1280 宽下完整可读，不裁字 | `preview/video/v3/numbers.mp4` |
| C3 项目页 | `https://one-atlas-ngpq.atlassian.net/jira/software/projects/MOBL/apps/<appId>/<envId>`（生产 6.37.0） | 判决带、四栏、八行、页脚 `8 of 25 requested scanned` 全部在画面内；**录之前先确认判决带数字仍是 `4/8 scored`** | `preview/video/v3/project.mp4` |
| C4 复制 + 落盘 + 收据 | 同一页面按 `Copy pack`，取回执 toast（3 秒）；再打开下载的 `.md`；再开 `receipt.html` | toast 里的数字与页面一致（`30 items · 3 of 9 release checks · first ask: Alana Grant`） | `preview/video/v3/copypack.mp4` |
| C5 篡改 | `receipt.html?break=1`，以及 CLI 改字节重封 hash 两条 | 能看到判定从 `SHIP`/`NO CALL` 翻转的那一帧 | `preview/video/v3/tamper.mp4` |
| C6 Rovo | Jira 顶部 Rovo，问 `Why is MOBL-57 flagged?`；再问 `Can we ship this release?` | 回答里必须出现 owner 名字、日期、`NO CALL` 或一条 action；不许出现"我无法访问" | `preview/video/v3/rovo.mp4` |
| C7 MCP | 任一客户端（Claude Desktop / Cursor）连 `mandate-mcp`，调一次 `get-issue-provenance` | 工具名、入参、返回对象三样同屏 | `preview/video/v3/mcp.mp4` |

真人素材统一规格（否则混流会花屏）：

```
ffmpeg -i coldopen.mov -vf "scale=1600:900:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x101418,fps=24" -c:v libx264 -pix_fmt yuv420p -c:a aac -ar 48000 -ac 1 preview/video/owner/coldopen-1080p24.mp4
```

---

## 3. 剪成片

现有管线：`preview/video/build-v2.py` 出无声画面并把每段时长/旁白起点写进 `timing.json`；`preview/video/mix2.py` 按偏移落旁白、混音、封装；旁白在 `preview/video/vo3/`。

做法（不改编解码参数，只加段）：

1. 复制 `build-v2.py` → `build-v3.py`，按 §1 的七段替换段表，输出 `preview/video/handover-pack-150s.mp4`。
2. 复制 `mix2.py` → `mix3.py`，旁白放 `vo4/v1..v7`（逐段一条，男声，48k mono 128k）。
3. 成片规格沿用：1920×1080 · 24fps · H.264 · 段内静止 · 段交界 0.34s 溶解 · 末级 `alimiter=limit=0.84`。
4. 首帧仍是产品页面或真人，**不要标题卡**。

## 4. 改时长会撞到的东西（必须同批改）

| 位置 | 现在写的 | 改完 |
|---|---|---|
| `test/video-size-consistency.test.js` | 断言 `docs/VIDEO-CUT.md` 的字节数、`docs/JUDGE-PACKET.md` 的 MB 数等于磁盘文件 | 换片后自动要求你改这两处，别绕过 |
| `docs/VIDEO-CUT.md` | `67.00 秒`、`2,953,058 字节`、八镜表 | 改为新时长/字节数 + 七镜表 |
| `docs/JUDGE-PACKET.md` | `1:07`、`2.8 MB`（多处） | 改 `2:30`、新 MB |
| `docs/STATUS.md` | `1:07`（4 处） | 同批改 |
| Devpost 视频字段 | YouTube `https://youtu.be/l3EcAeDM6vk`（1:07 / 67.02s，Public，可选 1080p） | 已完成：2026-12-21 上传并回填，`videoHost` PASS；标题里别写秒数 |

跑一遍：`node verify.js`（现在 470 条）→ 必须仍然全绿。

## 5. 不许做的事

- 不许把真人段换成 AI 头像或合成脸：这一段的全部价值是"这是一个真人做的产品"。
- 不许为了凑时长放慢镜头或加空镜：宁可 2:05，不要 2:30 的注水。
- 不许在旁白里出现屏幕上没有的数字。
- 不许用旧构建的截图冒充当前界面：录之前先看判决带，对不上就重录。
