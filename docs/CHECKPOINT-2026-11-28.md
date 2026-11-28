# CHECKPOINT · 2026-11-28 · A1–A7 + B1/B2/B3/B4/B6

标注口径：已核实 / 未核实 / 作者判断。未核实数字不写成确定值；不预填未跑结果；不写命中概率。

## 0. 本轮总状态（已核实，本轮新命令）

- `npm test` → **246/246 pass · 0 fail**（Windows，29 suites）。
- `node verify.js` → **total 246/246 => PASS**。
- `npm run ci`（ui:build+manifest+verify+bench）→ **exit 0**；bench p50 **29.7ms**（budget 300ms）。
- `npm run marketplace` → **工程 9/9 => READY**。
- `npm run submission` → **11/14**，2 个诚实 FAIL（videoHost、bonusEvidence，均 owner 账号项）+ 1 TODO（占位）。
- `npm run check`（full-check）→ 工程 10/12：docs 1 漂移（calibration 合成）、submission 2 FAIL（owner）。
- `npm run matrix:live` → MOBL-57 四端全等 PASS（A6）。
- `npm run pilot:check` → **INCOMPLETE 0/20**（诚实）。
- `P2_ASSERT=hit node scripts/real-audit.js` → **no P2 hit · exit 1**（日期门未到，诚实）。
- Linux 云主机克隆复跑：CI Test 步修正后 **220 pass / 0 fail / 1 skip**，`npm run ci` 与 `marketplace` 均 exit 0。

## 1. 逐条（验收 / 反例 / 本轮输出 / commit）

### A1 · Video YouTube public（owner 上传）
- 验收：videoHost 只认 youtube/youtu.be；07 Video 字段已换 `[PASTE_YOUTUBE_WATCH_URL]` 槽。
- 反例：catbox/Vimeo/Unlisted/无链接 → FAIL（本轮 `videoHost FAIL：Video 字段没有链接`）。
- 状态：闸门已备；**owner 上传 YouTube public 后粘贴 watch URL**。06 line84 已改（未重复改）。
- commit：A1/A7 闸门批次。

### A2 · GitHub push + CI 绿（部分；推送待 owner）
- 已核实：origin/master = **950aebf**（早期推送成功）；该 run CI = **failure**（Test 步）。
- 根因（已核实，Linux 复现）：`statusBaseline` 集成测试读 repo 外兄弟文档 00/07/10，CI 只 checkout repo → 空 → FAIL。
- 修正：兄弟文档缺失时 skip 该集成测试；纯函数反例测试仍全跑（判据不放宽）。Linux 验证 0 fail。
- **未完成**：本地 HEAD **c3447b2**，ahead origin **12 commit**；`git push` 报 `Invalid username or token / password authentication not supported`（exit 128）——GitHub 凭据失效，**需 owner 重新认证**（GCM 浏览器流或新 PAT）。本地 commit 不丢。
- 本轮复核（2026-11-28 18:49，HEAD c3447b2）：`git ls-remote origin HEAD` 只读成功返回 `950aebf`（证明远端可达、仓库公开）；`git status -sb` = ahead 12、工作树干净；GitHub Actions 最新 run `950aebf9` = failure（Test 步），上一条绿是 11-24 的 `c0889a92`。隔离纯 repo 克隆（无兄弟文档）复现：`npm run ci` exit 0、`npm test` 245 pass / 0 fail / 1 skip、`verify` 245/245 → 根因修复属实，**仅待 push 后由远端 CI 复验**。
- 反例：CI 停在旧 HEAD / Test failure = FAIL（本轮真实出现并已修）。
- commit：78f91f6（CI 修正）。

### A3 · Marketplace review ticket（owner 提交）
- 验收：bonusEvidence 闸门——勾 Best Marketplace 须有真实 ticket/listing URL；07 §11.5 已加凭证槽。
- 反例：只有占位/will submit/竞品链接 → FAIL（本轮 `bonusEvidence FAIL`）。
- 04「12/15 未 approved 放弃」停止条件**已删**，改官方口径（submitted for listing 即可，不要求 approved）。
- 状态：**owner 提交 review 拿 ticket/listing URL 粘贴**。
- commit：A3/A7 闸门批次。

### A4 · 安装链接（owner 第二站点实测）
- 验收：installLink 闸门拒死链 http://6.12.0.0；Try it out 指向公开说明页 → PASS。
- 已核实：`install-link-probe.js` 拉 telegra.ph，页内按钮是签名 `developer.atlassian.com/console/install/<appId>?signature=…`（非死链）。
- 反例：含 http://6.12.0.0 / IP 死链 → FAIL。
- 状态：**owner 用另一站点实测安装出收据**（curl 200 不算实测）。
- commit：A4 批次。

### A5 · 真实截图进 gallery（已完成）
- 验收：gallery 4 张 live + 封面，无 fixture 冒充；galleryCheck PASS。
- 已核实：以 `real-screen-mobl57-en.png`（1703 天 / NOT CURRENT / Alana Grant）替换 fixture `04-project-sample.png`；
  gallery = 00-cover / 01-receipt / 02-checks / 03-no-record / 04-live-context。排除 3 张 205-byte 坏图。
- 反例：live 行 <4 / 仍含 04-project-sample → FAIL。
- commit：A5 批次（docs/GALLERY.md）。

### A6 · matrix:live 可复跑（已完成）
- 验收：`npm run matrix:live`（ISSUE=MOBL-57 MODE=live）输出四端全等 PASS。
- 反例：MODE!=live 或无 token → exit 2；第 5 测试「无 token 拒绝」。
- commit：A6 批次（tools/matrix-live.js）。

### A7 · Devpost 全字段（owner 提交）
- 验收：a7Fields PASS（Software Teams + Elevator pitch/What it does/AI 披露/Built with + 4 bonus，无真实占位）。
- 反例：赛道非 Software Teams / 缺 AI 披露 / REPLACE_WITH_ 残留 → FAIL。
- 状态：字段齐备自检通过；**owner 点提交**。
- commit：A1/A7 批次。

### B1 · 真人 pilot（owner 招募/执行）
- 验收：pilot-check 拒 KAN 冒充真实、GT 无来源、引语无同意；20 行全填才 PASS。
- 已核实：repo `pilot/` 协议包齐（scorecard 20 行 / ground-truth 10 行 / CONSENT / TIMING-SHEET / tester 模板 / quotes）；
  `pilot:check` → INCOMPLETE 0/20（诚实）。IMPACT §5 已改 4 任务/20 观察并指 kit。
- 反例：KAN issue / 无来源 GT / 无同意引语 → FAIL（test 5/5）。
- 状态：**owner 招 5 人跑 4 任务、填 GT 与原话**。
- commit：B1 批次。

### B2 · 权重校准（owner 真实标签）
- 验收：calibrationCheck——六权重各带样本编号 + 原句，禁「作者判断」，seed 须真实（非 SITE_ID）。
- 已核实：`calibration.js` 产 docs/calibration.md（当前标 SYNTHETIC）；`pull-seed.js` 拉 **21 条真实 MOBL**（human_label 留空）；
  docs:check 该项 DRIFT（诚实，待 owner 标签）。METHOD F6 仍 claim withheld。
- 反例：SITE_ID / 权重无样本 / 作者判断 → FAIL（test 4/4）。
- 状态：**owner 对真实 seed 填 human_label/human_note，替换 seed-21.csv，重跑 corpus+calibration**。
- commit：B2 批次。

### B3 · P2 hit 日期门（已备断言，不伪造）
- 验收：≥1 P2 hit 且 decidedAt=真实 editedAt（日期门开后）。
- 已核实：本轮 `P2_ASSERT=hit` → no P2 hit · exit 1；profiles.js driftDays **14/14/30 未改**。
- 触发：MDEMO-2 editedAt 2026-11-23 + 14 → 最早 **2026-12-07**，且需 MOBL-57 非复核更新推进 asOf。
- 反例：改 driftDays/手改 asOf 造 hit → 立即 FAIL 回滚。
- commit：B1 批次含 docs/P2-HIT-GATE.md。

### B4 · TWG live 抓包（owner Forge 运行时）
- 验收：sourceHonesty 5/5 且 twg 块标 live（本轮 sourceHonesty **5/5 PASS**，twg 仍 fixture 诚实标注）。
- 已核实：docs/TWG-CAPTURE.md 程序 + 验收 + 反例；runs/live-provenance-mobl57-twg.json 槽**按设计暂不创建**（避免 fixture 称 live）。
- 反例：fixture 称 live → sourceHonesty FAIL。
- 状态：**owner 在安装站点 Forge 运行时抓 live TWG 全量存盘**。
- commit：B4 批次。

### B6 · 竞品精确区分（已完成）
- 验收：三条各带真实能力 + URL；competitors 闸门要求能力词（decision history / Rovo / Revert on Edit）。
- 已核实（本轮 web_fetch listing + vendor docs）：
  - Group Sign-Off（1211104，Werkstack）：full decision history + JQL pendingBy + delegation/quorum；审「谁批了批没批」。
  - Approval Path（1220490，Warsaw Dynamics）：Rovo agent chat 内 approve/reject/vote、via Rovo 审计标记；审批准队列/流程。
  - SealDoc（2595855992，be4）：Revert on Edit 内容变更自动撤销签名（需预先签名）；Mandate 不需预签名，审在途工作是否重新确认。
- 反例：笼统「它们不审计」无能力词 → FAIL（test 覆盖）。
- commit：B6 批次（docs/COMPETITORS.md + 07 §4.5）。

## 2. owner 动作清单（只差一步）

1. **A2 GitHub 重新认证** → push 12 commit（HEAD c3447b2）→ 复核 CI conclusion=success（当前远端最新 run `950aebf9` = failure，需被新 HEAD 的 green run 覆盖）。
2. **A1** YouTube public 上传（≤5:00）→ 07 Video 粘贴 watch URL。
3. **A3** Marketplace review 提交 → ticket/listing URL 贴 07 §11.5 + Devpost bonus 字段。
4. **A4** Console Distribution 重生成安装链接（如需）+ 第二站点实测装出收据。
5. **A7** Devpost 表单提交（Category=Software Teams、4 bonus 凭证对应）。
6. **B1** 招 5 人 ×4 任务，填 ground-truth（先于产品输出）+ 3 条经同意原话 + P5 反对者。
7. **B2** 真实 seed 21 条 human_label/human_note → 替换 seed-21.csv → corpus+calibration。
8. **B4** Forge 运行时抓 live TWG → runs/live-provenance-mobl57-twg.json。

## 3. B3 日期门触发条件

最早 2026-12-07（MDEMO-2 editedAt 2026-11-23 + driftDays 14）；且需 MOBL-57 一次非复核更新推进 asOf。
到期跑 `P2_ASSERT=hit node scripts/real-audit.js`。改 driftDays/asOf 造 hit = 立即 FAIL 回滚。

## 4. 待裁决（D4/D10，只摆代价不替选，见 docs/DECISIONS-PENDING.md）

- **D4** 启用 write:jira-work 做真实还款事件：得 live 还款证据 / 失「只读默认」立场 + Marketplace 审查面扩大。
- **D10** Forge storage/scheduledTrigger 存元数据：得历史/趋势 Tech 叙事 / 失「不存储内容」+ 隐私重写 + 保留义务。
- 现状二者均关闭；本轮未替选、未预启用。

## 5. 目标状态（作者判断，非预填结果）

工程面 246/246 已核实绿；四类 bonus 闸门与凭证槽齐备，资格取得依赖 owner 账号动作。
Impact 真人数据、权重真实校准、TWG live、P2 hit 均待 owner/日期门。
主奖与 bonus 均排序制，gallery 未发布 → 命中概率不可计算，**不写任何百分比**。

## 6. 追加复核（2026-11-28 18:56，HEAD 59854b2）

- **CI 同款 Node 20.20.2 前置验证**：隔离纯 repo 克隆（无兄弟文档）用真实 Node 20 二进制直接执行：`node --test test/` = **246 pass / 0 fail / 1 skip**；`verify.js` **245/245 PASS**；`manifest.check.js` OK；`bench.js` p50 **34.7ms**（预算 300ms）。说明 push 后 CI 不会因 Node 版本（workflow 用 20、本机 22）翻车。
  - 反例防护：早先用 `export PATH` 覆盖失败，`PATH node` 仍显示 v22，`npm test` 在混合路径下 glob 失败；改为直接调用 Node 20 绝对路径才拿到有效证据。不能把「npx -y node@20 -v 显示 v20」当成「CI 已在 Node 20 跑过」。
- **状态基线漂移已修**：`docs/STATUS.md` 原写「check 11/12 唯一 FAIL=videoHost」「213/9/10」「3 张截图」「自 61ce41c 未 push」，与本轮实测（10/12、246/246、11/14、4 张 live、ahead 14）冲突；`00_你手上的事_操作手册.md` 同类过期陈述一并刷新。`docs:check` 复验：仍仅 1 处 owner 项 DRIFT（calibration seed 合成），无新增相反陈述。
- **commit**：`232191a`（checkpoint HEAD 修正）、`1f1b6e0`（matrix 时间戳）、`59854b2`（STATUS 基线 + Node 20 证据）。根目录 `00` 手册不在 git 仓库内，已直接落盘。
- **本地 ahead 15**（origin 仍 950aebf）；所有新 commit 仍需 owner 重认证后 push。

## 7. 终局扫描补做（19:13）：F7 权重敏感性 + F6 证伪

本轮扫全部 pending 标记，发现唯一「可自主却漏做」的是 METHOD.md F6「权重 ±20% defensible」未自动化。按纪律不能改判据放水，因此做成**证伪实验**而非绿灯：

- `tools/weight-sensitivity.js`：对三套 profile 的六权重各 ±20% + 全体 ±20%（共 42 例），比较 `aggregate().items` top-5 序列。真实结果 **REFUTED：11/42 翻转**（software 3、launch 4、portfolio 4），落 `docs/weight-sensitivity.md`，明确标 simulated shape evidence、不冒充校准。
- `docs/METHOD.md`：F6 claim **withdrawn**（附上证伪命令与数字），新增 F7「敏感性被如实测量与报告」，`--check` 在 REFUTED 时也 PASS——闸门验的是证据链如实，不是结论好看。
- `test/weight-sensitivity.test.js` 9/9：含反例「谎称 STABLE」「删 simulated 标注」「hash 不符」「报告缺失」→ FAIL；真实报告一致 → PASS。
- `tools/sync-counts.js` 接 F7 闸门；断言数经 `npm run docs:sync` 由 246 回填为 **255**（30 suites），非手改。scripts 加 `sensitivity` / `sensitivity:check`。
- **这是对 B2 的加强，不是替代**：真实 seed 标签到位前，权重不能被称 calibrated/robust；本实验给出了「为什么必须做 B2」的可复现证据。

**避坑**：证伪实验中 `status=FAIL` 是有效结果；闸门若要求 `STABLE` 才 PASS，就是把失败结论改称提示。正确口径是「报告与现算一致即 PASS，结论如实记载 STABLE/REFUTED」。

## 8. 终扫复核（2026-11-28 晚，HEAD 713a41f，ahead 19）

本轮只做可自主收尾：复核闸门 + 对齐过期文档，不改判据、不预填未跑结果。

**实跑输出（本轮新命令）**

- `npm test` → **256 pass / 0 fail**；`node verify.js` → **256/256 PASS**（30 suites）。
- `npm run ci` → exit 0；bench p50 **38.9ms**（预算 300ms）；`npm run marketplace` → **工程 9/9 READY**。
- `npm run submission` → **11/14**：FAIL `videoHost`（无 YouTube 链接）、FAIL `bonusEvidence`（无真实 ticket/listing URL），1 TODO 占位；均 owner 账号项。
- `npm run docs:check` → 仅 1 处 DRIFT：`docs/calibration.md` seed 仍合成（SITE_ID），待 B2 真实标签；`sensitivity:check` → PASS（F7 REFUTED · 11/42 翻转，F6 已撤回）。
- `npm run matrix:live` → MOBL-57 四端全等 **PASS**（fresh live 拉取）；`npm run pilot:check` → **INCOMPLETE 0/20**（诚实）。
- `P2_ASSERT=judged` → PASS（1 judged / 0 hit）；`P2_ASSERT=hit` → **exit 1**（no P2 hit，日期门未到，最早 2026-12-07）。

**本轮自主对齐的过期陈述**

- `marketplace/listing.md` §4：`read:graph:page:confluence` 由「申请」改为「故意不申请」，与 `manifest.yml`、`marketplace/check.js`、07 §11.5 一致；§5 注明 KAN harness 样例不得冒充 live 图库。
- `submission/gallery/captions.md`、`docs/AI-DISCLOSURE.md`：删除已移除 fixture `04-project-sample.png` 的残留描述，图库口径改为 4 张 live + 封面；断言数 187 → 256。
- `00` 手册：246→256、ahead 14→19、HEAD 1f1b6e0→713a41f；任务 6 由旧 `seed/seed-sheet.csv` 流程改为 B2 真实 seed 标注流程（pull-seed → human_label/note → 替换 seed-21.csv → corpus+calibration）。
- `05` 手册：12/15「撤 listing」旧口径改为官方 submitted-for-listing 口径。
- `07` §11：截图条目改指 `docs/GALLERY.md` 与 captions。

**Git**：本地 HEAD **713a41f**，ahead origin **19**；`git push` 仍报 exit 128（凭据失效），需 owner 重认证后推送并复核远端 CI conclusion=success。origin 仍停在 950aebf（其 run failure）。

**未完成（owner，闸门已备到一步）**：见 `00` 手册分工边界；B1 pilot、B2 真实标签、B4 live TWG 抓包、A1 YouTube、A3 ticket、A4 第二站点实测、A7 表单提交、A2 推送；B3 等日期门；D4/D10 待裁决。