# TRIAL-DRYRUN · 说明书自测记录（非真人测评证据）

> **性质声明**：本文件是作者在本机按 `README-ONE-PAGE.md` 走一遍跑通包的**说明书自测**——验证步骤可走通、输出与 `tools/trial/EXPECTED-OUTPUT.md` 一致。
> 它**不是**真人测评：没有外部评分人、没有对照条件、没有引语、没有认同率统计。不得把本记录引用为 pilot 证据、用户反馈或市场验证；B1 真人试点以 `pilot/` 协议包与 `pilot/scorecard.csv` 的完成行数为准。

## 自测环境

- 操作系统：Windows（本机工作机）
- Node.js：v22.23.2；npm：10.9.8（满足 ≥20 前置）
- 仓库：远端 master（本地工作树与之一致；HEAD 见 `docs/STATUS.md` GitHub 行）
- 日期：2026-11-30

## 走查步骤与实测

| # | 步骤 | 实测结果 |
|---|---|---|
| 1 | 确认 Node ≥ 20 | v22.23.2，满足 |
| 2 | 仓库根目录执行 `node tools/trial/run.js` | 正常退出 0，文本报告完整输出 |
| 3 | 对照 EXPECTED-OUTPUT 核对项目汇总 | 5 条 / 计入 4 / 不可知 1 / 覆盖率 80% / 债务 24 / watch / 确定度 1 / 带缺口 3，全部一致 |
| 4 | 核对逐条收据 | KAN-7 43 at_risk contested；KAN-3 28 watch stale；KAN-9 25 watch missing；KAN-11 0 unknown unknown；KAN-20 0 healthy current，全部一致 |
| 5 | `node tools/trial/run.js --json` | JSON 可解析：5 条、债务 24、watch |

## 耗时记录

- 单次命令进程墙钟：**104.6 ms**（2026-11-28 复跑；含 Node 启动 + 五条 fixture 打分 + 渲染。同机上一轮测为 251 ms，差异主要来自 Node 启动与机器波动，规则耗时以 `npm run bench` 为准）。
- 20 分钟上限是**目标**，不是本机实测承诺：本机已有 Node 与仓库，未覆盖"全新 Windows 机器装 Node + 克隆仓库"这段耗时；该段需在干净环境复测后才能写实测数字。

## 卡点与注意事项

- 命令必须在仓库根目录执行：runner 用相对路径读 `src/fixtures`，换目录会找不到 fixture。
- 离线包不连 Jira/Confluence，看不到真实站点收据；真实站点实测安装是 owner 项（A4），不在本包范围内。
- fixture 数值随引擎规则或样本改动会变化；以重跑 `run.js` 的输出为准，`EXPECTED-OUTPUT.md` 需同步刷新。
- 本包输出不含任何真人评价；pilot 引语须来自经同意的真人受访者（见 `pilot/CONSENT.md`）。

## 未验证项（如实标注）

- 全新 Windows 机器从零装 Node、克隆、跑通的端到端耗时：**未验证**。
- 陌生人按本包操作时的理解偏差与卡点：**未验证**（无外部受试者）。
- 离线 fixture 结论与真实站点表现的一致性：**未验证**，需真实站点试点（B1/B2）之后才能判断。
