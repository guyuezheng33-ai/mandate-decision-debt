# SPEC — Decision Debt 公开契约

> 基线日期：2026-11-28。本文件描述 Mandate 决策债审计的**公开可核契约**：输入形状、三值证据语义、六条判据、分数聚合、天花板推导、输出形状与确定性口径。
> 实现唯一权威：`src/engine/`（`normalize.js` / `rules.js` / `profiles.js` / `score.js` / `tri.js`）。本文件与引擎逐条对照，对照测试见 `test/dd-audit.test.js`；除标签措辞外不允许数字差异。
> 形式化背景与可证伪条件见 `docs/METHOD.md`；本文件可独立阅读。

## 1. 范围

本契约覆盖单条工作项（issue）的审计打分。项目级聚合规则在第 8 节末尾列出。本契约**不**覆盖：Jira/Confluence 抓取端口、Forge 运行时、UI 渲染、权重校准结论（当前权重为工程初始值，非经真实标签校准）。

## 2. 输入：ProvenanceBundle

归一化后的工作项 bundle（完整 JSON Schema 见 `schemas/decision-debt.schema.json`）：

| 字段 | 类型 | 说明 |
|---|---|---|
| `issueKey` | string | 工作项键，必填 |
| `summary` | string | 标题 |
| `projectKey` | string \| null | 项目键 |
| `status` / `statusCategory` | string | 状态 / 状态类别（`done` 等） |
| `createdAt` / `updatedAt` | iso \| null | 创建 / 更新时间 |
| `inProgressSince` | iso \| null | 开工时间 |
| `lastConfirmAt` | iso \| null | 最近一次复核确认时间 |
| `lastReopenedAt` | iso \| null | 最近一次重开时间 |
| `reopenedCount` | int ≥ 0 | 重开次数 |
| `reopenedKnown` | bool | 重开次数字段是否真实存在（REST 缺字段时为 false，缺省 0 会让 P5 永远沉默） |
| `asOf` | iso \| null | 审计时点；确定性输出必须显式给出 |
| `source` | string | 来源标记（`fixture` / `rest` / `twg` / `seed`） |
| `edges.decisions` | edge | 授权依据记录边 |
| `edges.goals` | edge | 关联目标边 |
| `edges.reviewTraces` | edge | 复核痕迹边 |

每条边 `edge = { state, items[], reason }`；`items` 为对应条目数组。

## 3. 三值证据语义

边的状态只有三种：

| state | 含义 | 能否触发"无依据"断言 |
|---|---|---|
| `present` | 可见条目，且 `items` 非空 | 是（按规则判断） |
| `absent` | 确认没有该类条目 | 是（按规则判断） |
| `unknown` | 看不到：scope 未给 / 超时 / 截断 / 页面解析失败 / 字段未回传 | **否**。unknown 一律抑制该判据，并在覆盖率中单独披露 |

两条硬规则：

1. **只有 `absent` 能产出"无依据"类断言**；`unknown` 永远不把"看不见"洗成"没问题"。
2. 判据所需边任一为 `unknown`，或所需字段缺失（见第 4 节 gaps），该判据结论为 `unknown`，不进分数分子，也不进"应有权重"分母；条目覆盖率按 `known / total` 披露。

## 4. 六条判据

严重度是语义性质，不是权重；同一事实的严重度不随口径权重变形。

| ID | kind | 严重度 | requires | gaps（字段缺失即 unknown） | 引擎标签 (en / zh) | seed 标签 |
|---|---|---|---|---|---|---|
| P1 | no_mandate | high | decisions, goals | — | No mandate / 无依据 | 无依据 |
| P2 | drift_not_propagated | high | decisions | decisions-no-updated；issue-no-start；issue-no-asof | Change not propagated / 变更未传导 | 依据过时 |
| P3 | conflicting_mandates | medium | decisions | decisions-no-owner | Conflicting mandates / 依据冲突 | 依据冲突 |
| P4 | goal_drift | high | goals | goals-no-state | Goal drift / 目标漂移 | 目标漂移 |
| P5 | rework_churn | medium | decisions | issue-no-reopen-count | Re-litigation / 反复翻案 | 反复翻案 |
| P6 | single_point_no_review | low | decisions, reviewTraces | decisions-no-contributors；reviewtraces-unkeyed | Single author, no review / 单人且无复核 | 单人无复核 |

判定要点（与 `rules.js` 逐条对应）：

- **P1**：decisions 与 goals 均为 `absent` 时命中。
- **P2**：依据记录最近变更时间 `maxDecided = editedAt ?? updated`；晚于开工时间、且此后无确认（`lastConfirmAt < decided`），且距 `asOf` 达到口径 `driftDays` 时命中。早于开工的变更不算漂移。
- **P3**：标题主题聚簇（Jaccard ≥ 口径 `conflictSimilarity`）内出现 ≥2 份依据、且 owner ≥2 个时命中。
- **P4**：未完成条目；目标全部结束，或（口径允许时）目标超过 `goalStaleDays` 未更新时命中。
- **P5**：`reopenedCount ≥ 2`，且重开后无新依据记录时命中；重开次数字段缺失为 unknown。
- **P6**：依据页贡献者 ≤1 且无第二人留下复核痕迹时命中；贡献者名单或痕迹键缺失为 unknown。

## 5. 分数聚合

- 单条债务分：`debt = clamp(0, 100, round(Σ 命中判据权重))`。
- 确定性：`certainty = (applicableWeight − unknownWeight) / applicableWeight`，保留两位小数；`applicableWeight` 不含被抑制判据。
- 等级（grade）按债务分带：

| debt | grade |
|---|---|
| ≤ 15 | healthy |
| ≤ 35 | watch |
| ≤ 60 | at_risk |
| > 60 | critical |

- **等级地板**：
  - 任一 high / medium 判据命中，等级至少 `watch`（仅 low 的 P6 可留在健康带）。
  - 授权收据 verdict 为 `missing` 或 `stale`，等级至少 `watch`。
  - 一条可信边都没有，或主判据（口径 hero）不可知：grade = `unknown`，`debt` 对外发布为 `null`，不得发布 0。
  - 项目级另有 **`partial`**：可判条目过半（`debt` 不是 `null`）、均分落在健康带，但仍有条目
    `unknown` 或带 `partial` 标记时输出 `partial`，不输出 `healthy`。同一响应里的
    `unknownCount` / `coverageRatio` / `certainty` 本来就把这件事写在明面上，等级不得与之相反。
    页脚文案沿用 `N scored · M unread`，因此 `partial` 不改变对外那句话。
- 授权收据 verdict：`current` / `stale` / `missing` / `contested` / `unknown`。

## 6. 可分性与天花板

六条判据不是互不相干：**P1 命中要求依据与目标都缺席**，而 P2/P3/P5/P6 要求依据在册、P4 要求目标在册。因此 P1 命中时，其余五条一条也命中不了。

可达最高分：

```text
ceiling(profile) = max(weight(P1), weight(P2)+weight(P3)+weight(P4)+weight(P5)+weight(P6))
```

| 口径 | P1 | P2+P3+P4+P5+P6 | 天花板 |
|---|---|---|---|
| software | 25 | 20+15+18+10+8 = 71 | **71** |
| launch | 25 | 20+22+12+10+8 = 72 | **72** |
| portfolio | 25 | 14+15+26+10+8 = 73 | **73** |

0–100 只是上界，不是可达值；任何高于天花板的分数都是实现缺陷，属性测试对此断言。

## 7. 三套口径

同一引擎，不同权重 / 阈值 / 英雄判据 / 依据称谓；英雄判据三者互不相同。

| 口径 | hero | 权重 P1/P2/P3/P4/P5/P6 | driftDays | conflictSimilarity | goalStaleDays |
|---|---|---|---|---|---|
| software | P2 | 25 / 20 / 15 / 18 / 10 / 8 | 14 | 0.5 | — |
| launch | P3 | 25 / 20 / 22 / 12 / 10 / 8 | 14 | 0.35 | — |
| portfolio | P4 | 25 / 14 / 15 / 26 / 10 / 8 | 30 | 0.5 | 180 |

## 8. 输出：AuditSummary

完整形状见 `schemas/decision-debt.schema.json` 的 `output` 段。核心字段：

- `issueKey` / `summary` / `status` / `profile`
- `debt`：0–100 整数，或 `null`（不可知）
- `grade`：healthy / watch / at_risk / critical / unknown；项目级另有 `partial`
  （均分落在健康带、但有条目读不全时用它：能排序，结论只覆盖读得到的那几条）
- `certainty`：0–1；`partial`：是否存在 unknown 判据；`unknownWeight`
- `authority`：`verdict`、`owner`、`title`、`url`、`updatedAt`、`daysSinceUpdate`
- `criteria`：恰好 6 行，每行 `{ p, w, state: hit|clear|unknown, label, why }`
- `coverage`：`{ known, total, ratio }`
- `flags`：命中判据明细（含 severity、weight、detail、suggest）
- `source` / `degraded`

项目级聚合：分母只算 grade ≠ unknown 的条目；不可知条目单独计数并披露；覆盖率 <50% 不出项目级等级；有 high/medium 命中至少 `watch`；多数条目带缺口且均分 ≥25 至少 `at_risk`。

## 9. 确定性与复现

1. **同输入同输出**：纯函数打分，无随机数、无外部模型、无网络调用（Jira 读取发生在抓取端口，不在审计 CLI 内）。
2. **时点显式**：`asOf` 来自 `--asOf` 或 bundle；两者都缺时权威时间退回运行时刻，该输出不保证字节级复现。确定性测试必须显式给 `asOf`。
3. **排序固定**：多条目按 `issueKey` 升序；JSON 字段顺序固定。
4. **复现入口**：`node tools/dd-audit/audit.js --input <bundle.json|seed.csv> --profile software --asOf <iso>`；文本输出为表头一行 + 六行判据解释。
5. **一致性保证**：CLI 与应用内引擎共用 `src/engine`；fixture 对照测试逐字段比对 `debt / grade / criteria`。允许的唯一差异是标签措辞（引擎标签 vs seed 标签，见第 4 节对照表）。

## 10. 非目标与边界

- 分数是序数索引，不是失败概率；`28` 表示"watch，带这些具名缺口"，不表示 28% 风险。
- 本契约不声明权重已校准；权重是否反映真实站点优先级，需真实标签样本（B2 管线）验证，目前没有校准样本。
- 本契约不覆盖写操作：应用默认只读；`write:jira-work` 与 storage/scheduledTrigger 仍是未拍板项，因此实现保持只读。

## 11. 派生物：决策收据

第 8 节的 `AuditSummary` 可以被压成一张**收据**（`schema: mandate.receipt/1`），用于离线复核与跨次比对。它属于本契约的派生物，不是新规则：

| 收据字段 | 来源 | 校验 |
|---|---|---|
| `ruler.weights` / `driftDays` / `bands` | 第 4、5、6 节的权重、漂移阈值、分级带 | `digest` = `rl-` + 前 12 位 hex |
| `items[].debt` | 第 5 节：命中权重和，夹在 0–100 | 离线重算必相等 |
| `items[].certainty` | 第 6 节：`(applicable − unknown) / applicable` | 两位小数 |
| `items[].grade` | 第 6 节：分级带 + 三条地板 | 离线重推必相等 |
| `result.*` | 第 8 节项目级聚合（含 50% 覆盖地板） | 离线重算必相等 |
| `receiptId` | `r-` + sha256(canonical body) 前 16 位 | 改一字节即失配 |

- **离线约束**：`verify` 不得联网、不得读租户、不得调用模型；违反其一即视为契约破坏（`test/receipt.test.js` 只读文件本身）。
- **未记录边的旧记录**：早于 `edges` 字段的扫描（如 `runs/real-audit-mobl-30.json`）在 `verify` 里会输出一条 warning，说明"可判性由 P2 判据 + 依据状态反推"，而不是静默通过。
- **不证明什么**：收据证明"这份文件内部自洽且未被改过"，不证明"租户里真有那些记录"，也不构成签名（无服务端、无私钥）。详见 `docs/RECEIPT.md`。
