# Judge Packet · Mandate · Handover Pack

> 状态基线见 `docs/STATUS.md`（2026-12-13）。每条主张都挂到已存在文件或可跑命令；未在本轮跑过的结论标「未验证」。数字以 `node verify.js` / `npm run ci` 实测为准，不手抄。

## 摘要（≤300 字）

Mandate 是 Jira 项目页上的接手工具：新接手一个项目的人，一眼看清 30 条工作项里哪些明天能接着干、哪些得先补一张纸才发得出去、其余动之前该问谁，并把三张纸（接手清单 / 九项放行单 / 问询名单）一键导出成一份 Markdown。判定来自每条工作项记录的一次确定性读取（三值证据，仅 absent 触发），判定路径无外部模型，面板、agent、MCP、独立 audit CLI 四端同判决。工程线：470 条断言全过、ci exit 0、marketplace 9/9、full-check CLEAN 12/12。live 租户 30 条：0 接着干 / 1 先问人 / 28 先补纸 / 1 未分类。真人试点：**N/A（未开展，不作任何效果声明）**；真实标签校准未做（如实标注）；YouTube 公网视频已上传（1:07 public）；Marketplace 已提交审核待 approval。

## 第一页四行（三十秒可核）

| 项 | 事实 | 可核对位置 |
|---|---|---|
| **两个站点** | `one-atlas-ngpq` MOBL（30 条 live 跑批）· 第二站点 `guyuezheng33` KAN-1（全新安装后渲染） | `runs/real-audit-mobl-30.json`；`docs/INSTALL-SECOND-SITE.md` |
| **三种判定** | 有记录且现行 / 无记录（`NO RECORD`）/ 不可判（`UNVERIFIABLE · NO SCORE`，拒绝打分并点名缺哪一段） | `src/engine/tri.js`；`preview/real-panel-mobl56-en.png` |
| **一条命令** | `npm test && node verify.js` 复跑全部结论：470 条断言 · 62 suites | `verify.js`；`docs/verification.md` |
| **判定路径无模型** | 六条判据、整数权重、三值证据，无外呼；Rovo agent 只复述不计算 | `docs/ADR.md#adr-0005`；`docs/ADR.md#adr-0003` |
| **一个站点一张榜，不只一个项目一页** | 项目页加载时顺带排同站点其他项目（最多 6 个、每个 8 条、同一引擎同一判据），按"还要补几条记录"降序排，第三键是项目 key 字典序（刷新不抖）。真机实测 12-15：`ENGS 8 待补 · EO 8 · FAC 8 · DESIGN 7 · CLSD 5 · CX 5 · MOBL（本页）3`，页脚自报 `7 projects scanned · 8 items each · lower bound`，约 30 秒填满，期间逐行出现而不是空表转圈。列不出 / 读不到的项 `debt` 保持 `null` 一路到行，不写 0 | 项目页底部（主站点 MOBL）；`src/engine/ledger.js`；`src/resolvers/action.js`（`siteProjects`，只注册给界面，`ACTIONS` 仍四项）；`test/ledger.test.js`（12 条） |
| **诊断落到可执行的下一步**：一张能导入 Jira 的待办表 | 项目页的 `Fix list (.csv)` 把 `missing` / `stale` / `contested` 三类条目导成 Jira 导入器默认列（Summary / Issue Type / Description / Labels）。真实运行 `runs/real-audit-mobl-30.json` → **29 张工单 / 30 条**（missing 28 · stale 1），1 条不可判被排除在清单外。每行写清：给谁签（点不出人就写 `not named by this run`）、缺哪几条判据、打开哪条 issue。顺序 = 动作 → key，两次导出逐行一致。**程序不写 Jira**：CSV 由人导入，`write:jira-work` 仍未申请 | `preview/fixlist-mobl.csv`；`node tools/fixlist.js runs/real-audit-mobl-30.json --out <file>`；`src/engine/fixlist.js`；`test/fixlist.test.js`（6 条） |
| **陌生站点，我们不拥有** | 4 个项目 · 3 个 Jira 部署（Cloud + Data Center）· 120 条匿名只读：`issues.apache.org`（KAFKA、SPARK）、`jira.atlassian.com`（CONF）、`issues.jenkins.io`（JENKINS）—— **120/120 拒绝判定，0 条编造 finding**。这些项目的记录形态与本产品要读的不同，引擎不编造 missing/stale：这是边界在起作用，不是客户证据 | `docs/THIRD-PARTY.md`（表由 run 现算，`node tools/third-party-table.js --check`）；四份 run（均 `anonymous: true`）；`test/third-party-table.test.js` |
| **结论可被第三方离线重算** | 一次扫描 = 一张收据（`mandate.receipt/1`）：尺子 + 每条判据 + 哈希。`verify` 不联网重算全部数字；11 种伪造 11 种被抓（含"改完自己重算哈希"的 6 种）；`gate --since` 默认新增带债上限 0，跨项目拒比 | `node tools/mandate-receipt.js verify receipts/mobl-2026-11-28.json`；`node tools/receipt-tamper-demo.js`；`docs/RECEIPT.md` |
| **收据在浏览器里当场自证** | `site/receipt.html` 内嵌那份收据原文，用 Web Crypto 在标签页里重算 schema / 内容哈希 / 30 条逐条 / 项目合计，不联网、无 token、无模型；改一位数字即点名崩在哪一行。校验器与引擎对跑同一批真实收据，同 id 同判决 | 打开 `site/receipt.html`；`node tools/receipt-page.js --check`；`test/site-receipt.test.js` |
| **换一门语言，同一条答案** | `verify_receipt.py` 是按 `docs/METHOD.md` 重写的第二个实现（只用标准库，不 import 我们的代码），对两份真实收据算出的 `receiptId` 与 JS 引擎逐字节相同；`test/python-parity.test.js` 把两边钉在 11 种伪造上，要求判决相同**且问题条数相同** | `python verify_receipt.py receipts/*.json`；`docs/RECEIPT.md` |
| **收据折成一句话：能不能发** | `SHIP` / `BLOCK` / `NO CALL`，四条规则、纯函数：没判 → `NO CALL`；判过不足一半 → `NO CALL`；`partial`（下界）→ `NO CALL`；`at_risk`/`critical` → `BLOCK`；其余 `SHIP` 且债务照印。不写进收据、不进哈希，所以旧收据也能重判。CLI 退出码 0/1/3 可当发布闸门；两张收据页在标签页里重算它；手交包首行就是它；Rovo agent 被问"能不能发"时给同一句 | `node tools/mandate-receipt.js verdict receipts/mobl-2026-11-28.json`；`test/release-call.test.js`；`docs/RECEIPT.md#the-release-call-one-line-four-rules` |

## 官方五维自检（2026 规则原文 → 本作证据 → 可核对位置）

来源：Codegeist 2026 官方规则 §6（`codegeist2026.devpost.com/rules`，2026-12-05 核实）。Stage Two 五维各 20%；Stage One 为 pass/fail。此表让评委按官方口径逐条核对，不代替评委打分。

| 官方维度（原文要点） | 本作可核对证据 | 位置 / 命令 |
|---|---|---|
| **Technological Implementation** — "genuine, working, non-trivial… not a shallow wrapper or a single hardcoded demo path" | 纯函数引擎 + 六判据 + 三值证据；TWG 与 REST 双 port 共享契约测试；Clock/Single-flight/缓存 epoch 等 hardening；批量 scan 25 项一次往返；**收据 + 离线校验 + CI 门禁**（同输入同收据 id，改一字节即失配，重封哈希仍被算术抓到） | `src/engine/`、`src/engine/receipt.js`；`test/ports.test.js`、`test/hardening.test.js`、`test/receipt.test.js`；`npm run verify` 470/470 PASS |
| **Design** — "complete, coherent product experience — not just a technical proof of concept" | 项目页首屏是一条计数带 + 单列表（行首标 接着干 / 先补纸 / 先问人），不展开详情也能动作；issue 面板保留四事实收据与可展开 checks（权重之和等于显示分）；缺证据时降级为 `UNVERIFIABLE · NO SCORE`；项目页底部一张 `THIS SITE, RANKED` 复用同一行式（债 → 待补条数 → key 字典序，刷新顺序不抖），清单失败只影响榜、不影响本页分数 | `src/ui/src/app.js`、`src/ui/src/copy.json`；`preview/real-panel-mobl57-en.png`；`site/assets/site-ranked.png`（12-15 真机）；`docs/GALLERY.md` 5 张 live 图 |
| **Potential Impact** — "credible, specific case for solving a real problem for a real audience — and does the solution actually address that problem based on what's demonstrated" | 明确用户（delivery lead / PMO / auditor）；live 租户 30 条实测 28 missing / 1 stale(1703d) / 1 unscorable；**状态对照：28 条有正常 workflow 状态却无任何授权记录、1 条状态正常但授权 1703 天未复核**（`node tools/status-contrast.js` 从 live JSON 现算）；四端口径统一；**跨站对照：同一引擎在陌生公开站点匿名跑 30 条 → 30 unknown、0 finding，不编造 missing/stale**（`npm run impact:crosssite`，两站点均非客户、不是 impact 证据）。**真人试点 N/A（未开展），不声称效果、满意度、节省时间、准确率或采纳率**。**范围已从一页扩到一站**：同一页面加载时排同站点其余项目（最多 6 个、每项 8 条），"哪个项目压着最多还没上纸的工作"从六个标签页变成一眼（12-15 真机实测 `ENGS 8 / EO 8 / FAC 8 / DESIGN 7 / CLSD 5 / CX 5`） | `docs/IMPACT.md`；`runs/real-audit-mobl-30.json`；`npm run impact:contrast`；`npm run impact:crosssite`；`pilot/scorecard.csv` 为空模板（无观测；pilot N/A） |
| **Innovation/Idea** — "creative and novel… differ from existing concepts" | 三值证据（仅 absent 触发、unknown 抑制）；分数永不违反映据；agent 不算分只复述；点名 5 家竞品逐条区分（Group Sign-Off / Approval Path / SealDoc 需要新审批事件，DecisionChain 需要登记决策与声明依赖，Handoff Receipt 只记保管留痕；本作三者都不需要）；**AI 摘要类工具给出只能被信任的结论，收据给出可以被反对的结论** | `docs/METHOD.md` §1–2；`docs/COMPETITORS.md`（URL + 能力词已核）；`docs/ADR.md#adr-0003`；`docs/RECEIPT.md` |
| **Presentation** — "video clearly demonstrates the project working end-to-end… what problem, who, and why" | 67s 英文旁白 + 字幕片：0:00 Jira 内的 MOBL 项目页（真实租户实拍，带顶部导航/标签行与 `CAN WE SHIP? NO CALL 4/8 scored` 判决带）、0:10 八行明细与 `unknown`、0:20 页脚 `8 of 25 requested scanned`、0:30 面板里可直接发出的一句话、0:37 同一真页的 `Copy pack` 按钮、0:44 **真站点下载的那份导出件**（`This page shows 8 of 8 items` + 放行单实数 + `## Who to ask`）、0:50 匿名 Jira 上 30 条全拒答 | `preview/video/handover-pack-80s.mp4`（67.00s / 1080p / 3.0 MB / 英文合成旁白，前三镜是同一张 Jira 内实拍的裁切，导出件逐字节等于 `preview/pack-en.md`，收尾卡带安装步骤页与仓库链接）；分镜见 `docs/VIDEO-CUT.md` §0；封面同为 v2（四数由 `preview/pack-en.md` 现算成 0/1/3/4、哈希锁定、标注非 live 截图，`preview/cover-spec.json`）；**YouTube public 已上传：`https://youtu.be/l3EcAeDM6vk`（1:07）** |

## 证据表：主张 → 可核对位置 → 实测输出

| 主张 | 文件 / 命令 | 实测输出（本地复跑 2026-12-05，Node 22.22.0；30 条 live 跑批为 2026-11-28） |
|---|---|---|
| 断言全过，无回归 | `node verify.js`；`docs/verification.md` | `total 470/470  => PASS`（62 suites） |
| 工程一键闸门通过 | `npm run ci` | exit 0；manifest OK（3 actions · 4 functions · 3 scopes）；bench 500×3 口径 1500 分，预算 300ms；2026-12-05 同机 5 次实测 p50 = 66.2 / 62 / 131.7 / 73.1 / 117.9 ms（全部在预算内，随机器负载波动） |
| 上架工程自检就绪 | `npm run marketplace` | 工程 9/9 · 账号待填 0 → READY |
| 三值证据：unknown 抑制断言、不报假 clear | `src/engine/tri.js`、`rules.js`；`test/tri.test.js`、`rules.test.js` | 6/6、27/27 pass；全不可知时六条规则全抑制 |
| 六条判据 + 三套口径互不换皮 | `src/engine/profiles.js`；`test/profiles.test.js`、`golden.test.js` | 4/4、2/2 pass；英雄判据 P2 / P3 / P4 互不相同 |
| 分数有结构天花板，永不超 100 | `src/engine/score.js` `ceiling()`；`test/property.test.js` | software 天花板 71；4/4 属性 pass |
| 四端判决一致（fixture） | `docs/surface-matrix.md`；`test/surface-matrix.test.js` | KAN-3 四端 debt/grade/criteria/coverage 全等；4/4 pass |
| 四端判决一致（live MOBL-57） | `npm run matrix:live`；`docs/surface-matrix-live.md` | MOBL-57 四端全等 PASS |
| live 租户 30 条审计结果 | `runs/real-audit-mobl-30.json` | missing 28 · stale 1（MOBL-57）· unknown 1；项目债务 24 · watch |
| 公开契约可独立核对 | `docs/SPEC-decision-debt.md`、`schemas/decision-debt.schema.json`、`tools/dd-audit/audit.js`；`test/dd-audit.test.js` | 10/10 pass；同输入两次输出字节相同；CLI 与引擎逐字段一致 |
| 浏览器校验器与 CLI 同判决 | `test/site-receipt.test.js`；`node tools/receipt-page.js --check` | 8/8 pass：两份真实收据 id 相同、summary 相同；重封后的伪造两边都由算术抓住；页面内嵌收据与 `receipts/` 不同步即 CI 红 |
| 图库 5 张 live 均有仓库内源文件 | `docs/GALLERY.md`；`npm run submission`（gallery 行） | `图库 5 张 live + 封面，无 fixture 冒充`（第 5 张源文件 `preview/real-panel-kan1-second-site.png` 于 2026-12-05 入库） |
| 五名真实竞品点名 + 能力词 | `docs/COMPETITORS.md`；`test/submission-rules.test.js` | 竞品行 PASS（Group Sign-Off / Approval Path / SealDoc / DecisionChain / Handoff Receipt + URL + 核实能力词；2026-12-07 加严到五家） |
| 提交稿逐维回应官方五维（F8） | `07_Devpost提交稿.md` §1.5；`tools/submission-rules.js` `fiveCriteriaCheck`；`test/submission-rules.test.js` | 五维行 PASS：Technological Implementation / Design / Potential Impact / Innovation-Idea / Presentation 全在 §1.5 节内且各挂证据数字；5 条反例（缺节／缺一维／退化成空标题／错节位置）全被拒 |
| 权重稳健性如实报告 | `docs/METHOD.md` F6 行 | F6 实测后撤回：11/42 扰动翻转 top-5。工具与报告 2026-12-05 作为死重裁撤，结论与语料保留；不声称 robust / calibrated |
| 同源样本评估 ≠ 校准 | `docs/evaluation.md`；`docs/METHOD.md` 边界节 | F1 1、95% 区间 [0.024, 0.235]，n=21，标签同源；没有校准样本，权重是工程初始值 |

## 五张 live 收据（`docs/GALLERY.md`，无 fixture 冒充）

| 画廊文件 | 来源截图 | 画面内容 |
|---|---|---|
| `01-receipt-mobl57.png` | `preview/real-panel-mobl57-en.png` | MOBL-57 授权收据：NOT CURRENT · 1703 days · Alana Grant · 26 Mar 2022 |
| `02-checks-mobl57.png` | `preview/real-panel-mobl57-en-checks.png` | MOBL-57 六条 checks 展开，命中权重之和 = 显示分数 |
| `03-no-record-mobl56.png` | `preview/real-panel-mobl56-en.png` | MOBL-56：NO RECORD（预期发现，不是报错） |
| `04-live-context-mobl57.png` | `preview/real-screen-mobl57-en.png` | MOBL-57 在真实 Jira 上下文里的全屏收据面板 |
| `05-second-site-kan1.png` | 第二租户 `guyuezheng33.atlassian.net` 的 KAN-1 live 收据 | 全新站点安装后渲染：NO RECORD，0 条授权记录，覆盖率 1/3，来源 rest |

## 边界声明：哪些没做，为什么

**未完成（owner 项，工程不替造绿）**

- **YouTube 公网视频已完成**：`https://youtu.be/l3EcAeDM6vk`，visibility = Public，1:07（67.02s，YouTube 侧多约 1 帧），可选最高 1080p，有音轨；`videoHost` 闸门 PASS。**2026-12-21 已上传 v7 成片（2,953,058 B）并回填，旧 12-09 剪不再引用。**早前的 catbox 直链已清除。
- **Marketplace 已提交审核**：listing `1796581168` + P&S 工单 `ECOHELP-192128` 已回填；当前 pending approval（Best Marketplace 资格只要求 submitted for listing，不要求 approved）。
- **真人试点 N/A（2026-12-20 定稿）**：未开展，不做效果声明。没有参与者、没有计时、没有经同意引语、没有满意度或认同率统计，提交材料中也不出现任何试点数字、百分比或"即将开跑"的说法。`pilot/` 下的协议与`pilot/scorecard.csv` 空模板只作为未来研究的规格保留，不构成结果。现有 eval 是生成器同源样本，不能外推为真实准确率。官方规则未把真人试点列为提交要求，故空缺不构成失格，只影响 Impact 维度得分；定位改为"可跑仪器 + 两次真实运行 + 明确 N/A 边界"。
- **真实标签校准未做**：21 条真实 seed 的 human_label/human_note 待 owner 填；在此之前权重是工程初始值，**不声称 calibrated、robust 或具备外部准确率**。
- **安装路径已闭环（2026-12-09）**：主 app 已送审 Marketplace，按 Atlassian 规则不能再走安装链接；对外分发的是**同代码未授权副本** `af8ffd49-a3a0-4a5f-90ef-6b42f95038d0`（Distribution = Sharing with anyone），签名链接写在 README 首屏；副本已在 `guyuezheng33.atlassian.net` 实测装上（三 scope 无报错）；`node tools/install-link-probe.js` PASS。
- **副本构建与主 app 一致（2026-12-20 实测复核）**：副本的 deployment 不跟随主 app，必须单独部署。本机用 Forge CLI 16.1.0 直读两个 app：主 app production 最后部署 `2026-12-16T07:26:40.999Z`（环境 `696b5366…`，主版本 6），副本 production `2026-12-16T07:27:57.636Z`（环境 `b8ead4e2…`，主版本 2），相差 **77 秒**；归一化部署详情（剔除图标 CDN 路径、部署时间、版本标签）两边各 **420 行、逐行相同**，唯一差异是 Forge 的主版本编号。functions 4 个（`nodejs22.x`）、modules（issuePanel 1 · projectPage 1 · action 3 · rovo:agent 1 · rovo:mcp 1）、三个只读 scope 全部一致。源码指纹 `git rev-parse HEAD:src` = `96b1a6e8…`，部署后 `src/` 与 `manifest.yml` 零改动（唯一事后改动是 `package.json` 加本地脚本 `site:live`，不参与运行时）。真机复验（12-14 与 12-16）：副本 KAN 页 `NO CALL 1/1 scored`、`Copy pack`、`Release sheet 7 of 9 checked` 均渲染。全文见 `docs/evidence/forge-parity-2026-12-20.md`。**此后每次改代码，除主 app 外必须再跑一次 `tools/deploy-judge-copy.ps1`**，否则评委看到旧 UI。
- **版本号只有一个口径**：`6.37.0` 是本仓库构建标签，指 2026-12-16T07:26Z 那次部署；Forge 控制台只显示主版本 6，不存在 `6.48.0`（全仓 0 命中）。对外不要写别的数字。
- **政策链接匿名可用（2026-12-20 复核并落地迁移）**：隐私与安全两页在浏览器路径各 3 次匿名 GET 全 `200`、无跳转、标题稳定；但 Node https 客户端对 telegra.ph 会被 TLS 层拦截（无响应后 socket hang up，与 UA 无关），所以站内链接已换成本仓托管的主链接 `site/privacy.html`、`site/security.html`（GitHub Pages），telegra.ph 保留为镜像。详见 `docs/evidence/policy-links-2026-12-20.md`。旧 `…-11-25` 已 404，若 listing 详情仍声明它，属 owner 动作。
- **D4 / D10 待裁决**：`write:jira-work` 真实还款事件、Forge storage/scheduledTrigger 与「不持久化」立场的取舍，由 owner 拍板（本轮未拍板，故实现保持只读）。
- **GitHub 已推送并 CI 绿**：远端 master HEAD 与 CI 结论见 `docs/STATUS.md` GitHub 行，CI conclusion=success（Node 20 远端复跑通过）。
- **TWG live 抓包与视频 25s agent 段**：需 Forge 运行时 / 录制，owner 侧完成。
- **四条 bonus 证据与"它不证明什么"**：见 `docs/BONUS-EVIDENCE.md`（每条的核对方法都在 60 秒内可完成）；**冷读协议**见 `docs/COLD-READ.md`、**跑测手册**见 `docs/PILOT-RUN.md`——两者都是**未执行的未来研究规格**（pilot: N/A），不是已做过的用户研究：没有陌生人读过、没有参与者跑过。

**未验证（如实标注，不补结论）**

- 全新 Windows 机器从零装 Node、克隆、跑通的端到端耗时：**未验证**（20 分钟是目标上限，不是实测承诺；自测记录随试用包一起于 2026-12-05 裁撤）。
- 离线 fixture 结论与真实站点表现的一致性：**未验证**，需 B1/B2 真实样本到位后判断。
- 真实站点上 P2 hit 样本：**日期门已过但尚无 live 重跑样本**。`npm run p2:gate` 用已抓到的服务器 editedAt（2026-11-23T09:16:22.636Z）现算：2026-12-07 的 asOf 与编辑相隔 14 天，阈值 14 天 → OPEN，且无复核留痕；2026-11-28 / 12-06 为 5 / 13 天 → CLOSED。这证明门槛时间已到，**不是** `P2_ASSERT=hit` 的 live 样本：完整 bundle 重跑需 JIRA_TOKEN（本机不可用，匿名读 MOBL-57 返回 404），故不宣称已取得该样本。工具与 5 条反例测试：`tools/p2-date-gate.js`、`test/p2-date-gate.test.js`。

## 可复现入口

```bash
npm test                 # 0 fail（条数见 verify total 行）
node verify.js           # total 行见上方证据表
npm run ci               # exit 0（build + manifest + verify + bench）
npm run marketplace      # 9/9 READY
npm run matrix:live      # live MOBL-57 四端全等
npm run impact:contrast  # 28 条有 workflow 状态却无授权记录
npm run impact:crosssite # 同一引擎两站点：0/1/28/1 与 30 unknown，均非客户
npm run submission       # 提交面 15/15 READY；五维对照 fiveCriteria PASS
```


