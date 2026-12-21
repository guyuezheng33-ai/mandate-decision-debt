# STATUS · 单一事实源

> **2026-12-20 · 提交期口径覆盖（先读这条）**：**真人试点 = N/A（未开展）**。本文件下方所有历史轮次里出现的 `pilot 0/20`、跑测计划、五人/三人设计，一律视为已作废的历史记录，**不是当前提交口径**。当前口径只有一句：*Pilot: N/A — no human pilot was run; no effect, satisfaction, time-saving, accuracy or adoption claim is made.* 提交材料中不得出现试点数字、满意度、省时、采纳率或"即将开跑"的暗示。

> **2026-12-16 · 第十六轮（评审文档 P1/P2 落地：闭环口径、四态验收、bonus 定稿）**
>
> 1. **闭环证据从"声称"降为"runbook + INCOMPLETE"。** 新增 `docs/LOOP-DELTA.md`：`receipt build` → `fixlist` → owner 人工改 Jira → 重扫 → 第二张收据 → `gate --now/--since`，每条命令可照抄。**同时写明今天为什么没有样本**：`receipts/` 只有 MOBL 一张同项目收据，跨项目相减会（正确地）打 `NOT COMPARABLE`；第二份扫描需要 tenant 令牌，属 owner。文件里明列三种被拒绝的伪造路径（同文件生成两份收据、手改 `scannedAt`、拿 kafka 的 0/30 冒充 MOBL 修复后）。
> 2. **四态验收做成矩阵，未验收的写"未验收"。** 新增 `docs/ACCEPTANCE-1216.md`：正常项目（MOBL `NO CALL 4/8 scored`、页脚 `0 confirmed · 4 scored · 4 unread · 4 with a gap, certainty 32%`）与单条项目（副本 KAN `NO CALL 1/1 scored`、三键在位、`not judged: P1, P4, P5, P6`）为 **live 通过**；空项目只有引擎分支单测 + 本地 harness，**真实空项目未跑**；读失败只有 11-24 的 scope 降级记录与 kafka 0/30 旁证，**未在真实站点制造过**。两项都写了 owner 一步关掉的具体动作与判定标准（出现 `0% certainty` 即 P0）。
> 3. **bonus 从"能多选就四条全勾"改成一条明确取舍。** `docs/BONUS-EVIDENCE.md` 重写收尾节：**MCP 为唯一主打**（评委不安装就能核：三个工具名、JSON schema、抓到的请求/响应），Marketplace 与 Agents 作次选（claim 可被文字核验，不会被审核时间拖垮），**TWG 明确不勾**——`twg:check` 打 `INCOMPLETE`、生产读走 REST 回退，勾了就是请评委去验我们唯一拿不出的东西。文件同时写明翻转条件：拿到一次 `customQuery` 抓包并让 `twg:check` 打 `PASS` 才改口。
> 4. **中文文档的套数漂移修掉，并且加了守卫。** `README.zh.md` 写"470 条断言 · 62 套"，英文侧是 62 suites —— `sync-counts` 只认英文 `suites`。`tools/sync-rules.js` 新增规则 `(\d+)\s*条断言\s*·\s*(\d+)\s*套`，两个数字一起跟走；`test/sync-rules.test.js` 增 1 条（470→470 对照），现 6 条。中文 README 已回到 62 套。
> 5. **数字贯通到 470 / 62。** `site/index.html` proofbar、`08` 的 §A 与 §B、`07` 的技术实现段全部对齐；`devpost-claims` 扫 347 行仍 `all numbers agree`。
> 6. **站点上的 Fix list 也进了守卫。** 07 写着"面板能下载的就是仓库里的这份"，但 `test/fixlist.test.js` 只比对 `preview/fixlist-mobl.csv` —— 只 regen preview 就会让线上那份悄悄落后，测试还是全绿。已加一条断言：现算 CSV 必须与 `site/fixlist-mobl.csv` 逐字节相同（实测两份同哈希 `3880EE3D…`，线上 200）。同时把 08 里"30 行含表头"改成真实口径：**29 条任务 / 30 条条目**（missing 28 · stale 1，1 条不可判被排除），文件 146 物理行是长描述折行。
> 7. **闭环 runbook 按真跑修订。** `gate` 的字段名原稿写成 `cleared / still open / newly broken`，实跑打的是 `added (carrying) · worse · better · removed` + `GATE PASS new debt a/b · worse c/d`；已照真实输出改写，并记下 12-16 的验证结果（同一份 run 重建收据与原收据相减：四桶全 0、`GATE PASS`，证明相减路径可用，缺的只是第二份真实扫描）。
> 8. **live 验收从"引用过的话"变成"可复查的文本"。** 重开两个真实页面各读一次 AX 快照，存进 `docs/evidence/live-2026-12-16-mobl.md` 与 `-kan.md`（含原始行号）。由此**修掉一处我自己写错的数**：MOBL 四栏不是 `0/1/3/0`，是 `0 / 1 / 3 / 4`（Pick up · Ask first · Get it on record · Cannot sort）；另记下一条口径差异——KAN 页脚是 `0 Decision debt`、MOBL 是 `0 confirmed Decision debt`，只有没有 `unread` 条目时才出现 `confirmed`。`docs/ACCEPTANCE-1216.md` 已按快照逐格改写。
> 9. **发现所有离线闸门都看不见的一处：线上站点落后一整代。** 仓库 `site/index.html` 早就改成 470/62，但 GitHub Pages 上是 **463 / 61**——因为没 push。评委点开站点看到 463、Devpost 写 470，当场对不上；而 `full-check` 全绿，因为它只读本地文件。新增 `tools/site-live-check.js`（`npm run site:live`，手动闸门、不进 CI，避免网络抖动误红），实跑输出 `site-live  DRIFT  线上 463 / 61 套 · 仓库 470 / 62 套`，退出码 1。顺序已写进 `08` 的 §A 与 `00` 手册第 0 项：**push → 等 Pages 重建 → `site:live` 打 `SAME` → 再粘 Devpost**。
> 10. **叙事换到 MCP 第一句（换池动作）。** 07 §4 与 08 §B 的 `What it does` 都在最前面插入同一段：三个只读工具名、一个 server key、端点形态、以及"每个示例都标明 source——今天 fixture，客户端真调过才是 live"。站点新增 `Call it from your client` 一节（无外链，避免死链风险）。同时新增 `docs/MCP-CAPTURE-SOP.md`：20 分钟抓包流程、`runs/mcp-live-*.json` 的字段约定、回填后要复跑的三条闸门，以及**卡在租户开关时的 BLOCK 文案**（不编菜单路径）。这一步买到的只是"MCP 评委愿意认真看一眼"，买不到分母。
>
> 11. **补掉一处 sync 名单外的数字漂移 + 记下版本号口径。** `docs/BONUS-EVIDENCE.md` 抬头长期写 `470 assertions across 62 suites`，而它不在 `sync-counts` 的 FILES 里——评委判断 bonus 资格的第一页漂了一整代。已把该文件并入名单（现回填为 `470 / 62`，`--check` 一致）。同时登记：`manifest.yml` 里**没有** `version` 字段，`6.37.0` 是本仓库的构建标签（定义在本文"部署"行），不是 Atlassian 分配的编号；Marketplace 解封后若送审流程要求填版本，以控制台提示为准，其余不改。
>
> 闸门（12-16 复跑）：`verify total 470/470  => PASS（62 套）` · `npm test 470 pass · 0 fail` · `full-check CLEAN 12/12` · `submission READY 15/15` · `docs:check 一致` · `links 28/28 all 200` · `devpost-claims 6.37.0 · 470 assertions · all numbers agree` · `video:check READY`（h264 High 1920×1080 / 67.0s / audio present / 2.82 MB）· `twg:check INCOMPLETE`（如实）。
> **仍未验收**：真实空项目页、无权限读失败、闭环第二张收据、pilot 0/20、Marketplace 审核、YouTube 新片、Devpost 正文（MCP 现网客户端调用 2026-12-19 已补齐，见 `runs/mcp-live-2026-12-19.json`）。以上均为 owner 动作，工程侧不含伪造替身。

> **2026-12-16 · 第十五轮（闸门诚实性 + 本届竞品 + 08 收口）** — commit `dda0872`
>
> 1. **视频终检真的读容器了。** 以前这台机器上 `npm run video:check` 打 `no ffmpeg` 并以「nothing was verified」退出——一个没验证的闸门最容易被读成通过。现在 `findFfmpeg` 依次试 `--ffmpeg` / `FFMPEG` / PATH / imageio-ffmpeg 随包二进制，读到实测：`h264 (High) 1920×1080 · 67.0s · 有音轨 · 2,953,058 B`，判 READY；没有二进制时输出 `BLOCK` + 明确候选清单，退出码 2。
> 2. **`sync-counts` 失败时不再写 PASS。** 原规则把 `(\d+)/(\d+)\s+PASS` 一律回填成 `${passed}/${total} PASS`，一条断言挂了就会得到一句「462 分之 463 —— PASS」——数字真、结论假。规则拆进 `tools/sync-rules.js`（纯函数，可喂假 TAP），`passed<total` 时判决词只落 `FAIL`、`N 条断言全过` 改口为 `N 条断言（k 条失败）`、`N pass / 0 fail` 改成真实分子分母；`test/sync-rules.test.js` 5 条（变异 + 对照 + 前缀覆盖回归）。
> 3. **`docs/VIDEO-CUT.md` 漏出回填名单。** 它写着 463 却被 `submission-check` 的 counts 项抓到 FAIL；已加入 `sync-counts` 的 FILES，同一类漂移不会再逃过两轮。
> 4. **竞品对齐本届同场。** `docs/COMPETITORS.md` 新增 §0（核实 2026-12-16，逐条带 URL）：AegisSeal（离线 Merkle 校验 + 1 字节篡改，比我们做得更重，**因此不再暗示离线防篡改是独家的**）、Settled、Understudy、ContextGraph Guard 已核实；**Decided 未在 Devpost 找到同名项目页，记为 unverified 而不是凭印象描述**；另补 Relay / Handover Sentinel / Baton / Handoff Brief / Decision Drift Tracker 五个更近的输出重叠者。定位句统一为：无需预先登记决策、无需写权限，直接从现有 Jira 形成三值证据的接手包、可离线复核收据和可执行 Fix list。
> 5. **08 收成一次粘贴。** `08_线上追加段_粘贴用.md` 从"第 5/6/7/8 步追加"改成单页终稿：§A 三个字段、§B 一整段 `What it does`、§C 逐句核对表、§D 五条禁项、§E 四条自检。线上仍是 6.28.0 / 369，实物 6.37.0 / 470 / 62。
> 6. **gallery 与真图。** 新截 `receipt.html`、`receipt-zero-scored.html`、`?break=2` 三张线上真图（2560 宽全页 + 3:2 裁切版），连同 12-12/12-13 既有五张，装成 `docs/gallery-1216/README.md` 的六槽清单，每槽标注 Kind（live capture / real Rovo screenshot）与拍摄日期。
>
> 闸门（12-16 复跑）：`test 470 pass · 0 fail` · `verify total 470/470  => PASS（62 套）` · `full-check CLEAN 12/12` · `submission READY 15/15` · `docs:check 一致` · `links 28/28 all 200` · `devpost-claims 6.37.0 · 469 · all numbers agree` · `video:check READY`。
> 部署：主 app `c3df8fe6` 与评委副本 `af8ffd49` 均 `forge deploy -e production` 成功（副本脚本跑完输出 `manifest 已还原到主 app: True`）。真机复验：MOBL 页 `NO CALL 4/8 scored`、页脚 `0 confirmed Decision debt · 4 scored · 4 unread · 4 with a gap, certainty 32%`（无重复、无孤点）；评委副本 KAN 页 `NO CALL 1/1 scored`、三个导出按钮在位、`not judged: P1, P4, P5, P6`。
> **未验收项**：真实空项目页（需在评委可见站点新建一个临时项目，属站点状态变更，等 owner 决定）；pilot 0/20；Marketplace 送审。（MCP 现网调用已于 2026-12-19 补齐：`runs/mcp-live-2026-12-19.json`）

状态基线: 2026-12-05（表内事实）· **2026-12-12 复核段在文末，与下表冲突时以复核段为准**

本文件是项目状态的**唯一权威**。00 / 07 / 10 等文档的状态描述必须引用本文件并带基线日期；
`node tools/sync-counts.js --check` 会拒绝相反陈述（D8）。数字类事实以 `docs/verification.md`
与 `npm run check` 的真实输出为准，本文件只记状态，不手抄断言数。

| 事实 | 状态（2026-12-05） | 谁来做 |
|---|---|---|
| 结构改动（12-05 18:xx） | ① 项目页不再因"每条都不可知"变成 E_PARTIAL：`src/ports/chain.js` 的 `listBundles` 在降级端口拿回条目但一条边都证不了时，仍把条目交给上层（此前丢弃后返回空数组，上层判成"没有条目"），`test/chain.test.js` 新增两条断言（有条目必须留、无条目不许造）。② 新增差量：`src/engine/handover-history.js` + `tools/pack.js --history`，第二份包首屏出 `Since the last handover`（换栏逐条列、新增列 key、消失写明"不等于修好了"），`test/handover-history.test.js` 5 条。③ 试点门槛变成命令：`npm run pilot:stats` 不足 3 人×每条件 3 条就只打 INCOMPLETE，`test/pilot-stats.test.js` 5 条。断言 292→309 | 299/299 单测 + verify 全过 |
| 断言与闸门 | 470 条断言全过（verify ×2 一致）；`npm run ci` exit 0；full-check **CLEAN 12/12**（12-12 起；此前 11/12 的唯一 FAIL 是 submission 的 videoHost，YouTube 公开后转绿，见文末复核段）。2026-12-05 审计时 submission 实为 **2 FAIL**（videoHost + gallery：07 的 v2 重写在 §7 与 §11.6 写入了 `Sample data` 字样，gallery 规则对全文匹配）；已改文案修复，闸门未改，复跑见 `AUDIT.md`；校准文档与工具已裁撤，docs 闸门不再有 DRIFT；marketplace 9/9、matrix:live MOBL-57 四端全等 PASS | 纯工程线已绿；FAIL 均为 owner 项，见下 |
| 演示片（12-09） | **已录成 67 秒可播版**：`preview/video/handover-pack-80s.mp4`（1920×1080 · 24fps · H.264 · 英文合成旁白 · 字幕烧录 · 3.0 MB / 67.00s / 2,953,058 字节（2026-12-14 重剪：画面换成带判决带的 6.35 构建裁切）），前三镜是租户 Jira 内整幅实拍 `site/assets/jira-page.png`（12-13 真机整屏）的裁切（带 Jira 外壳、页脚 `8 of 25 requested scanned`），导出镜是 2026-12-09 真站点下载的 `handover-mobl.md`（逐字节等于 `preview/pack-en.md`，`8 of 8 items` / 放行单 `(7)(1)(4)`），面板镜为已上线界面渲染（自带 `Sample data`）；README 首行与 `docs/VIDEO-CUT.md` §0 已对应。Devpost 的 Video 字段已于 2026-12-21 上传并回填 YouTube 公开链接（`https://youtu.be/l3EcAeDM6vk`，1:07 / 67.02s / 可选 1080p / 有音轨），`videoHost` 闸门 PASS；旧 12-09 剪不再引用 | 已完成 |
| 减面（12-05） | docs 44→22 个文件、tools 23→21（删标注台 / 试用包 / 三份内部笔记，19 份 ADR 合成 1 份）；`docs/` 只剩评委真会打开的东西；新增两道闸门（`test/doc-links.test.js` 文档路径必须存在；`test/theme-card.test.js` 主题卡八条 + 分母与 live 跑批一致），一次抓出 3 条真死链（STATUS / IMPACT / VIDEO-CUT） | 已完成 |
| 减面后面板复测（12-05 13:00） | cross 两轮各 12 评委：**4.7 / 4.7 / 4.7（devpost / equal / conservative），最低维 4.5**；Impact 中位 4.5（一票 3.5，理由为缺真实受益方观测数据），Presentation 中位 4.75（一票 3.5，仍无旁白）。判定仍 `INELIGIBLE`，只差 `cohort` 与 `calibration`，开评前不可满足 | 记录 |
| 视频 | 旧 90 秒片（82.6s · 英文旁白）已于 2026-12-05 删除并归档到仓库外；当前唯一成片是 `preview/video/handover-pack-80s.mp4`（67.00s · 1920×1080 · 英文合成旁白 · 字幕烧录 · 2,953,058 字节；2026-12-14 只换画面（换成带 `NO CALL 4/8 scored` 判决带的 6.35 构建裁切），2026-12-09 曾重剪为 Jira 内实拍 + 复制/签字两镜，导出件换成真下载的那份），见第 12 行 | owner（YouTube 上传） |
| 产物层自检（12-05） | 抽帧逐张读图抓到三处：0:56 那张"导出物"落后于引擎（只有四段清单，没有放行单与名单）→ 导出顺序改为放行单 / 问询名单 / 明细，`shot-doc.png` 改为由 `preview/pack-en.md` 现渲染并加一致性断言；0:56 字幕第三行被截、"One read per item … with a name" 承诺了画面里没有的人名 → 两句都改短；KAN-3/KAN-11 面板底部裁掉 `Sample data` 半行 → 裁切下沿放宽。成片已重渲染（80.00s），断言 289→292 | 完成 |
| 旁白版与面板复测（12-05 17:40） | 按"拿奖优先"选 A 方案：给 80s 片加英文合成旁白（Doubao 文生音频，单男声，稿 `preview/video/narration.txt`），六段分别对齐 0:00/0:14/0:28/0:42/0:56/1:10 镜头；视频流直接 copy。成片 `7,287,231 B / 80.00s / 24fps / AAC 48k 单声道`，mean -19 dB、peak -1.5 dB。连带改：07 §1/§11/§11.6 与 AI 披露表、README、JUDGE-PACKET、VIDEO-CUT §1、00 手册。复跑 `verify 292/292`、`full-check 11/12`（唯一 FAIL videoHost）。面板 cross 两轮：**4.7 / 4.7**，Presentation **4.5 → 4.75**，最低维转为 Potential Impact 4.5 | 下一步只剩 owner 的 YouTube 上传 |
| 面板重拍与收尾卡（12-05 19:20） | 0:42 面板页脚写 `source twg`，但数据来自 fixture：`preview/emit.js` 现在把预览 bundle 的 `source` 标成 `fixture`（预览里确实没读过 TWG），用 headless Edge 按原尺寸重拍 `shot-kan3/shot-kan11`（1380×2700），裁切下沿放宽到 y=1010，`coverage … Sample data` 行不再被切。收尾卡加一块真实输出：`first handover → no earlier pack` / `next handover → Since the last handover: no item changed route`（`runs/real-audit-mobl-30.json` 连跑两次的结果，不是示意）。成片 `preview/video/handover-pack-80s.mp4` = 7,233,477 B / 80.00s / mean -19.5 dB / peak -1.1 dB，0:30、0:42、1:15 抽帧复核 | 完成 |
| KAFKA 进正片（12-05 21:40） | 真实 `runs/real-audit-kafka-30.json`（`issues.apache.org/jira`，匿名无 token，2026-11-28）原先只躺在 JSON 和 07 里。`preview/emit.js` 加 `kafka` 样本（`compactProject` 直出 30 行，`scan` 手补 `source:rest` / fetched 30 / anonymous），预览 harness 的 project 分支加 `kafka`（该 shim 是本机 harness 件，未入库），headless Edge 渲染 `preview/shot-kafka.png`（1456×2816，卡片 1400 宽 + 左右留白）。scene 4 拆成 7s `KAN-11` + 7s KAFKA 项目页，`DURS = [14,14,14,7,7,14,10]`，总长仍 80s，切点仍对齐旁白 0/14/28/42/56/70。成片 `preview/video/handover-pack-80s.mp4` = 8,014,489 B / 80.00s，0:50 抽帧复核：`0/0/0/30` 计数带、30 行 `NO SCORE · UNKNOWN`、角标 `anonymous · no token` | 完成 |
| 07 自检·v2 重写后（12-05） | 旧主题措辞 0 残留、24 条引用路径 0 缺失。抓到并修：§2 pitch 仍用三路线旧命名（`do not touch`）与"5 个人各问一句"→ 改四路线 + 实跑点名数；§4.6 工程 bullet 悬空、编号跳 5 → 独立成 §5 How we built it；§11.6 仍声明 TTS 旁白（成片无音轨）→ 改为字幕烧录 + 帧由 `pack-en.md` 渲染；§0/§1 仍写 90s → 80s；"six vs nine checks" 歧义 → 补一段解释两套计数；`byte-for-byte` → `line by line`（换行归一）；§7 首条把"第一屏"写成包 → 改回计数带。连带漂移：`docs/VIDEO-CUT.md` §1 写 90 秒 / 有旁白 → 标题降为"旁白版计划稿"并列出三处差异；`PRODUCT.md` 第 6 条承诺"每张纸一行灰字页脚"与实物不符（pack 无任何页脚）→ 改为"包内零审计词汇、仅一行 header"，与 `handover.test.js` 断言的零审计词一致 | 292/292、full-check 11/12 复跑通过 |
| 自检后面板复测（12-05 13:43） | cross 两轮各 12 评委：**4.70 / 4.65，均值 4.675，最低维 4.5**（round-2 的 Presentation 中位回落到 4.5，仍是那票"无旁白"的 3.5）。判定 `INELIGIBLE` 不变，缺口仍是 `cohort` / `calibration` / `forecast` 与 owner_tasks，均非本轮可解 | 记录 |
| 截图 | gallery 5 张 live + 封面已落盘（00-cover / 01-receipt / 02-checks / 03-no-record / 04-live-context / 05-second-site-kan1），fixture 已移除、gallery 闸门 PASS（12-05 审计修复后；第 5 张的仓库内源文件 `preview/real-panel-kan1-second-site.png` 12-05 入库，闸门计数由 4 变 5）。**已知差距**：01–04 截于 11-24/28，是 v2 之前的展开式收据布局；封面已于 2026-12-07 按 v2 重做（`preview/make-cover.py` + `preview/cover-spec.json` + 4 条哈希守卫，设计图明确标注非 live 截图，字节已同步到 `submission/gallery/00-cover.png`）；01–04 旧布局重拍仍受会话隔离限制（见 `docs/GALLERY.md`）。项目页完整表与 MOBL-27 面板图为可选补图 | 重截与封面由 owner 决定 |
| 视频排版修复（12-04） | scene7 `NO SCORE` 120pt 实测溢出 6px 已改 108pt，`rev-56-fixed.png` 单帧验证无裁切；**成片未重渲染**（本环境无 imageio_ffmpeg），旧片哈希 `845b535bf…` 仍在用。**12-05 起已失效**：90 秒旧片已删除，当前成片 80s 不含该镜头（见第 12 行与 `docs/VIDEO-CUT.md` §7） | 无需再做 |
| 状态对照工具（12-04） | `tools/status-contrast.js` + `npm run impact:contrast` 从 live JSON 现算：28 条有 workflow 状态却无授权记录、1 条状态正常但授权 1703 天；470 条断言已计入总数 | 完成 |
| 安装链接 | 第二站点已实测安装（KAN-1 收据）；签名安装链接提交前需在 Console Distribution 按最新版本重生成并过探针，过期签名死链不得出现 | owner |
| live 审计 | `runs/real-audit-mobl-30.json`：28 missing / 1 stale / 1 unknown；P2_ASSERT=judged PASS。P2 日期门 2026-12-07 已跨过：`npm run p2:gate` 用真实 editedAt（2026-11-23T09:16:22.636Z）现算 gap=14 ≥ 14 → OPEN、无复核留痕；11-28 / 12-06 为 5 / 13 天 → CLOSED（5 条反例测试）。**这是日期门现算，不是 live 重跑，不声称 P2_ASSERT=hit**；本机无 JIRA_TOKEN，匿名读 MOBL-57 返回 404 | 有 token 的完整 bundle 重跑可验 hit |
| 四端矩阵 | `docs/surface-matrix.md`（fixture KAN-3）与 `docs/surface-matrix-live.md`（MOBL-57）均 PASS；NO SCORE 发布口径统一为 debt=null | 完成 |
| bonus 材料 | `docs/mcp-examples.md` 含 live REST 抓包（MOBL-57，source=rest，全量在 `runs/live-provenance-mobl57.json`）；TWG live 抓包与视频 25s agent 段待 owner（需 Forge 运行时/录制）。12-05 审计：成片 0:42 的 KAN-11 fixture 面板页脚印 `source twg · Sample data`，已在 07 §7/§11.6 与 `docs/GALLERY.md` 声明它不是 live TWG 抓包 | owner |
| seed | 真实项目 seed 0/21 待 owner 填；`pull-seed.js` 已可拉真实 MOBL 21 条（human_label 留空）；simulated corpus 21 行与引擎逐行 0 分歧（形状证据，非校准）；校准文档与工具 2026-12-05 裁撤（无真实标签就无法校准，不再挂一个永远 DRIFT 的文件） | owner 对 21 条填 human_label/human_note 并重跑 corpus |
| 权重稳健性 | **F6 已被证伪并撤回**：六权重 ±20% 扰动在 simulated corpus 上 **11/42 翻转 top-5**（software 3/14、launch 4/14、portfolio 4/14）。工具、报告与闸门 2026-12-05 作为死重裁撤，结论保留在 `docs/METHOD.md` F6 行。不声称权重 calibrated 或 robust | 真实标签到位后可重建权重；在此之前任何精度声明都不成立 |
| AI 披露 | 已完成：`docs/AI-DISCLOSURE.md` + 07 §11.6 | 完成 |
| 本轮工程交付（T1–T5，2026-11-28；2026-12-05 裁撤标注台、试用包与 pilot 分析脚本） | ① 公开契约 `docs/SPEC-decision-debt.md` + `schemas/decision-debt.schema.json` + 独立审计 CLI `tools/dd-audit/`（唯一保留的离线复现入口）；② 评审单页 `docs/JUDGE-PACKET.md`（摘要 ≤300 字、证据表、live 收据、边界声明）；③ 视频分镜 `docs/VIDEO-CUT.md`（80s 版已录成，见 §0）；④ TWG provenance 校验 `tools/twg-provenance-check.js`（拒绝 REST/fixture 改标 twg）；⑤ 第二站点安装收据 `docs/INSTALL-SECOND-SITE.md`。标注台 `tools/label-ui/`、试用包 `tools/trial/`、一页版说明与试跑记录已随 2026-12-05 减面删除（没人跑过的东西留着只会被读成跑过）。断言总数见本表首行与 `docs/verification.md` | 完成 |
| GitHub | **已推送，0 ahead**（2026-12-05 18:2x 实测）：本地 `master` HEAD `789a090` = `origin/master`；`git rev-list --count '@{u}..HEAD'` = 0。远端 CI run #42（head `789a090`）conclusion=**success**：https://github.com/guyuezheng33-ai/mandate-decision-debt/actions/runs/47507094091 。本地 Node 22：`npm test` / `node verify.js` / `npm run ci` 全过（断言数当时基线 292、本轮见 `docs/verification.md`，不在此写死两个数字）。核对命令：`git fetch origin; git rev-list --count '@{u}..HEAD'`；CI 结论 `https://api.github.com/repos/guyuezheng33-ai/mandate-decision-debt/actions/runs?per_page=1`。仓库简介仍为 v1 主题（"authority receipt…"），文案与操作步骤见 `OWNER-TODO.md` §B | 完成；简介需 owner 在 GitHub 设置内改 |
| Marketplace | **在审**：listing `1796581168`（https://marketplace.atlassian.com/apps/1796581168），P&S 工单 **ECOHELP-192128**；工程自检 9/9 READY，文案 / 隐私条款公开 URL（200）/ 图标 48+144 / scope 说明 / P&S 问答齐备。2026-12-07 实测：审的是 **6.14.0（public，build 6014000）**；当天又在后台建过 **6.19.0（build 6014010，私人）**，但应用处于审批中，版本详情整页锁死（可见性、release notes、保存全禁用，连从未提交过的 6.13.0 也一样锁），无法切公开、无法提交——该 6.19.0 待获批后删除或直接改用新版本。同日 production 已部署 **6.20.0**（项目页页脚明写扫描上限），实站复核页脚为「本次只扫了 8 条（请求 25 条）· REST 降级每次上限 8 条 · 该项目还有未显示的条目」，即获批后要提交的是 6.20.0。同为 12-07 实测：listing 页在获批前对所有人不可见（"在获批之前没有人能看到此页面"），且提审期间 Forge 的 installation link 通道被禁（"This method is not available for apps currently listed on Marketplace"）——评委只能从 listing 安装，所以获批是评审可安装性的单点依赖。决定：等获批后把 6.20.0 切公开提交 | 等 Atlassian；获批后 30 分钟内可完成提交 |
| Devpost | **07 已于 12-05 全篇按 v2 主题重写（§0–§12，v1 措辞清零）**；此前 12-04 从快照原文级恢复并按当时基线同步（断言数随闸门变化，以 `docs/verification.md` 为准；ticket 凭证、5 张 live 图、官方五维自检与 4 家竞品对照齐备）；表单提交待 owner。12-05 审计修正：顶部加截止时间与规则链接；§4.6 状态拆分写错（把全 30 条的 25/3/1/1 记到 28 条名下）→ 改为 28 条 = 24 To Do / 3 Done / 1 Architecture Review；§7 计数带首位是 NUL 字符 → 改回 `0`；新增 §4.7 已知边界（cohort / calibration / forecast）与"没有它的周一"段（每个数字带文件:行） | owner |
| 部署 | production 环境 `696b5366-aa30-42fd-8cd6-1f4b2e7c8383`（appVersion 6）；已装于 `one-atlas-ngpq.atlassian.net` 与 `guyuezheng33.atlassian.net`；项目页正确路由 `/jira/software/projects/MOBL/apps/<appId>/<envId>` | 完成 |
| 待裁决 | D4 真实还款事件需启用 `write:jira-work`（门控第 13 项）；D10 Forge storage/scheduledTrigger 与「不持久化」立场冲突 | owner 拍板，工程不替选 |
| TWG 实测（12-07） | `teamwork-graph.atlassian.com/query-builder` 本机可用（登录 Guyuzheng33）；站点下拉有 Guyuzheng33 / one-atlas-ngpq / 顾月正 / Bitbucket。**站点选择不跨刷新保留**：F5 后回退 Guyuzheng33，执行前必须确认站点，否则会把"站点选错"读成"没数据"。白屏故障（骨架在、body 空）已定位并修复：`assets/home.<hash>.js` 返回 `ERR_CONTENT_DECODING_FAILED`（缓存里是坏响应），修法为刷新按钮右键 →「清空缓存并进行硬刷新」。同一会话内在 `one-atlas-ngpq` 实测：节点可读——`MATCH (i:JiraWorkItem) RETURN i` 得 LEO-47/LEO-49、`MATCH (p:ConfluencePage) RETURN p` 得 3 个页面、`MATCH (u:AtlassianUser {ari: $me}) RETURN u` 得 1 个用户（`$me` 有绑定）；属性投影与聚合不可用——`RETURN i.key AS k`、`WHERE i.key='…'`、无标签 `MATCH (n)` 均 0 行，`count(i)` 返回 `{}`。**关系边读不到**：`(u:AtlassianUser)-[r]->(i:JiraWorkItem)`、站点自带示例原样、显式关系类型、双向写法、加 365 天 `createdAt` 时间窗，全部 0 行。推论：bundle/scan 两条 queryKey 需要 issue→decisions/goals/reviewTraces 的边，在边可读之前做不出来，app 保持 REST 降级——`source=rest`、goals/traces=unknown 是数据侧现状，不是本仓库缺陷。queryKey 注册入口在 UI：已保存查询 → 构建查询 →「保存查询」保存到 Forge 应用（forge CLI 无 `version create`，此前卡点即此） | 已核实并记录；关系边可读性待 TWG 侧变化后复核，不重复试探 |

| 12-07 自主加固 | ① 封面按 v2 重做：`preview/make-cover.py` + `preview/cover-spec.json` + 4 条哈希/数字守卫，v1 标题 "Who approved this" 清零，明确标注 designed cover、非 live 截图，字节已同步到 `submission/gallery/00-cover.png`；② P2 日期门现算 `npm run p2:gate`：真实 editedAt 2026-11-23 → asOf 12-07 gap 14 ≥ 阈值 14 → OPEN、无复核留痕；11-28 / 12-06 为 5 / 13 天 → CLOSED（5 条反例）。**这是已抓证据的日期门现算，不是 live 重跑，不声称 P2_ASSERT=hit**；本机无 JIRA_TOKEN，匿名读 MOBL-57 返回 404；③ 竞品强制闸门 4→5 家（加 Handoff Receipt + 缺项反例），与 07 / COMPETITORS.md 一致。断言数见 `docs/verification.md` | 完成；完整 P2 live 重跑待凭据 |

| 跨站对照（12-07） | 新增 `npm run impact:crosssite`（`tools/cross-site-contrast.js` + 4 条反例）：从两份已归档 run 现算同一引擎的两站点输出——MOBL 30 条 → 0/1/28/1；KAFKA 匿名 30 条 → 30 unknown、0 编造 finding，且必须保留 `not a customer` / `not impact evidence` 声明；两站点均非客户，只证明行为不证明采纳率 | 完成 |

## 用法

- 任何文档写状态前先对本表；对不上就改文档，不改本表来迁就文档。
- 本表更新时改基线日期，并同步 00 / 07 / 10 头部的基线引用。
- 程序断言：`tools/doc-structure.js` 的 `statusBaselineCheck`（缺日期、缺引用、相反陈述 → FAIL）。

## 2026-12-08 — Marketplace review unblocked

- The three required actions in ECOHELP-192128 are submitted: Partner Verification identity
  form, Privacy & Security tab, Security Questionnaire.
- The privacy policy URL that had been declared on the listing (telegra.ph/Privacy-Policy--Mandate-11-25)
  returned 404; a real page now exists at telegra.ph/Privacy-Policy--Mandate-12-08-2, plus a security
  policy at telegra.ph/Security-Policy--Mandate-12-08. The listing details field is read-only while
  the app is pending approval, so the replacement URL was sent to the review team in the ticket.
- Version state: 6.14.0 (build 6014000) is PUBLIC as the version held for review, 6.19.0 (6014010)
  and 6.13.0 (6013000) are private. Functional review is quoted at roughly 10 business days from the
  completion of the required actions.

## 2026-12-12 — 现状（覆盖上表所有与之相左的行）

上表的基线停在 12-05；以下每一条都是当天实测，写在前面，读表时以本节为准。

| 事实 | 2026-12-12 实测值 |
|---|---|
| 仓库 | HEAD `5ee2b64` = `origin/master`，工作树 clean；CI run [48947792682](https://github.com/guyuezheng33-ai/mandate-decision-debt/actions/runs/48947792682) conclusion=**success** |
| 断言与闸门 | `npm run build`（ui:build + verify）**470/470 PASS**；`npm run submission` **15/15 READY**（含 videoHost / gallery / installLink 全部 PASS，12-05 那两条 FAIL 已消） |
| 部署 | production **6.37.0**（2026-12-15 第五次 `forge deploy -e production`：站点台账 `siteProjects` + 项目页「本站排行」+ 待办表 `Fix list (.csv)`，445 断言 / 57 套）。此前 12-15 第四次 6.37.0 上线站点榜；12-13 三次：6.33.0 判决带、6.34.0 Rovo 提示词、6.35.0 复制回执与收据失败定位）。6.30.0 相对 6.28.0 的三处改动：项目级等级新增 `partial`（不再拿 healthy 盖住"4/8 读不出来"）、`trace-drift.daysSinceChange` 改以调用时刻为观测点、`sources[].url` 不再为空；6.33.0 把发布判决写进 Rovo agent 的描述、开场问与 `prompt.md`；6.35.0 加 Copy pack 的 3 秒回执 |
| MCP 真机 | 第三方 MCP 客户端连 `https://mcp.atlassian.com/forge/c3df8fe6-…`：initialize 200 · tools/list 恰好 3 个只读工具 · tools/call 三个全部 200 且取回租户真实数据。**12-19 复抓（官方 `@modelcontextprotocol/inspector`，无 Forge 上下文、无本地 fixture）：三条工具全 200，`source:"rest"`，原文含 `at`/`client` 存于 `runs/mcp-live-2026-12-19.json`**；实跑 payload 见 `docs/mcp-examples.md` §"Client check (2026-12-19)"。站点侧开关 `Expose tools to MCP-compatible apps` 在**两个站点均已 Enabled**（主站 one-atlas-ngpq 2026-11-24 起、评委副本站 guyuezheng33 2026-12-19 打开；Atlassian 默认关闭，评委要连就必须开） |
| 项目页页脚 | `0 confirmed Decision debt · 4 scored · 4 unread · 4/8 countable · 4 unknown · 4 with a gap, certainty 32%` —— 与 Devpost 正文逐字一致；`healthy` 已从该位置消失（`grade: partial`） |
| 漂移实跑 | MOBL-57：`decidedAt 2026-11-23`、`inProgressSince 2026-10-01`、`observedAt 2026-12-12` → `daysSinceChange 19 ≥ 14`、`drifting: true`。这是第一份"日期门现算"之外的 live 结果 |
| 演示片 | YouTube public `https://youtu.be/l3EcAeDM6vk`（1:07 / 67.02s，可选 1080p，有音轨）；上传的就是 12-14 重剪后的 v7 成片（2,953,058 B，前三镜为带判决带的 6.35 构建裁切），字节未改，已于 2026-12-21 上传并回填 |
| Devpost | 已提交（项目页 https://devpost.com/software/mandate-eyszib）。**已知偏差**：正文写 "A Forge app in production (6.28.0)"，线上已 6.37.0（断言 437 · 57 套），待 owner 在编辑页改这两处数字并粘贴 `08` 的一段 |
| Marketplace | 仍在审（listing 1796581168 / ECOHELP-192128）；送审版本 6.14.0，若获批上架的是旧构建，需立刻切 6.37.0 |
| 仍缺 | 真人 pilot 0 次（Impact 唯一硬缺口）；gallery 01–04 为 v2 之前布局（重拍受站点会话隔离限制，需 owner 登录后截） |

## 2026-12-12（晚）— 决策收据 + 门禁

在"分数可被信任"之外补了一层"分数可被反对"：一次扫描可以压成一张收据，第三方不联网就能把每个数字重算一遍。

| 事实 | 实测值 |
|---|---|
| 引擎 | `src/engine/receipt.js`：`buildReceipt` / `verifyReceipt` / `deltaOf` / `gate` / `rulerOf`；schema `mandate.receipt/1`；`receiptId = r- + sha256(canonical body)` 前 16 位 |
| CLI | `tools/mandate-receipt.js` 三个子命令 `build` / `verify` / `gate`（退出码 0/1，可直接当 CI 门禁）；`tools/receipt-check.js` 校验 `receipts/*.json` 全部；`tools/receipt-tamper-demo.js` 11 种伪造演示 |
| 真实收据 | `receipts/mobl-2026-11-28.json` → `r-49553646aa00b4b9`，MOBL `watch` · debt 24 · 29/30 scored · 1 unread；`receipts/kafka-2026-11-28.json` → `r-0bf58e7af2e176fb`，KAFKA `unknown` · debt `null` · **0/30 scored**。两张都 `verify` PASS |
| 篡改 | 只改字段：5/5 被内容哈希抓到；连哈希一起重算：6/6 被算术抓到（`项目 grade` / `项目 debt` / 条目 `debt` / `certainty` / `countedCount`）。合计 **11/11 ALL CAUGHT** |
| 门禁 | 同收据自比 → `GATE PASS 新增带债 0/0`；MOBL vs KAFKA → `不可比：两份收据属于不同项目`，exit 1；无 `--since` 时只登记基线（`BASELINE`，exit 0），不把 30 条当作"新增" |
| 闸门 | `npm run ci` 增加 `receipt:check`；`.github/workflows/ci.yml` 增加 "Receipts verify offline" 与 gate 冒烟两步；`verify` 断言 369 → 381 |
| 文档 | 新增 `docs/RECEIPT.md`（契约 / 真实输出 / 不证明什么）；README 中英各加一节；`site/index.html` 新增 "A receipt, not a score"；`docs/SPEC-decision-debt.md` 新增第 11 节 |
| 边界 | 收据**不是签名**：无服务端、无私钥，防篡改靠"能被发现"而非"能被阻止"；也不证明租户里真有那些记录。旧扫描（无 `edges` 字段）在 verify 时输出一条 warning，说明可判性由 P2 判据 + 依据状态反推 |





### 2026-12-12（深夜）— 收据在浏览器里自证

上一轮的问题是位置：收据只在 CLI 里，评委不装 Node 就看不到。这一轮把它搬到页面上，并且让"页面会不会偷偷同意 CLI"变成一条测试。

| 事实 | 实测值 |
|---|---|
| 页面 | `site/receipt.html`：内嵌 `receipts/mobl-2026-11-28.json` 原文（约 79 KB 的单页），打开即在标签页内重算 schema / 内容哈希 / 30 条逐条 / 项目合计，结果 5 行全绿 + 1 条忠实 warning（30/30 无 edges，可判性由 P2 反推） |
| 校验器 | `site/assets/receipt-check.js`：Web Crypto 实现同一套算术；**不是第二套规则**——`test/site-receipt.test.js` 把浏览器版与 `src/engine/receipt.js` 放在两份真实收据上对跑，断言同 id、同 summary、同判决 |
| 反证 | 改一位 → 两边都报 `content hash does not match` + 该条 `debt` 与判据之和不符；连哈希一起重封 → 两边都**只**靠算术抓住，id 一致 |
| 防漂移 | `tools/receipt-page.js` 从收据文件生成页面，`--check` 进 `npm run ci` 与 CI（"Receipt page matches the receipt it embeds"）；页面内嵌旧收据即红 |
| 实测渲染 | 无头 Chrome 加载本地静态服务实测：`VERIFIED` · `r-49553646aa00b4b9` · 5 行检查全绿 · 30 行表格渲染正常（首版把 detail 写进了圆点 span，导致整块重叠，已修） |
| 第二张页 | `site/receipt-zero-scored.html`：KAFKA 那份 0 分收据也验得过，标题直接写 "This receipt proves nothing. It still verifies."；`tools/receipt-page.js` 默认生成两张（PAGES 表），`--check` 两张都比 |
| 入口 | `site/index.html` 收据节新增 "Open this receipt in your browser →"；README / `docs/RECEIPT.md` 各加一节 |

### 2026-12-12（第二轮自检）— 机器痕迹、过期数字、首屏可读性

| 事实 | 实测值 |
|---|---|
| 机器痕迹 | 仓库内不再有本机绝对路径：`docs/evaluation.json` 的 `input.path` 改为相对 inbox，`docs/incremental-eval.json` 的 cache 只留文件名，`test/scan-budget.test.js` 改成 env 覆盖 + 仓库上一级，`tools/authority-eval.js` / `tools/matrix-live.js` / `tools/mandate_probe.js` 的提示与 docstring 去掉盘符路径，`tools/cdp-shot.js` 与 `tools/drop-check.js` 改按 `CHROME_PATH` + `ProgramFiles` 找 Chrome，`preview/video/build-v2.py` 等三支脚本改读 `FFMPEG` 环境变量 |
| 过期数字 | `docs/VIDEO-CUT.md` §6 从 334/43 套改为 410/53；`marketplace/CONSOLE-CHECKLIST.md` 从 369 改为 410/53（两处都标了 2026-12-12） |
| 表格破损 | `docs/STATUS.md` 末行残留一处写坏的换行转义（本该换行，却被写成行内代码），把"入口"整行压在上一行里；已拆成两行 |
| 首屏 | README 第 3 行原把 4 KB 签名安装链接塞进一句话；现在首屏是 Site / Demo（六个时间码）/ Install（锚点）/ CI，签名链接单独成 `## Install on your Jira` 一节，`tools/install-link-probe.js` 仍 PASS |
| gallery | `g4-check-any-receipt.png` 从 1752×606 的窄条重拍为 1440×691（2 倍 2880×1382），四张同宽；画面仍是 "Check a receipt you were given" 与 "Break it on purpose" 两节原文 |
| 复跑 | `verify 410/410`、`npm run check` CLEAN 12/12、`npm run links` 18/18 全 200、`node tools/receipt-page.js --check` 两页一致、`node tools/drop-check.js` 线上 DROP PATH OK、`npm run devpost:claims` production 6.30.0 · 410 · all numbers agree；CI（c94b9df / 30ba7aa / 13ff9a4）全 success，线上三页与安装链接、YouTube 均 200 |

### 2026-12-12（第三轮）— 第二个实现：换一门语言，同一条答案

| 事实 | 实测值 |
|---|---|
| 第二个实现 | 新增 `verify_receipt.py`：只 import `hashlib` / `json` / `sys` / `math`，按 `docs/METHOD.md` 与 `docs/RECEIPT.md` 重写，不是从 `src/engine/receipt.js` 移植。两份真实收据复算后 `receiptId` 与 JS 引擎逐字节相同（`r-49553646aa00b4b9` / `r-0bf58e7af2e176fb`），debt / grade 也相同（24 watch / null unknown） |
| 为什么算护城河 | 浏览器版刻意与引擎同一套规则（点击即证），因此只能证明"代码没漂"；Python 版从方法说明重写，共享的只有规则本身。若两边结论不同，错的是规则，而不是某一份实现 |
| 差分测试 | 新增 `test/python-parity.test.js`（3 条）：两份真实收据两边都 ok 且 id/debt/grade 相等；11 种改动（含 6 种重封印）两边都必须 `ok=false`，且 **problems 条数逐条相等**（只比 ok 会放过"一边抓 1 条、一边抓 3 条"）；反向护栏：py 只许 stdlib、引擎与页面不得引用 py |
| 数字同步 | 410/410 · 53 套 → **413/413 · 54 套**；`tools/sync-counts.js` 回填 8 个文件（含 07 / STATUS / JUDGE-PACKET / AI-DISCLOSURE），`npm run proof` 重生成 `docs/verification.md`，`npm run docs:check` 全绿 |
| 入口 | 落地页收据节终端块加 `$ python verify_receipt.py receipts/*.json` 与一行输出，并加一段英文说明；README 增 "A third implementation, in another language"；`docs/RECEIPT.md` 增同名一节；07 §4.4b 追加第三段（owner 粘贴，纯追加） |
| 复跑 | `verify 413/413`、`npm run check` CLEAN 12/12、`npm run links` 18/18、`npm run devpost:claims` production 6.30.0 · 413 · all numbers agree；`python verify_receipt.py` 2/2 VERIFIED |

### 2026-12-13（第四轮）— 粘贴面压到一次，页面输出改为逐字

| 事实 | 实测值 |
|---|---|
| 提交面 | 07 §4.4b 原为四段（收据 / 浏览器 / 另一种语言 / MCP），现并成**一段**，末尾带一句 MCP；四段合一只为减少 owner 半夜粘贴漏段的风险 |
| 粘贴文件 | `08_线上追加段_粘贴用.md` 重写为「两步 + 逐句可核对表 + 贴完自检」：第 1 步两处查找替换（6.28.0 → 6.30.0、旧断言数 → 413 / 54），第 2 步一段粘贴，第 3 步两条自检命令 |
| 对照表逐条实测过 | 表里引用的输出不是凭记忆写的：`verify` 实打 `PASS  mobl-2026-11-28.json  MOBL · software …` + `debt 24 · grade watch · 29/30 scored · 1 unread`；`gate` 跨项目实打 `NOT COMPARABLE: …（MOBL vs KAFKA）` + `GATE FAIL  not comparable — nothing was subtracted`，exit 1 |
| 落地页 | 终端块里 `verify` 的输出原是把三行拼成一行的缩写，现改为 CLI 真实输出三行（首行 / debt 行 / receipt id 行），与 `node tools/mandate-receipt.js verify` 逐字一致 |
| 复跑 | `verify 413/413`、`npm run check` CLEAN 12/12、`npm run devpost:claims` all numbers agree；移动端 390 宽复查终端块不溢出 |

### 2026-12-13（第五轮）— 两个产品级动作：陌生站点四连跑 + 一句话发布判决

| 事实 | 实测值 |
|---|---|
| 陌生站点扩样 | 新增三份匿名跑批：`issues.apache.org` SPARK、`jira.atlassian.com` CONF（Cloud）、`issues.jenkins.io` JENKINS，各 30 条；连同既有 KAFKA 共 **4 个项目 · 3 个 Jira 部署 · 120 条 · 0 分 · 0 条编造 finding**。表由 `node tools/third-party-table.js --check` 从 run 现算，`docs/THIRD-PARTY.md` 不可手改 |
| 匿名产物自证 | `scripts/real-audit.js` 在无 token 时必须自己写入 `anonymous: true` 与 `note`（not a customer / not impact evidence）；三份新 run 重跑后均带该字段，`test/third-party-table.test.js` 470 条断言钉住 |
| 发布判决 | 新增 `releaseCall` / `releaseLine`（`src/engine/release-call.js`，无依赖，界面 bundle 可用）：没判 → `NO CALL`；判过不足一半 → `NO CALL`；`partial`（下界）→ `NO CALL`；`at_risk`/`critical` → `BLOCK`；其余 `SHIP` 且债务照印。不进收据、不进哈希 |
| 判决四端 | CLI `verdict`（退出码 SHIP 0 / BLOCK 1 / NO CALL 3）；两张收据页在标签页内重算并静态渲染；`verify_receipt.py` 打 `call  …` 且与 JS 逐字相同；手交包首行（MOBL `SHIP  debt 24 · watch · 29/30 scored`，KAFKA `NO CALL  0/30 scored — nothing was scored`） |
| Rovo | `manifest.yml` 的 agent 描述与对话开场加"能不能发"，`src/agent/prompt.md` 新增四规则表与两种回答形状；`manifest check OK 3 actions · 4 functions · 3 scopes`（待 deploy 生效） |
| 实测 | `verdict` 两份真收据分别 0 / 3；`receipt-page --check` 两页一致；`drop-check` DROP PATH OK；390 宽截图 `#verdict` 892×242 不溢出 |

### 2026-12-13（第六轮）— 判决进 Jira 界面 + 五分钟内可自证的三个入口

| 事实 | 实测值 |
|---|---|
| 判决进界面 | 评委第一眼看的是 Jira 项目页，此前那里只有四栏和分数，判决只活在 CLI 与收据页。`src/ui/src/app.js` 现 import `releaseCall`/`releaseLine`，项目页顶部渲染 `.callband`（`CAN WE SHIP?` + 一行判决）。与 CLI、两张收据页、手交包、Python 校验器共用同一函数 |
| 切边说清楚 | 真机首次读到的行是 `NO CALL 4/8 scored — the grade is a lower bound`。项目页一次只扫 8 条（`src/ports/evidence.rest.js` 的 `REST_SCAN_CAP`），等级是下界，这行现在自己补一句 `more work items exist than this page shows`，不假装是全量 |
| 读全量为何没做 | `PROJECT_SCAN_REQUEST` 已是 25、`listContextDebt` 允许 25，卡在 REST 端口自家 8 条上限：要到 30 需 30 次 hydrate（resolver 时限内几乎必然超时）；TWG 批量端口需注册 `MANDATE_QK_BUNDLE`/`MANDATE_QK_SCAN`（生产未注册，故一直走 REST）；把 demo 收据打进包会被读成写死的演示路径。三条都不满足"先离线验证收益再发布"，故不采纳，改为在界面上诚实标注切片 |
| 一键弄坏 | `tools/receipt-page.js` 新增 `?break=1`：把内嵌收据里一条 `w:25` 改成 26，跑同一次重算，滚动到判决。实测徽章 `DOES NOT ADD UP`、`NO CALL 29/30 scored — the file no longer adds up`。收据页正文加了指向它的可见链接，评委不需要装 Node 就能看见"改一个数就崩" |
| 首屏三种自查 | 落地页 lede 之后加 `CHECK IT BEFORE YOU TRUST IT — THREE WAYS, NO INSTALL`：看它失败 / 拖进任意收据 / 一条命令离线验两份 |
| 一眼懂的对比 | 新增整节 `Why this is not another approval trail`：六行四列（Group Sign-Off / Approval Path / SealDoc / DecisionChain / Handoff Receipt / Mandate），最后一列问"陌生人能不能重算"。DecisionChain 重叠不回避，正文写明它要先注册决策，Mandate 只读现网站点 |
| 手机端 | 390 宽下四列被切掉结论列，改为逐条堆叠并给每段打标签（`Needs from you` / `What you get back` / `Recomputable by a stranger`），复测 398×1863 完整 |
| 问题的量级 | 落地页补一句实测：一个项目里 28/30 条有正常状态却完全没有审批记录，一条 1,703 天未复核。数字来自已提交的 run，不是问卷 |
| 复跑 | `verify 424/424`、`npm run check` CLEAN 12/12 · 0 失败；`receipt-page --check` 两页一致 |
| 真机 Rovo 实跑 | 12-13 在 `one-atlas-ngpq` 的 MOBL-57 页打开 Rovo，选 `Context Auditor`（目录里显示为 "Mandate — Authority Audit for Jira"），三条 starter 都在。问"can we ship this release"，答案 `NO CALL — 4/8 scored…` + `MOBL: 0† — PARTIAL, certainty 0.32` + `Look at MOBL-57 first — 1637 days`+ `Next: Alana Grant needs to confirm…`；问"when did this record last change, and who re-confirmed it"，旧提示词把 drift 的 20 天说成 "not confirmed for 20 days"，与本页上方的 1,703 天并排看像自相矛盾 |
| 改了什么 | `src/agent/prompt.md` 原来没有 `traceDrift` 的回答形状，模型只能自由发挥。补一节：先给"改于 {date}，距 {observedAt} 共 {daysSinceChange} 天"，再给"由 {owner} 于 {date} 批准，该批准已 {days} 天未复核，面板印的是这个数"，最后给下一步；末尾一条硬规则写明"两个数、两个钟，永远不要用同一句话" |
| 复测 | deploy 到 **6.34.0** 后新开对话重问，答案变成 `changed on 2026-11-23 — 20 days before 2026-12-13 — and no re-confirmation is recorded since the change` / `authorised by @Alana Grant on 2022-03-26; that approval has gone 1,703 days without re-confirmation, and the panel prints that number, not the drift` / `Next: @Alana Grant re-confirms MOBL-57`。两个钟分清，owner 点名 |
| 截图 | 真机 1280×960 存为 `docs/gallery-1212/g5-rovo-agent.png`，README 里标为"可放可不放的第五张"：放上去 Impact 从"没人用过"变成"在真站点被问过一次"，但它视觉弱于前四张 |
## 12-14 补（第八轮）— 评委实际会点的那条路径

| 事实 | 实测值 |
|---|---|
| 副本构建曾是陈年版本 | `forge install list` + `environments list`：副本 `af8ffd49` 的 production 最后部署是 **12-09**（v2），即评委装的不是 6.35.0。已用新脚本 `tools/deploy-judge-copy.ps1`（临时换 `app.id` → deploy → 立刻还原，带还原校验）把它部署成当前代码；`guyuezheng33` 项目页实测出现判决带 `NO CALL 1/1 scored`、`Copy pack`、`Release sheet 7 of 9 checked`，副本 `index.js` 146,411 B 含 6.35.0 独有串 `Paste it into the thread` |
| 发布纪律 | 副本 deployment **不跟随**主 app 前进。此后每次改代码，主 app deploy 后必须再跑一次该脚本，否则评委看到旧 UI（已写进 `docs/JUDGE-PACKET.md`） |
| 签名安装链接复测 | 12-14 打开安装页正常：`Mandate · Handover Pack for Jira` + `Get app` + 三个只读 scope（View Jira issue data / Read work items via Teamwork Graph / Read Atlassian users via Teamwork Graph） |
| 首屏强度条 | 落地页新增 `.proofbar` 三行（426 断言 / JS+Python 必须同 receipt id / 11 伪造 11 抓，6 条重封过哈希），插在首屏与"三种自证"之间——并列时 Tech Impl 第一顺位 |
| 四条 bonus 证据页 | 新增 `docs/BONUS-EVIDENCE.md`：每条给出文件/行、60 秒核对方法，以及"它不证明什么"。TWG 那条如实写 `node tools/twg-provenance-check.js` 仍打 `INCOMPLETE` |
| 真人跑测施工图 | 新增 `docs/PILOT-RUN.md`：3 人 × 2 任务、45 分钟/人、每题念什么、数据落 `pilot/scorecard.csv`、`npm run pilot:stats` 打不出三个 median 就不许写结论 |
| 冷读施工图 | 新增 `docs/COLD-READ.md`：3 个陌生人 × 10 分钟、**不解释**、逐字三问、五种卡点的判定与"只改三个人都卡住的那一句"；跑完把原话回填进该文件表内 |
| 首屏强度条（README） | `README.md` 在 Short definition 后加一行：470 assertions / 两个实现必须同 `receiptId` / 11 伪造 11 抓（6 条重封过哈希）——与落地页 `.proofbar` 同一组数字 |
| 重剪施工图 | 新增 `docs/VIDEO-230.md`：2:30 七段分镜、逐字旁白、6 段录屏清单、真人素材归一化 ffmpeg 命令、换片要同批改的四处（`VIDEO-CUT` / `JUDGE-PACKET` / `STATUS` / `test/video-size-consistency`） |
| owner 粘贴稿 | `08_线上追加段_粘贴用.md` 增第 5 步：三行强度条、四条 bonus 段、安装路径一句话、跑测段（含"没数据只写诚实版"）、以及"换片后 Video 字段怎么改" |
| 复跑 | `verify 437/437`、`npm run check` CLEAN 12/12、`npm run submission` READY 15/15、`docs:check` 一致、`receipt-page --check` 两页一致、`devpost:claims` → production 6.37.0 · 470 assertions · all numbers agree |
| 成片与已装构建同屏（本轮最后一处不一致） | 旧 67s 片的前三镜是 6.25 构建的截图，没有判决带；评委装上的是 6.35，首屏就写着 `CAN WE SHIP? NO CALL 4/8 scored`——片子与产品对不上。处理：`preview/video/crop-1214.py` 从 12-13 真机整屏 `site/assets/jira-page.png`（980×785，含判决带、四栏计数、`Release sheet 3 of 9 checked`、页脚 `8 of 25 requested scanned`）切出四块，`build-v3.py`（v2 的同一时间轴；版本号记作 v7，避开 §1 里旧的 v3）只换画面、不动九段旁白与字幕，首镜角标改为 `NO CALL · 4 of 8 scored`。重出：`handover-pack-80s.mp4` 67.00s / 1920×1080 / 24fps / AAC 48k mono / 2,953,058 字节。`test/video-size-consistency` 1/1，随后 `verify 426/426`。**YouTube 上仍是 12-09 旧剪，重传由 owner 执行**（`docs/VIDEO-CUT.md` §1 与 `docs/JUDGE-PACKET.md` 已同步写清） |

## 12-13 晚补（第七轮）— Design / Impact 的可感知化

| 事实 | 实测值 |
|---|---|
| 首屏换叙事 | H1 由"Twenty-five work items. The page shows eight."改为 `You inherited this project. Twenty-eight of its thirty decisions have no record.`；原来那句 25 vs 8 降级成 h1 下方一行 `.fine.cap`，诚实保留但不再当门面 |
| 首屏换图 | `site/assets/jira-page.png` 由 12-09 旧构建换成 **12-13 当天真机整屏**（980×785，裁自 1280×960 原始截屏）：判决带 `NO CALL 4/8 scored`、四栏 0/1/3/4、八行判定、`Release sheet 3 of 9 checked`、页脚 `8 of 25 requested scanned` 同框。图注改为交代 tab 行 `Summary · Timeline · Backlog · Active sprints · Mandate · More`，并指回第②步 |
| Impact 并排图 | 新增 `site/assets/gap-left.png`（Jira 自己的 All work，50 of 53，每行都有经办人，没有任何字段记录谁批准）与 `gap-right.png`（同一项目在 Mandate 里，28/30 无审批记录）。两张同租户同日截屏，图注写明"左边的数字不是截图推的，来自仓库里的 run"；图片可点开原尺寸 |
| 量级成一节 | 落地页新增 `The size of the gap, measured`：三张统计卡（28 of 30 / 1,703 days · MOBL-57 · Alana Grant · 26 March 2022 / 0 of 30）、并排双图、三角色表（明天发版的人 / 面对季度评审的 delivery lead / 要交接的人，各配他会说的那句 + Mandate 回的那句）、边界声明"one project, not a survey · we did not run a user study · not claiming hours saved" |
| 第一分钟 | 新增 `What happens in your first minute` 三步（一键安装三 scope 全读 / 打开任意项目、扫多少印多少 / Copy pack 三张表一份 Markdown，不上传），插在 `A receipt, not a score` 之前 |
| 对比表收权 | `table.compare` 第 2、3 列降为 `#8b8578`，只把第 4 列 `Can a stranger recompute it?` 加粗为主色——六行不能砍（`docs/COMPETITORS.md` 与 `submission-rules` 钉着五家点名竞品），改为一列收权 |
| 复制回执 | `src/ui/src/app.js` 的 Copy pack 复制成功后弹 3 秒 toast：`Copied — 30 items · 3 of 9 release checks · first ask: Alana Grant. Paste it into the thread.`（数字取自同一次 payload，不另算）；`tools/receipt-page.js` 的失败行改为 `It stops at check N of M — <judgement>: <detail> (n of M checks disagree)`，不再只说"对不上" |
| 缩略图 | `docs/gallery-1212/thumb-side-by-side.png`（1200×630）：左 Jira All work、右 Mandate 同项目，标题 `Nothing on the left is broken. That is the problem.`，供 Devpost 列表缩略图 |
| 断言 | 424/424 · 56 套 → **426/426 · 56 套**（site-caption 增两条：首屏图声明尺寸必须与文件 IHDR 一致；并排图两张都在盘上且尺寸一致）。`tools/sync-counts.js` 回填 7 个文件，`docs/VIDEO-CUT.md` 手工补两处 |
| 复跑 | `verify 426/426`、`npm run check` CLEAN 12/12、`npm run submission` READY 15/15、`npm run docs:check` 一致 |

## 12-13 清理与归档

本次删除与归档的清单只写在下面这张表里，**表里提到的旧路径都已不在仓库中**，所以不再用反引号当路径引用（死链闸门只认现存文件）。

| 动作 | 对象 | 去向 / 依据 |
|---|---|---|
| 删除 | preview/video/vo、vo2 两版旁白分段（约 70 MB） | 正片用的是 vo3 九段，仍在库；两版是废稿 |
| 删除 | _attic 下的 90 秒旧片、无声母版、字幕修补中间版、逐帧 QC 图与混音分段（约 50 MB） | 成片是 `preview/video/handover-pack-80s.mp4` |
| 删除 | _attic/adr-src 的 19 个分篇 | `docs/ADR.md` 已完整收录 ADR-0001…0019 |
| 删除 | owner 目录下的 audit-logs（12-05 体检原始输出）、logs/run.log、_landing_tmp.html | 结论早已进本文件，原始输出不再需要 |
| 归档 | AUDIT.md、FIX-PLAN.md、PROMPT_改版_拿奖优先.md、MCP-LIVE-VERIFICATION.md、OWNER-TODO.md、SUBMISSION-STATE-1212.md | 移到 owner 目录的 _attic/_old-1213/；当前事实源是 00 操作手册 + 07 + 08 + 本文件 |
| 归档 | submission/gallery-new 的九张裁切与整页截图 | 移到 _attic/_old-1213/devpost-old-gallery/；上传用 `docs/gallery-1212/` |
| 同步 | Devpost 行 6.33.0 / 423 改为 **6.34.0 / 424**；marketplace/CONSOLE-CHECKLIST 的 410/53 改为 **424/56** | `npm run devpost:claims` 现跑 production 6.37.0 · 470 assertions · all numbers agree |
| 修死链 | AI-DISCLOSURE 里指向 narrate.py（从未入库）的一行，改为指向 `preview/video/vo3/` 九段实拍旁白与 `preview/video/narration.txt` | 披露改成可核对的实物 |
| 修死链 | VIDEO-CUT 的 YouTube 行（仍写"未完成"）改为已上传 1:07 public；Rovo 行改为已真机跑通并有截图 | 与 07 Video 槽、`docs/gallery-1212/g5-rovo-agent.png` 一致 |


## 12-15 补（第九轮）— 站点台账：从"一个项目一页"到"一个站点一张榜"

| 项 | 事实 | 怎么验 |
|---|---|---|
| 新能力 | 项目页底部新增 `THIS SITE, RANKED`：列出本站点前 6 个项目，每个扫 8 条，同一台引擎、同一套判据，按"待补记录条数"排。行内是 `key · 项目名 · N to file · 债 · 等级 · 已计分/已扫 · release call`。本页那一行标 `THIS PAGE`，不再重复扫 | `one-atlas-ngpq` 的 MOBL 项目页滚动到底 |
| 为什么加 | 只会出一页的项目，评委会读成"一个项目一个视图"；榜单把同一份判决扩到站点级：哪个项目压着最多没上纸的工作，一眼能排出来。这是 Impact 维度缺的那半句"不只一个项目"，也是 Innovation 维度"不是又一个看板"的落点 | 榜单第一行是 `ENGS · Engineering Support · 8 to file` |
| 纯逻辑单独成文件 | `src/engine/ledger.js`：`rankRows`（债降序 → 待补条数降序 → key，稳定）/ `ledgerBounds`（scanned / failed / listed / perProject / truncated）/ `worstOf` / `rowOf`（`debt` 为 null 绝不写 0）/ `capCount`（1..20，缺省 6）。**不碰网络**：一个项目扫 8 条要几秒，六个串行会撞函数超时，所以扫描由界面并行发起，本文件只吃已回来的结果 | `node --test test/ledger.test.js` 12/12 |
| 新 action 只给界面 | `siteProjects` 列站点项目清单（`/project/search` 三段降级：带排序 → 不带排序 → 旧 `/project`），**不进 `ACTIONS`**（agent / MCP 仍是三个只读工具），单独在 `UI_ACTIONS`，`test/entry` 断言两条互不污染。列不出来时返回 `E_SCOPE` + HTTP 状态码，界面写"列不出这个站点的项目 · HTTP 403"，而不是说"这个站点没有项目" | `test/entry.test.js`、真站点页脚 |
| 失败分层 | 榜单失败只在榜上方说一句，本页分数照旧；抓不到清单**不等于**这一页读不出来。`ledger.error` 带 `detail`（`HTTP 4xx`） | 断网重载即可复现 |
| 真机实测 | `one-atlas-ngpq` 主站点 MOBL 项目页：清单 7 个项目、扫 6 个、每项 8 条，**约 30 秒填满**（首屏不受影响，榜单是页面加载完成后的后台填充）；实测榜首 `ENGS 8 to file · 8 of 8 scored`，MOBL 本页 `3 to file · 4 of 8 scored` | 真机截图 `docs/gallery-1212/` 待补；本表数字来自 2026-12-15 16:0x 实测 |
| 边界写清 | 页脚明写 `7 projects scanned · 8 items each · lower bound`；只列前 6 个就给 `only within the first N projects listed`。榜单是下界，不是全站审计 | 同上 |
| 断言 | 437 → **438**（`ledger` 套 12 条：排序稳定、债相同按待补条数、缺 counts 不当 5 条、失败不混入、`truncated` 边界、`worstOf`、`debt` 不写 0、`capCount` 夹取、`siteProjects` 去重/截断/空清单/无端口） | `node verify.js` → `470/470 PASS` |

## 12-15 补（第十轮）— 待办表：诊断到此为止的产品，在这里把"欠一条记录"变成"明天早上做什么"

| 项 | 事实 | 怎么验 |
|---|---|---|
| 新能力 | 项目页多一个按钮 `Fix list (.csv)`：把这一页里 `missing` / `stale` / `contested` 的条目导成一张 CSV，列名用 Jira 导入器的默认字段（Summary / Issue Type / Description / Labels），导入后就是看板上一排工单，每张写着"给谁签、缺哪几条判据、打开哪条 issue" | 项目页 `Copy pack` 右边第二个次按钮 |
| 为什么加 | 之前的版本只诊断不结案：用户看完 28 条还是不知道下一步。清单把同一份判决换成一个动作动词（补记录 / 复核 / 解决分歧），**不加判据、不加权重**——它能做的事超不过引擎已经判过的事 | `src/engine/fixlist.js` 顶部注释即契约 |
| 三条硬规则 | ① 判不了的条目（`grade unknown` / `debt === null`）**不进清单**：它欠的是一次可读的读取，不是一条记录；② 点不出人就写 `Who can sign: not named by this run`，不编负责人；③ 顺序 = 动作优先级 → issue key 字典序，两次导出必须逐行一致（否则团队以为是新任务） | `test/fixlist.test.js` 6/6 |
| 只读没有让步 | CSV 由人导入 Jira，程序不写。`write:jira-work` 仍然注释着；这一段是"外部动作留在产品外"的设计，不是权限妥协 | `manifest.yml` 的 scopes 未变 |
| 真实样本 | `runs/real-audit-mobl-30.json` → `preview/fixlist-mobl.csv`：**29 张工单 / 30 条**（missing 28 · stale 1），1 条不可判被排除。`node tools/fixlist.js runs/... --out ...` 现算，可重跑 | `node tools/fixlist.js runs/real-audit-mobl-30.json --out preview/fixlist-mobl.csv` |
| 断言 | 438 → **445**（`fixlist` 套 6 条：三类入清单、判不了不入、不编人、顺序稳定、CSV 转义、链接只在给 base 时出现） | `node verify.js` |

## 12-15 补（第十一轮）— 给杠杆 ② 与 ④ 铺轨道：试点出数、成片终检

这一轮不改产品行为，只把两件"只能由人来做"的事压成一条命令 + 一页纸，让它们从"研究项目"变成"半小时的活"。上限不在代码里，在这两段的真实程度上；代码能做的是把人为门槛拆掉。

| 项 | 事实 | 怎么验 |
|---|---|---|
| 试点出数 | `npm run pilot:report` 把 `pilot/scorecard.csv` 变成 `docs/PILOT-REPORT.md` + `pilot/pilot-delta.svg`：两个条件 × 六个指标的中位数与差值（差值方向固定 `mandate − baseline`，负数 = 更快）。样本不足时**照样生成**，但每处写 `INCOMPLETE` 并列出"还缺几次测时/几个人"，可以当进度清单用 | `npm run pilot:report` 现在打印 `INCOMPLETE · 5 participants · 0 baseline / 0 mandate` |
| 三个不变量写进代码 | ① 不足 3 人 / 每条件 3 次 → 不给任何中位数（`null`，不是 0）；② 空格子不计入、不当 0 秒（否则"没人做"= "一秒做完"）；③ 偶数样本取中位两数的平均 | `test/pilot.test.js` 4/4 |
| 成片终检 | `npm run video:check` 读容器真实参数，四项硬判：有流 / ≤300s / ≥1280px / **必须有音轨**（没声音直接 FAIL，不当警告）。找不到 ffmpeg 时退出码 2 并明说"什么都没验证" | 现行 67s 片：`1920×1080 · 67.0s · audio present · READY` |
| 为什么这两件是上限 | Impact 的 20 分卡在"有没有真实的人用过、用了以后快了多少"；Presentation 卡在"前 30 秒有没有人、有没有声音"。这两段做不出来，Tech Impl 再满也只是"一个做得很好的 demo" | 见 `docs/JUDGE-PACKET.md` 五维逐维对照 |
| 断言 | 445 → **454**（`pilot` 4 条 + `video-check` 5 条，58 套） | `node verify.js` |

## 12-15 再补（第十二轮）— 以评审视角真机点完一遍，把"看起来坏了"的地方逐个修掉

这一轮不改叙事，只改评委手指能碰到的地方。全部问题是真机点出来的，不是想出来的。

| 真机上看到的 | 为什么会看成坏 | 现在怎么做 | 
|---|---|---|
| 项目页首屏 15 秒只有一行"Reading evidence chain…" | 没有理由、没有进度，人只会以为挂了 | 等待态写清"首次扫描通过 REST 逐个读每个项目的前 8 条，约 15 秒"，并带一个真的在走的秒表；秒表停住 = 真卡住，慢和死从此可区分 |
| 只有一个工作项的项目，页脚印 `1 of 25 requested scanned` + `more work items exist than this page shows` | 那是假的：项目就 1 条，没有"更多" | `scan.capped` 改成由真实条数决定（多取一条 id 只为判断有没有第 9 条，读的仍是 8 条）；此时页脚与判决带都不再声称还有没读的条目，放行单也从 7/9 变回 8/9 |
| 按 `Copy pack` 一秒多没反应 | 剪贴板在跨源 iframe 里会挂权限，人看到的是哑按钮 | 立即变 `Copying…`，1.5 秒没结论就按"没复制成"处理；且不再为了写剪贴板去弹权限框（未授权就不调 `writeText`），失败时展开一个全选的只读框，按 Ctrl+C 就能带走 |
| `.md` 与 `.csv` 两个下载按钮点完都变 `Downloaded` | 分不清刚才存的是哪一份 | `.md` 说 `Downloaded`，`.csv` 说 `Saved` |
| 中文界面里 `覆盖 1/3 · 来源 rest` | 半句没翻完 | 界面层把 `rest / twg / fixture` 译成 `REST 接口 / Teamwork Graph / 离线样本`，服务端的字一个不改 |
| 榜上一行 `0 PARTIAL · 8 of 8 scored · NO CALL` 与"8/8 都判过应当 SHIP"看起来冲突 | `NO CALL` 也可能来自"等级只是下界"，但榜上没解释 | 榜脚在出现这种行时补一句：NO CALL 指等级是下界、有判据读不到，不是清白证明 |
| `Recompute` 点完页面不动 | 缓存命中时本来就快，但没有任何反馈 | 点击后按钮立刻禁用并显示 `Recomputing…`，整块重画时复位 |

| 闸门 | 事实 |
|---|---|
| 断言 | 454 → **455**（`ports` 增 1 条："项目只有 3 条时不许自称被截断"），**60 套**；`node verify.js` → 470/470 PASS |
| 提交检查 | `node tools/submission-check.js` → READY 15/15；`node tools/full-check.js` → CLEAN 12/12 |
| 线上 | Pages 已发 455 / 60 套；`receipt.html?break=2` 上线（改条目权重再重封 hash，哈希绿、算术红、点名 MOBL-25）；主 app 与评委副本均已重部署 6.37.0 |
| 提交稿 | `07` 与 `08` 的断言数统一到 455 / 60 套 |

## 12-15 再补（第十三轮）— 上传路径的"张冠李戴"：页面说 MOBL，表里却是别人的收据

这一轮只查一件事：评委不是看我们的收据，而是把**自己的**收据拖进来。真机拖三份文件，前两份立刻就露馅。

| 真机上试的 | 露出的问题 | 现在怎么做 |
|---|---|---|
| 拖一份改过条目的收据进来 | 判定、哈希、条目三处全红，点名 `MOBL-25: debt 5 but the listed criteria add up to 25`，`3 disagreement(s)`；这部分本来就是对的 | 不改 |
| 拖一份不是收据的 json（`{"hello":"world"}`） | 结果是诚实失败（`stops at check 1 of 5 — Schema: expected mandate.receipt/1`），但**首段还在说"下面是 MOBL 那份 30 条的收据"** | 载入文件后首段改成"你载入的是 X，上面的判定针对这个文件，不是本页自带那份"；`Reset to the file` 复原 |
| 拖另一项目（KAFKA）的收据 | 判定已经变成 `KAFKA · 0/30 scored · NO CALL`，但下面的条目表**仍然列着 MOBL-25…MOBL-57**，表头写着"The 30 items, as written" | 条目表跟着文件重画（表头变"The N items in the file you loaded"），复位时换回本页那份 |

| 闸门 | 事实 |
|---|---|
| 断言 | 470/470 PASS · 60 套（`site-receipt-upload` 5/5、`site-receipt` 9/9 均绿） |
| 全检 | `node tools/full-check.js` → **CLEAN 12/12**（test 455 · docs · corpus ×2 · bench 54ms · marketplace 9/9 · probe · submission 15/15 · eval · incremental · proof） |
| 数字对账 | `sync-counts --check` 一致；`devpost-claims` → production 6.37.0 · 470 assertions · all numbers agree |
| 页面 | `tools/receipt-page.js` 重生成两页（88,893 / 83,819 B），`--check` OK；本地 8087 真机复验三份文件 |

## 12-16 再补（第十四轮）— 空项目、中文判决带、页脚孤点：装上就撞到的那一屏

这一轮只修"别人装上之后第一分钟会看到什么"。空项目是最高概率的第一屏（新建项目、试用站点、示例数据没导入都算），
但真站点上只有一个 1 条项目的 KAN 和 30 条的 MOBL，没有空项目——所以先把空态做成**可截图、可断言的样本**，
再回头补中文界面的两处硬伤。

| 真机上会看到的 | 为什么会看成坏 | 现在怎么做 |
|---|---|---|
| 空项目：项目页只有一条空表，或干脆什么都没有 | 分不清"我们读失败"和"这个项目没有东西可判"，前者是 bug、后者不是 | 新增引擎模块 `empty.js`：`emptyStateOf()` 分 `failed / no-items / nothing-scored / graded`（`countedCount` 缺失一律判 `nothing-scored`，绝不读成 graded），`ledgerGapOf()` 分 `none / only-self / all-failed / partial`；项目页空条目改成一屏说明 + 三步下一步（建两三条工作项 → 按 Recompute，或打开一个有工作的项目，或去看真实 30 条那份公开样本），并明写"不给分，也不给 0" |
| 中文界面判决带：`能不能发？ NO CALL 0/0 scored — nothing was scored` | 半句英文，读起来像没做完的本地化 | 中文另拼一句同义话（`NO CALL · 0/0 条可判 — 没有可判的条目`），数字仍来自同一个 `releaseCall()`；英文界面继续用 `releaseLine()`，CLI / 收据页 / Python 三处**逐字一致的那一行不受影响** |
| 中文判决带：`SHIP · 债 24 · 等级 watch · 4/5 条可判` | 等级词没翻 | 走 `gradeLabel()`，`watch → 关注`、`at risk → 高危` |
| 页脚：`· 示例数据`（前面一个孤零零的点） | 项目页没有覆盖率那半句，分隔点却还在 | 两段先拼再连，空的那段不带分隔点 |
| 空态能不能被看见 | `ui-harness` 是打包产物、不可配数据，真站点又没有空项目 | `preview/emit.js` 加 `projectempty` 样本（`aggregate([])` 真跑一遍），`preview/dev/shim.js` 把它的 context 指到项目页；`?sample=projectempty` 现在能截到空态，中英 / 明暗 / 380px 窄屏各一张都已核对 |

| 闸门 | 事实（第 14 轮当时 → **12-16 本轮复原后**） |
|---|---|
| 断言 | 当时 455 → **463**（`empty` 8 条）、**61 套** → **现在 470 / 62 套**（新增 `sync-rules` 5 条 + `video-check` 1 条）；`node verify.js` → `total 470/470  => PASS` |
| 全检 | 当时 **CLEAN 12/12**（test 463）→ **现在 CLEAN 12/12**（test 470 · docs · corpus ×2 · bench 34ms · marketplace 9/9 · probe · submission 15/15 · eval · incremental · proof） |
| 数字对账 | `sync-counts` 回填 README / README.zh / verification / STATUS / JUDGE-PACKET / AI-DISCLOSURE / 00 手册 / 07；`devpost-claims` → 6.37.0 · 470 assertions · all numbers agree；`site/index.html` proofbar 手改 **469 / 62 套**（`docs/VIDEO-CUT.md` 也已从 463 同步到 469——它不在回填名单里，靠 `submission-check` 的 counts 项抓出来） |
| 提交检查 | `node tools/submission-check.js` → READY 15/15（counts 一项曾因 `docs/VIDEO-CUT.md` 仍写旧值而 FAIL 两次：先 455、后 463；都已同步） |

### 14 轮补记（真机第五次复验）— 页脚把同一件事说了两遍

重部署后再读 MOBL 页（8 条里 4 条读不出依据，等级落在 partial），页脚原文是
`0 confirmed Decision debt · 4 scored · 4 unread · 4/8 countable · 4 unknown · 4 with a gap, certainty 32%`：
等级词已经报了"几条有分、几条没读"，覆盖率又用另一种说法重复了一遍，两组数字看着像互相打架。

改法：`projectCoverageText(d, { skipGap })`——等级词走 hedge 分支（partial，或 healthy 但仍有未读）时，
覆盖率只留"几条有命中 / 几条带缺口 / 确定度"，去重后是
`0 confirmed Decision debt · 4 scored · 4 unread · 4 with a gap, certainty 32%`。

连带的第二个真机缺陷：各段模板自带前导 ` · `，丢掉第一段后行首会剩一个孤立的分隔点（线上第一次复验就出现
`· 4 scored · 4 unread · · 4 with a gap`），行首剥离改成 `^[\s·]+`，两处都已在真机复验通过。
