# VIDEO-CUT · 评审视频剪辑点（脚本与分镜）

> **CURRENT 成片（2026-12-21）**：`preview/video/handover-pack-live-final.mp4` · 59.40 s · 3,196,506 B · 1920×1080 · 30fps · H.264 CRF19 · −16.0 LUFS / TP −1.5 dBFS · 16 条英文字幕烧录（单行、落在底部黑带内）· 七镜全为**真实屏幕录屏**（六镜 Jira 内、一镜真实 MCP 客户端；无卡片、无静帧、无 fixture 帧）。底部 84px 系统任务栏已裁除，改为统一黑带。YouTube `https://youtu.be/QNTwayknMes`（0:59，Public）。分镜见 §0b。

> 基线 2026-11-28。本文件只给时间轴、旁白要点、字幕要点、素材来源与重做标记；**不在此导出 MP4**。
> 每个画面数字都能回查到 `preview/pack-en.md`（真实导出件）、`runs/real-audit-mobl-30.json` 或 `docs/GALLERY.md`；回查不到的结论标「未验证」。
> 旧 90 秒片（88.08s · 9 场景）已于 2026-12-05 删除——它讲的是"审计可不可信"，与本作冻结后的接手主题不符。§3 的镜头对照只作素材沿用记录。


## 0b. 当前成片分镜（CURRENT · 2026-12-21 · 59.40 s）

`preview/video/handover-pack-live-final.mp4`：59.40 秒 · 3,196,506 字节 · 1920×1080 · 30fps · 英文合成旁白（同一音色，七段）+ 英文字幕烧录（16 条，单行）。**七镜全部是真实运行的屏幕录屏**：前六镜是 Jira 里的页面（浏览器 150% 缩放录制，正文约 26px），第七镜是官方 MCP Inspector 客户端真实调用本 app 的 MCP server；不含排版卡片、不含静帧、不含 fixture 帧；每屏 Jira 页脚为 `coverage 1/3 · source REST`。每镜底部裁掉 84px 系统任务栏后补等宽黑带，字幕落在这条黑带里，UI 不被遮挡。

| 时间 | 时长 | 画面 | 旁白要点 |
|---|---|---|---|
| 0:00.3 | 8.0s | `one-atlas-ngpq` 上的 MOBL 项目页，判决带 `CAN WE SHIP? NO CALL 4/8 scored`，地址栏为项目 URL | This is Mandate, a Forge app running inside Jira / It reads project MOBL over Jira REST, and asks one question: can we ship? |
| 0:08.2 | 7.6s | 同一页，发布清单 9 条判据全展开，`certainty 32%`，页脚 `8 of 25 requested scanned · REST caps at 8 per load` | The release sheet shows what is still unchecked / Zero confirmed, four with a gap, certainty 32% |
| 0:15.75 | 5.9s | 点开 MOBL-57 的 AUTHORITY RECEIPT，滚到 `AUTHORISED BY Alana Grant` / `APPROVED ON 26 Mar 2022` | Open the work item and the panel follows / authorised by Alana Grant, in March 2022 |
| 0:21.5 | 8.6s | 收据全文：`1703`、`NOT CURRENT`、`This approval is out of date`、`STILL VALID No — stale`、`6 checks` | 1,703 days, never re-confirmed / Still valid: no. It names exactly who to ask |
| 0:30.15 | 9.9s | MOBL-53 面板：六项检查全列，四条 `not judged` + 两条 `clear 0`，`coverage 1/3 · source REST` | The next item has no record at all / Four of its six checks come back not judged |
| 0:40.06 | 8.8s | 官方 MCP Inspector 客户端（`localhost:6274`，`Connected (1460ms)`）：左栏三工具 `get-issue-provenance` / `list-context-debt` / `trace-drift` 与 `READ-ONLY` `IDEMPOTENT` 标记；填入 `MOBL-57` 点 Execute，右栏 `TOOLS/CALL get-issue-provenance` 由 `PENDING` 转 `4668ms OK`，Results 里 `"ok": true`、`"ownerName": "Alana Grant"`、`"daysSinceUpdate": 1703`、`"certainty": 0.21`、`"source": "rest"` | Same three tools, called from an MCP client instead of the panel / Three read-only actions, and a response that says where every number came from |
| 0:48.95 | 9.7s | 回到项目页，`8 of 25 requested scanned`、`THIS SITE, RANKED`（7 projects scanned）、四条 `NO CALL` | Every number carries its source / Real Jira, real clicks, no mock-ups / Mandate: a handover pack for Jira |

重编入口：`preview/video/filter-v4.txt`（裁任务栏 + 补黑带 + 烧字幕）；字幕：`preview/video/captions-v3.srt`（16 条，单行）；母素材：`raw3-s1..s6.mp4` + `seg_mcp.mp4`；旁白：`vo-live/n1,n3,n4,n5,n6b,n8,n7.wav`（n8 为 MCP 镜）。

## 0. 已录成的版本（2026-12-14 · v7 · 同 67 秒时间轴）

`preview/video/handover-pack-80s.mp4`：67.00 秒 · 1920×1080 · 24fps · H.264 · **英文合成旁白（AAC 48k mono）+ 英文字幕烧录**。八镜、九条旁白（第 8 镜尾卡只有画外音、无字幕）。前三镜是**同一个真实页面**：`one-atlas-ngpq.atlassian.net` 的 MOBL 项目，登录态下抓的整幅截图 `site/assets/jira-page.png`（980×785，含 Jira 顶部导航、Summary/Timeline/Backlog 标签行，以及 `CAN WE SHIP? NO CALL 4/8 scored` 判决带；四块裁切由 `preview/video/crop-1214.py` 从这一张切出），所以画面上能直接看出"这是 Jira 里的一个 app"，不是白底卡片。面板段是已上线界面渲染的实拍帧（fixture 自带 `Sample data` 行）；0:48 起的导出件**是 2026-12-09 在真站点上按下 `Download .md` 落盘的那一份**（`handover-mobl.md`，830 字节，逐字节等于 `preview/pack-en.md`）；0:55 是真实 `issues.apache.org/jira` 匿名运行。

| 时间 | 画面 | 旁白要点 |
|---|---|---|
| 0:00 | MOBL 项目页，Jira 外壳内：顶部判决带 `CAN WE SHIP? NO CALL 4/8 scored`、计数带 `0 Pick up · 1 Ask first · 3 Get it on record · 4 Cannot sort`，八行明细，`Copy pack / Download .md` | 这个项目有 25 条，页面一次只读 8 条，并且把这条上限印在页面上 |
| 0:10 | 同一页的八行（整幅图的裁切，满宽 1420）：`PARTIAL`/`NO`/`NO RECORD`/`NO SCORE`/`UNKNOWN` | 八条里有四条无法评分：看不见 goal link 和 review trace，于是写 unknown，不给分数 |
| 0:20 | 同一页的通栏底部：`Release sheet 3 of 9 checked`、`0 Decision debt · 4 scored · 4 unread · 4/8 countable · 4 unknown · 4 with a gap, certainty 32%`、页脚 `8 of 25 requested scanned · REST caps at 8 per load · more work items exist than this page shows` | 8 of 25 是产品自己写的，缺口留在屏幕上，不藏进脚注。**注**：这一帧录于 6.25 构建；6.30.0 起同一位置改印 `4 scored · 4 unread`（不再出现 healthy），因为"一半条目没读出来"不该自称健康。2026-12-14 已重剪：这一帧改从带判决带的 6.35 构建裁切，与评委装到的版本同屏一致；旧剪（6.25、无判决带、仍印 healthy）作废；本次即 v7 |
| 0:30 | issue 面板 `KAN-3`（离线 fixture）：第一句就是能直接发出去的话 + `AUTHORITY RECEIPT`；页脚 `Sample data` | 打开一条：一句可以发出去的话，和它背后的依据 |
| 0:37 | 同一真页的按钮区（`app-buttons-1214.png`）：计数带 + `Copy pack` / `Download .md`，右上角 `press copy` | 按下复制：文件落在我的磁盘上，不进别人的收件箱 |
| 0:44 | 真下载下来的 `handover-mobl.md` 两屏：先是第一屏 `This page shows 8 of 8 items` + `## Release sheet (3/9)`（`(7)`/`(1)`/`(4)` 全是这一页的实数），2.4s 处硬切到尾屏：`Nothing is left unreadable (4)` + `All nine have to be ticked before the three lines get a name.` + `## Who to ask` · `Alana Grant · MOBL-57 · 1703 days since the record last changed` | 交接负责人要回答"谁签的字"时，这一页就是答案 |
| 0:50 | **真实站点** `issues.apache.org/jira`（匿名、无 token，`runs/real-audit-kafka-30.json`）：`0/0/0/30`，每行 `NO SCORE · UNKNOWN · not visible: the decision page, the goal link, the review trace` | 不是自己的 Jira 上，30 条全拒答，不猜 |
| 0:57 | 收尾卡：`25 items on the page · 8 read per load · 4 cannot be scored` / read-only · deterministic · no model in the path / a Jira we do not own: 30 of 30 refused, not guessed；两跑 diff；安装页与仓库链接 | read only，deterministic，路径里没有模型；安装步骤在屏幕上，源码在 GitHub（仅画外音） |

重录（全部入库）：① `python preview/video/build-v3.py` 出无声画面（v3 与 v2 同一时间轴，只换四块前景图；裁切脚本 `crop-1214.py`），同时把每段的时长与旁白起点写进 `preview/video/timing.json`；② 九段旁白稿存在 `preview/video/vo3/`（`v1..v9`，按镜头顺序；Doubao 文生音频，单男声），`python preview/video/mix2.py` 按 `timing.json` 的偏移逐段落位、混音、封装。画面素材：`preview/jira-live/jira-app-en.png` 是 Jira 内整幅实拍，`app-page-1214.png / app-rows-1214.png / app-bottom-1214.png / app-buttons-1214.png` 是 `site/assets/jira-page.png` 的四块裁切（同一张图，不是另做的示意图）；面板帧是 `preview/shot-kan3.png`，导出帧是 `preview/shot-doc.png` 的两块（头部 `0..700` 直接入镜，尾屏是 `doc-tail.png`，由同一张图裁 `y=861..1260`），两者都由 `preview/video/make-doc-shot.py` 从 `preview/pack-en.md` 渲染——而 `pack-en.md` 就是真站点下载的那份 `handover-mobl.md`；真实运行为 `preview/shot-kafka.png`。**Devpost 的 Video 字段仍需 YouTube public 链接**，本文件是仓库内的可播版本，不是赛事合规版本。

## 1. 成片规格（已入库，2026-12-09）

| 项 | 实际值 |
|---|---|
| 文件 | `preview/video/handover-pack-80s.mp4` · 2,953,058 字节（2.8 MiB） |
| 时长 / 画幅 | 67.00 s · 24 fps · 1920×1080 · H.264（画面走 rawvideo 管道直编，混音阶段视频流 copy，未二次压缩）；画面段内完全静止，只在镜头交界做 0.34s 溶解——不做逐帧推近，整数裁切会让文字和表格线每秒抖一次 |
| 音轨 | 英文旁白 AAC 48 kHz 单声道 128 kbps；无音乐、无音效；混音末级过 `alimiter=limit=0.84`，峰值 -1.1 dB（上一版是 0.0 dB，贴顶有削波风险） |
| 旁白来源 | Doubao 文生音频（ByteDance）合成语音，单一男声；按镜分九条 `vo3/v1..v9`（`v5` 复制件、`v8` 责任归属、`v9` 尾卡为新录），已在 `docs/AI-DISCLOSURE.md` 登记 |
| 字幕 | 英文，烧录在画面内，字幕就是旁白原句，不删词：30px、每行 52 字符、最多三行；旁白稿与字幕同一份文本，两者逐字一致 |
| 首帧 | 0:00 为 Jira 内的 MOBL 项目页，带真实 Jira 外壳，不是标题卡 |
| 数据标注 | 0:32 面板页脚带 `Sample data`；0:55 是真实 KAFKA 运行，角标 `anonymous · no token` |
| 与上一版的差别 | v4 删掉 v3 那句假话、补两镜（按复制 / 谁签的字）、把导出件镜头从满页改为尾部裁切；v5 把导出件换成 2026-12-09 真站点下载的 `handover-mobl.md`，于是 0:44 能正着给出 `This page shows 8 of 8 items` 与放行单实数 `(7)/(1)/(4)`；v6（本版）收节拍：`LEAD 0.62→0.45`、`TAIL 1.30→0.72`，每个镜头交界少 0.75 秒空场（全片 73.00→67.00s），页脚镜与按钮镜各放大一档（1420/1400 → 1700/1650 宽），页脚裁切右沿放宽到 `3 of 9 checked` 完整，混音加限幅；v7（2026-12-14）只换画面不动声：四块前景裁切改由 `crop-1214.py` 从带判决带的 12-13 真机整屏切出，首镜右上角角标改为 `NO CALL · 4 of 8 scored`，时长与九段旁白偏移一字未变（仍 66.988s） |
## 2. 早期 90s 逐镜计划（已被 §0 的 80s 实拍版取代，保留备查）

> v2 变更：前 30 秒改为「接手第一天 + 生成三张纸」，0:30 之后才是证据层。**0:00–0:30 的四个镜头依赖 GATE 5 实现「三栏分拣 + 导出」；实现前不得录制**——不许用旧面板画面配音冒充新动作。
> 三栏在 live 租户上的真实分配：能接着干 **0** · 先问谁 **1**（MOBL-57，1,703 天）· 别动 **28**（无记录）· 没法分 **1**（MOBL-27）。第一栏是空的，这是片子的 punchline，不许改数、不许补假条目。

| # | 时间码 | 画面（真实操作 / 素材） | 旁白要点 | 字幕要点 | 标记 |
|---|---|---|---|---|---|
| 1 | 0:00–0:08 | 真实 `MOBL` 项目页全屏，浏览器 chrome 与 Jira 顶栏在；30 条 issue 列表滚动一屏 | You take over this project on Monday. Thirty items are moving, and nobody hands you a note. | `DAY ONE` · `MOBL · 30 ITEMS` | **重做**：首帧仍是真实 Jira（§1 硬约束不变）；旧 scene1 深色标题卡不用 |
| 2 | 0:08–0:16 | 点 `Build handover pack`；三栏当场展开：Pick up / Ask first / Do not touch | One click sorts every item into three routes: pick up, ask first, do not touch. | `PICK UP · ASK FIRST · DO NOT TOUCH` | **新拍**：依赖 GATE 5 的三栏聚合视图 |
| 3 | 0:16–0:24 | 三张纸出现；鼠标停在放行单的空签名位，浮出一个人名 `Alana Grant` 与日期 | You get three sheets: what you can pick up, what needs a signature this week, and the one person to ask about the rest. | `3 SHEETS · 5 NAMES · 3 EMPTY SLOTS` | **新拍**：依赖 GATE 5 的导出 |
| 4 | 0:24–0:30 | 名单发出（邮件/打印预览一闪）；回到三栏，第一栏是空的 | Nothing here can be picked up tomorrow. That is what a handover looks like. | `0 CAN BE PICKED UP TODAY` | **新拍**：空栏必须真拍，不做动画填充 |
| 5 | 0:30–0:42 | 压到 `MOBL-57` 一条：`1,703` 天 + `26 MAR 2022` → `TODAY` + 灰字页脚（页 ID · 版本日期 · 作者） | Why does one item land in "ask first"? Its approval is 1,703 days old and nobody re-confirmed it since. The footer says where that comes from. | `WHY THIS SPLIT` · `1,703 DAYS` | 原镜头 4 降级为证据层；页脚即审计的唯一露面位置 |
| 6 | 0:42–0:52 | 真实 `MOBL-56`：`NO RECORD`，零授权记录 → 落进「别动」栏 | When there is nothing to check, the item goes to "do not touch". Absence is the finding, not a clean bill. | `NO RECORD → DO NOT TOUCH` | 原镜头 6；素材 `preview/real-panel-mobl56-en.png` |
| 7 | 0:52–1:02 | **离线 fixture** KAN-11：`UNVERIFIABLE · NO SCORE`，四格全 `Unknown`，右下角持续 `Sample data` | When the record cannot be read, it refuses to sort the item at all, and names what is missing. | `CANNOT SORT ≠ SAFE` | 原镜头 7 补拍项不变 |
| 8 | 1:02–1:14 | 四端图：issue panel / project page / Rovo agent / MCP 同一份结果；底部条 `30 items · 28 no record · 1 stale · 1,703 days · 1 unscorable`；脚注 `Not a customer export, not a benchmark` | The same pack comes out of the panel, the project page, the Rovo agent and MCP: read-only, deterministic, no model in the path. | `ONE ENGINE · FOUR SURFACES` | 数字对账 `real-audit-mobl-30.json` |
| 9 | 1:14–1:24 | 收尾页：`MANDATE` · `Handover Pack for Jira`；不放假截图、不放二维码 | Monday you inherit a project. Monday you hand back a pack. | `MANDATE` · `HANDOVER PACK FOR JIRA` | 原镜头 10；副题已换，不得再出现 `Authority audit for Jira` |

## 3. 与旧 90 秒片（已删除）的镜头对照（v1 编号，仅作素材沿用记录）

旧片 9 场景时长：8.32 / 10.35 / 9.36 / 8.52 / 14.57 / 6.51 / 9.05 / 12.08 / 9.32（合计 88.08s）。

| 旧场景 | 现状 | 处理 |
|---|---|---|
| scene1 深色标题卡 | 首帧不是 Jira 页面，违反首帧硬约束 | **重做**为镜头 1 真实页面开场 |
| scene2/3 收据四格 | 事实与 live 一致 | 并入镜头 2，保留 |
| scene4 1,703 天 | 数字、日期、负责人一致 | 保留为镜头 4 |
| scene5 分数不违反映据 | 概念正确 | 保留为镜头 5 |
| scene6 MOBL-56 NO RECORD | 与 live 一致 | 保留为镜头 6 |
| scene7 one owner/action | 位置偏前 | 后移为镜头 9 |
| scene8 四端 + audit 条 | 数字与 `real-audit-mobl-30.json` 一致（30/28/1/1） | 保留为镜头 8 |
| scene9 收尾 | 合规 | 保留为镜头 10 |
| —（旧片无） | 缺 NO SCORE 离线镜头；差异化叙事被推后 | 新增镜头 3（差异化前置）、镜头 7（NO SCORE） |

## 4. 边界声明与禁说（测评段必须保持）

**全片不得出现**

1. 效率 / 命中率 / 认同率等百分比；任何「真实客户站点验证过准确率」的说法。
2. 「支持所有行业 / 全场景适用」；只有三套口径（software / launch / portfolio）。
3. 把 `unknown` 说成「没有问题 / 很健康」。
4. agent / MCP 写留痕、写评论——三个 action 都是只读。
5. 任何「修复前后分数下降」的前后对比；`write:jira-work` 默认关闭，未在测试站点补过复核留痕。
6. fixture 截图冒充真实站点；离线镜头必须持续标 `Sample data`。

**测评 / 影响段口径（当前状态，不许补结论）**

- 真人试点 **N/A（未开展）**：没有参与者、没有计时、没有经同意引语、没有对比结论；`pilot/` 下的协议与空模板只是未来研究规格。
- 真实标签校准未做：21 条真实 seed 待填；权重不称 calibrated / robust，不引用外部准确率。
- 旁白若涉及「影响 / 采纳」，同屏字幕须带边界：`Pilot: N/A — no human pilot was run; no effect, satisfaction, time-saving or adoption claim.` 当前脚本不含该段，不主动补。

## 5. 待 owner / 未验证项

| 项 | 状态 | 阻塞点 |
|---|---|---|
| YouTube 上传 | **当前片**：`https://youtu.be/QNTwayknMes`（0:59 / 59.40s，Public，2026-12-21 重传）——评委持链接可看。旧的 `https://youtu.be/l3EcAeDM6vk`（1:07）与同日 0:51 初版均已被取代，不再由 Devpost 引用 | — |
| Rovo agent / MCP 实时对话录屏 | Rovo 已真机跑通并截图（`Context Auditor`，production 6.34.0，`docs/gallery-1212/g5-rovo-agent.png`）；MCP 三工具在真站用 token 跑过（`docs/mcp-examples.md` §Live transport）；**录屏未录**，片子里仍是示意图 | owner 录制（B4） |
| 第二站点安装实测 | 已完成：`guyuezheng33.atlassian.net` 已安装并出 KAN-1 收据；签名安装链接提交前需按 Console 最新版本刷新 | owner 提交前重生成签名链接并核对探针 |
| 全新机器端到端跑通耗时 | 未验证；20 分钟是目标上限，不是实测承诺 | 自测记录随试用包 2026-12-05 裁撤，不再单列文件 |
| MOBL-27 面板 / 项目页完整截图 | 待补；live 项目页当前 `E_PARTIAL` | owner 补真实截图，不冒充实拍 |

## 6. 复跑入口（脚本层，不在本步导出成片）

```bash
npm test                 # 470 assertions / 0 fail（2026-12-16 复跑；以 docs/verification.md 为准）
node verify.js           # 470/470 PASS · 62 suites（2026-12-16）
node tools/mandate_probe.js   # 重跑探针并刷新 provenance 记录
# 旁白重合成：python preview/video/narrate.py（TTS 音色见 §1）
# 画面装配：python preview/video/build.py（仅在 owner 确认分镜后执行；本步不导出）
```

> 剪辑点变更只改本文件；画面/旁白文案改动后，必须回 §2 表格同步时间码与素材指针。

## 7. 排版缺陷修复（2026-12-04，Presentation 加固）

`rev-56` 那一帧（12-01 QC，随旧 90 秒片一起归档到仓库外）里，镜头 7 的 `NO SCORE` 右端被画幅裁掉：实测 Georgia Bold 120pt 字宽 674px，起点 x=1252，右边界 1926 > 1920，溢出 6px。

- **修复**：`preview/video/build.py` scene7 字号 120 → 108（右边界 1869，留 51px 余量）。
- **验证方式**：当时用 `build.scene7()` 单帧复渲染核对（右边界 1869，留 51px 余量）；该帧与旧成片一同归档，当前成片不含此镜头，故不再作为证据链的一环。
- **已由 80 秒版取代**：`mandate-90s.mp4` 于 2026-12-05 删除，成片改为 `preview/video/handover-pack-80s.mp4`（由 `preview/video/build-handover.py` 渲染，ffmpeg 取自 `imageio_ffmpeg` 自带二进制，本机可用）。0:42 的 NO SCORE 画面直接来自整幅 live 面板截图（2128×1520 等比缩放），不存在 120pt 文字溢出问题，故本节的排版修复不再适用于当前成片——保留这段是为了记录当时的测量与判断。




