# Judge Packet · Mandate（决策债审计）

> 状态基线见 `docs/STATUS.md`（2026-12-04）。每条主张都挂到已存在文件或可跑命令；未在本轮跑过的结论标「未验证」。数字以 `node verify.js` / `npm run ci` 实测为准，不手抄。

## 摘要（≤300 字）

Mandate 是 Jira 工作项授权审计应用：每条说清谁、在哪份文档、何时授权，今天是否仍成立。引擎用三值证据（仅 absent 触发断言）评估六条判据，命中权重之和为 0–100 决策债；三套口径共用同一纯函数引擎，面板、agent、MCP、audit 四端同判决，打分路径无外部模型。工程线绿：292 条断言全过、ci exit 0、marketplace 9/9。live 租户 30 条：28 missing、1 stale（MOBL-57，1703 天）、1 unknown。真人 pilot、真实标签校准、YouTube 公网视频未完成（owner 项）；Marketplace 已提交审核待 approval；权重未校准，不声称准确率。

## 官方五维自检（2026 规则原文 → 本作证据 → 可核对位置）

来源：Codegeist 2026 官方规则 §6（`codegeist2026.devpost.com/rules`，本轮核实；完整规则事实见 `docs/OFFICIAL-RULES.md`）。Stage Two 五维各 20%；Stage One 为 pass/fail。此表让评委按官方口径逐条核对，不代替评委打分。

| 官方维度（原文要点） | 本作可核对证据 | 位置 / 命令 |
|---|---|---|
| **Technological Implementation** — "genuine, working, non-trivial… not a shallow wrapper or a single hardcoded demo path" | 纯函数引擎 + 六判据 + 三值证据；TWG 与 REST 双 port 共享契约测试；Clock/Single-flight/缓存 epoch 等 hardening；批量 scan 25 项一次往返 | `src/engine/`；`test/ports.test.js`、`test/hardening.test.js`；`npm run verify` 288/288 |
| **Design** — "complete, coherent product experience — not just a technical proof of concept" | 首屏是授权收据（verdict 四事实）而非仪表盘；六 checks 可展开且权重之和等于显示分；project page / Rovo agent / MCP 同收据；缺证据时降级为 `UNVERIFIABLE · NO SCORE` | `src/ui/src/app.js`、`src/ui/src/copy.json`；`preview/real-panel-mobl57-en.png`；`docs/GALLERY.md` 5 张 live 图 |
| **Potential Impact** — "credible, specific case for solving a real problem for a real audience — and does the solution actually address that problem based on what's demonstrated" | 明确用户（delivery lead / PMO / auditor）；live 租户 30 条实测 28 missing / 1 stale(1703d) / 1 unscorable；**状态对照：28 条有正常 workflow 状态却无任何授权记录、1 条状态正常但授权 1703 天未复核**（`node tools/status-contrast.js` 从 live JSON 现算）；四端口径统一。**真人 pilot 未跑，不声称节省时间或采纳率** | `docs/IMPACT.md`；`runs/real-audit-mobl-30.json`；`node tools/status-contrast.js`；`npm run pilot:check` = INCOMPLETE 0/20（owner 项） |
| **Innovation/Idea** — "creative and novel… differ from existing concepts" | 三值证据（仅 absent 触发、unknown 抑制）；分数永不违反映据；agent 不算分只复述；点名 3 家竞品逐条区分（均产生新审批事件，本作不产生） | `docs/METHOD.md` §1–2；`docs/COMPETITORS.md`（URL + 能力词已核）；`docs/adr/0003-agent-does-not-compute.md` |
| **Presentation** — "video clearly demonstrates the project working end-to-end… what problem, who, and why" | 90s 英文成片：0:00 真实 Jira 首帧、0:20 差异化前置、1:03 NO SCORE 非 happy path、5 张全 live 截图 | `docs/VIDEO-CUT.md`；`preview/video/mandate-90s.mp4`（82.6s 本地成片）；**YouTube public 上传待 owner** |

## 证据表：主张 → 可核对位置 → 实测输出

| 主张 | 文件 / 命令 | 实测输出（本地复跑 2026-12-01；30 条 live 跑批为 2026-11-28） |
|---|---|---|
| 断言全过，无回归 | `node verify.js`；`docs/verification.md` | `total 292/292  => PASS`（36 suites） |
| 工程一键闸门通过 | `npm run ci` | exit 0；manifest OK（3 actions · 4 functions · 3 scopes）；bench 500×3 口径 1500 分，p50 29–43ms（多次复跑，预算 300ms） |
| 上架工程自检就绪 | `npm run marketplace` | 工程 9/9 · 账号待填 0 → READY |
| 三值证据：unknown 抑制断言、不报假 clear | `src/engine/tri.js`、`rules.js`；`test/tri.test.js`、`rules.test.js` | 6/6、27/27 pass；全不可知时六条规则全抑制 |
| 六条判据 + 三套口径互不换皮 | `src/engine/profiles.js`；`test/profiles.test.js`、`golden.test.js` | 4/4、2/2 pass；英雄判据 P2 / P3 / P4 互不相同 |
| 分数有结构天花板，永不超 100 | `src/engine/score.js` `ceiling()`；`test/property.test.js` | software 天花板 71；4/4 属性 pass |
| 四端判决一致（fixture） | `docs/surface-matrix.md`；`test/surface-matrix.test.js` | KAN-3 四端 debt/grade/criteria/coverage 全等；4/4 pass |
| 四端判决一致（live MOBL-57） | `npm run matrix:live`；`docs/surface-matrix-live.md` | MOBL-57 四端全等 PASS |
| live 租户 30 条审计结果 | `runs/real-audit-mobl-30.json` | missing 28 · stale 1（MOBL-57）· unknown 1；项目债务 24 · watch |
| 离线试用包一条命令跑通 | `node tools/trial/run.js`；`tools/trial/EXPECTED-OUTPUT.md` | 5 条 / 计入 4 / 不可知 1 / 覆盖率 80% / 债务 24 / watch / 3 条带缺口 |
| 公开契约可独立核对 | `docs/SPEC-decision-debt.md`、`schemas/decision-debt.schema.json`、`tools/dd-audit/audit.js`；`test/dd-audit.test.js` | 10/10 pass；同输入两次输出字节相同；CLI 与引擎逐字段一致 |
| B2 标签标注台（未真人填） | `tools/label-ui/`；`test/label-ui.test.js` | 7/7 pass；只写 human_label / human_note，不预填默认值 |
| 三名真实竞品点名 + 能力词 | `docs/COMPETITORS.md`；`test/submission-rules.test.js` | 竞品行 PASS（Group Sign-Off / Approval Path / SealDoc + URL + 核实能力词） |
| 权重稳健性如实报告 | `docs/weight-sensitivity.md`；`test/weight-sensitivity.test.js` | F7 REFUTED：11/42 扰动翻转 top-5；F6 已撤回；不声称 robust / calibrated |
| 同源样本评估 ≠ 校准 | `docs/evaluation.md`；`docs/calibration.md` | F1 1、95% 区间 [0.024, 0.235]，n=21，标签同源；calibration 仍标 SYNTHETIC |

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

- **YouTube 公网视频未上传**：`npm run submission` 的 `videoHost` 按设计 FAIL；赛事要求 YouTube public，Unlisted / 非 YouTube 不合规。→ owner A1 上传后回填 07 Video 字段。
- **Marketplace 已提交审核**：listing `1796581168` + P&S 工单 `ECOHELP-192113` 已回填；当前 pending approval（Best Marketplace 资格只要求 submitted for listing，不要求 approved）。
- **真人 pilot 未做**：`npm run pilot:check` = INCOMPLETE 0/20；无评分表、无经同意引语、无认同率统计。现有 eval 是生成器同源样本，不能外推为真实准确率。
- **真实标签校准未做**：21 条真实 seed 的 human_label/human_note 待 owner 填；在此之前权重是工程初始值，**不声称 calibrated、robust 或具备外部准确率**。
- **第二站点安装实测已完成**：`guyuezheng33.atlassian.net` 已安装并出 KAN-1 收据（见 `docs/INSTALL-SECOND-SITE.md`）；签名安装链接提交前按最新版本重生成并过探针。
- **D4 / D10 待裁决**：`write:jira-work` 真实还款事件、Forge storage/scheduledTrigger 与「不持久化」立场的取舍，由 owner 拍板（`docs/DECISIONS-PENDING.md`）。
- **GitHub 已推送并 CI 绿**：远端 master HEAD 与 CI 结论见 `docs/STATUS.md` GitHub 行，CI conclusion=success（Node 20 远端复跑通过）。
- **TWG live 抓包与视频 25s agent 段**：需 Forge 运行时 / 录制，owner 侧完成。

**未验证（如实标注，不补结论）**

- 全新 Windows 机器从零装 Node、克隆、跑通的端到端耗时：**未验证**（见 `docs/TRIAL-DRYRUN.md`；20 分钟是目标上限，不是实测承诺）。
- 离线 fixture 结论与真实站点表现的一致性：**未验证**，需 B1/B2 真实样本到位后判断。
- 真实站点上 P2 hit 样本：受日期门约束（记录编辑 2026-11-23 + 14 天，最早 2026-12-07，且需 asOf 推进）；当前 `P2_ASSERT=judged` PASS，`P2_ASSERT=hit` 尚无样本。

## 可复现入口

```bash
npm test                 # 0 fail（条数见 verify total 行）
node verify.js           # total 行见上方证据表
npm run ci               # exit 0（build + manifest + verify + bench）
npm run marketplace      # 9/9 READY
npm run matrix:live      # live MOBL-57 四端全等
node tools/trial/run.js  # 离线 fixture 试用，无需 Jira 账号
```
