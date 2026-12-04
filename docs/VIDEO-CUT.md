# VIDEO-CUT · 90s 评审视频剪辑点（脚本与分镜，不导出成片）

> 基线 2026-11-28。本文件只给时间轴、旁白要点、字幕要点、素材来源与重做标记；**不在此导出 MP4**。
> 每个画面数字都能回查到 `runs/real-audit-mobl-30.json` 或 `docs/GALLERY.md`；回查不到的结论标「未验证」。
> 旧成片 `preview/video/mandate-90s.mp4`（88.08s · 9 场景）与本计划的差异见 §3。

## 1. 成片规格（硬约束）

| 项 | 规格 | 依据 |
|---|---|---|
| 时长 | 90 秒（内部上限 95s；官方上限 5:00） | 06 脚本 §1；submission `video` 项 |
| 画幅 | 1920×1080，界面缩放 125%，浅色主题 | 06 脚本 §4 |
| 语言 | 英文旁白 + 英文烧录字幕；中文版单独一条，不混剪 | 06 脚本 §4 |
| 首帧 | **0:00 必须是真实 Jira 页面**：浏览器地址栏 + Jira 顶栏可见；不用 PPT/深色标题卡开场 | 06 脚本 §1；submission `video` 首帧检查 |
| 数据标注 | 离线 fixture 镜头右下角持续小字 `Sample data`；真实站点镜头不标 | sourceHonesty 闸门 |
| 旁白音色 | `en-US-AndrewNeural`，rate `+12%`，pitch `-2Hz`（AI 披露已登记） | `preview/video/narrate.py`、`docs/AI-DISCLOSURE.md` |

## 2. 90s 逐镜时间轴

| # | 时间码 | 画面（真实操作 / 素材） | 旁白要点 | 字幕要点 | 标记 |
|---|---|---|---|---|---|
| 1 | 0:00–0:08 | 真实 `MOBL-57` issue 页全屏，浏览器 chrome 与 Jira 顶栏在；鼠标停在 Mandate 面板 | Every ticket says it was approved. Almost none can show by whom, or whether that approval still holds. | `Approved. Or was it?` · `LIVE JIRA · MOBL-57` | **重做**：旧 scene1 是深色标题卡，首帧不是 Jira；开场改为真实页面录屏。素材 `preview/real-screen-mobl57-en.png` |
| 2 | 0:08–0:18 | 推近授权收据；四格依次 hover：Authorised by `Alana Grant` → Approved on `26 Mar 2022` → Recorded in linked approval record → Still valid `No` | Mandate opens with a receipt, not a dashboard: who authorised it, when, in which record, and whether it still holds. | `AUTHORITY RECEIPT` · who · when · where · still valid | 保留旧 scene2/3 结构；字幕逐格核对 `preview/real-panel-mobl57-en.png` |
| 3 | 0:18–0:30 | 解释卡（深色卡片，明确标注 explanation card）：左「approval apps collect new votes / signatures」，右「Mandate audits the authority behind work already in flight」；P2 时间差示意（记录最后编辑 vs 工作开始，之后无确认） | Approval apps collect new votes and signatures. Mandate creates no event. It audits whether the authority behind work already in flight still holds. | `Not another approval app` · `audit authority, don't collect votes` | **新增/前置**：旧片差异化在 1:06 之后；按评审口径必须落在 **0:20–0:40**。竞品口径以 `docs/COMPETITORS.md` 为准（Group Sign-Off / Approval Path / SealDoc 均产生新审批事件） |
| 4 | 0:30–0:40 | 回到 MOBL-57 收据：`1,703` 天数大字 + 时间线 `26 MAR 2022` → `TODAY · still open` | This approval is 1,703 days old. The work is still open, and nobody has re-confirmed it since. That gap is Decision Debt. | `1,703 DAYS · NO RE-CONFIRMATION` | 保留旧 scene4；天数/日期/负责人以 live 收据与 `real-audit-mobl-30.json` 为准，不手抄旧稿 |
| 5 | 0:40–0:50 | 双卡对比：authority current → 0–100 chip；authority stale → 天数事实；旁白「0 分 beside out-of-date is a lie」 | When authority is current, the corner shows the debt score. When it is stale, it shows the fact that decides the case. | `The score never contradicts the receipt` | 保留旧 scene5 |
| 6 | 0:50–0:58 | 真实 `MOBL-56` 收据：`NO RECORD`；零授权记录 | When there is no record at all, it says so. Zero authority records is a finding, not a clean bill. | `NO RECORD` · `absence of evidence is the finding` | 保留旧 scene6；素材 `preview/real-panel-mobl56-en.png` |
| 7 | 0:58–1:06 | **离线 fixture** KAN-11：`UNVERIFIABLE · NO SCORE`，四格全 `Unknown`；右下角持续 `Sample data` | When evidence is unreachable, it refuses to score. Unknown is not clean — it names the missing edges, then recomputes. | `NO SCORE ≠ clean` | **补拍**：旧片缺 NO SCORE 镜头；07 §1 的「NO SCORE at 1:03」依赖此镜头。若不补，必须删掉 07 该句，不留假槽。素材 harness `?sample=kan11` |
| 8 | 1:06–1:18 | 四端图：issue panel / project module / Rovo agent / MCP 同一 JSON；底部 live audit 条 `30 issues · 28 no record · 1 stale · 1,703 days · 1 unscorable`；脚注 `Not a customer export, not a benchmark` | The same receipt reaches the panel, the project page, the Rovo agent and MCP: read-only, deterministic, no model in the scoring path. | `One engine · four surfaces` · audit 条数字对账 `real-audit-mobl-30.json` | 保留旧 scene8；四端命名与 07 §2 一致；audit 条只引 counts，不念项目均分（24/watch 仅见于 Judge Packet） |
| 9 | 1:18–1:24 | 收据尾部：one owner `Alana Grant` · one action `Re-confirm the approval` · one note `Copy audit note` | Every finding ends with one named owner, one action, and a note you can paste into the review. | `One owner · one action` | 旧 scene7 后移至此 |
| 10 | 1:24–1:30 | 产品名 + 定位；**不放假截图、不放网址/二维码/功能图标** | Status tells you the work is moving. Mandate tells you whether it is still allowed to. | `MANDATE` · `Authority audit for Jira` | 保留旧 scene9 |

## 3. 与旧成片 `mandate-90s.mp4` 的对照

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

- 真人 pilot 未跑：`npm run pilot:check` = INCOMPLETE 0/20；无评分表、无经同意引语、无对比结论。
- 真实标签校准未做：21 条真实 seed 待填；权重不称 calibrated / robust，不引用外部准确率。
- 旁白若涉及「影响 / 采纳」，同屏字幕须带边界：`Human pilot has not run; no time-saving or adoption claim.` 当前脚本不含该段，不主动补。

## 5. 待 owner / 未验证项

| 项 | 状态 | 阻塞点 |
|---|---|---|
| YouTube public 上传 | 未完成；旧 catbox 直链已从 `preview/video/hosted-url.txt` 清除，`videoHost` 闸门按设计 FAIL | owner 上传 public 后把 watch URL 贴进 07 Video 槽与 `hosted-url.txt` |
| Rovo agent / MCP 实时对话录屏 | 旧片四端为示意图；live TWG 抓包缺 `runs/live-provenance-mobl57-twg.json` | owner 在 Forge 运行时录制（B4） |
| 第二站点安装实测 | 已完成：`guyuezheng33.atlassian.net` 已安装并出 KAN-1 收据；签名安装链接提交前需按 Console 最新版本刷新 | owner 提交前重生成签名链接并核对探针 |
| 全新机器端到端跑通耗时 | 未验证；20 分钟是目标上限，不是实测承诺 | 见 `docs/TRIAL-DRYRUN.md` |
| MOBL-27 面板 / 项目页完整截图 | 待补；live 项目页当前 `E_PARTIAL` | owner 补真实截图，不冒充实拍 |

## 6. 复跑入口（脚本层，不在本步导出成片）

```bash
npm test                 # 286 pass / 0 fail
node verify.js           # 286/286 PASS · 35 suites
node tools/mandate_probe.js   # 重跑探针并刷新 provenance 记录
# 旁白重合成：python preview/video/narrate.py（TTS 音色见 §1）
# 画面装配：python preview/video/build.py（仅在 owner 确认分镜后执行；本步不导出）
```

> 剪辑点变更只改本文件；画面/旁白文案改动后，必须回 §2 表格同步时间码与素材指针。

## 7. 排版缺陷修复（2026-12-04，Presentation 加固）

`rev-56.png`（12-01 QC 帧）里镜头 7 的 `NO SCORE` 右端被画幅裁掉：实测 Georgia Bold 120pt 字宽 674px，起点 x=1252，右边界 1926 > 1920，溢出 6px。

- **修复**：`preview/video/build.py` scene7 字号 120 → 108（右边界 1869，留 51px 余量）。
- **验证证据**：`preview/video/rev-56-fixed.png`（1920×1080，用 `build.scene7()` 渲染的单帧，肉眼与测量均确认无裁切）。
- **未完成**：成片 `mandate-90s.mp4` **未重渲染**——本环境缺 `imageio_ffmpeg` 模块，`build.py` 的音视频装配依赖它。旧成片哈希 `845b535bf1299abc3d57186ffac381a7d5ed743ce0b5ac8e335cad0e6c1baaf3`，修复后必须记录新哈希并重新抽帧 QC。在重渲染之前，评委看到的仍是旧片；这一项**不计入已完成加固**。
