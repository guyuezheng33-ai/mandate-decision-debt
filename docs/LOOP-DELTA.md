# 闭环证据：从 Fix list 回到第二张收据

状态：**runbook 就绪，样本未产出（INCOMPLETE）**。最后核实 2026-12-16。

评审文档 P1 要的是一条"真实闭环"：Fix list → owner 人工修 → 重扫 → 第二张收据 → delta。
本文件把它写成五条命令，并说清今天为什么停在哪一步。

## 为什么现在还没有样本

- `receipts/` 里只有 `mobl-2026-11-28.json` 与 `kafka-2026-11-28.json`，同一项目**只有一张**收据。
  用两张不同项目的收据跑 `gate` 会（正确地）打印 `NOT COMPARABLE`，因为 CO 与 MOBL 的
  issue key 空间不重叠，相减得到的分母是假的。
- 第二张 MOBL 收据需要一次**新的真实扫描**：`runs/real-audit-mobl-30.json` 是 2026-11-28 的
  快照，重扫要 Jira 读权限的 tenant 令牌（`matrix-live` 路径）或面板导出的扫描结果。
  令牌不在工程侧，所以这一步停在 owner。

**不做的替代方案**（会毁掉这条证据的可信度，因此明确拒绝）：用同一份扫描文件生成两份收据、
手动改 JSON 里的 `scannedAt`、或把 kafka 的 0/30 当成 MOBL 的"修复后"状态。

## 五条命令（拿到第二份扫描 JSON 后照抄）

```powershell
# 0) 前提：v1 = 旧扫描（已有 runs/real-audit-mobl-30.json），v2 = 修完之后的新扫描
#    v2 的生成方式与 v1 相同：matrix-live，或面板导出的同一结构 JSON

# 1) 第一张收据（若 receipts/mobl-2026-11-28.json 已在，可跳过）
node tools/mandate-receipt.js build --input runs/real-audit-mobl-30.json --out receipts/mobl-v1.json

# 2) Fix list：可执行的修复清单（每条任务一行；长描述在 CSV 里折行，导入器仍按一条读）
node tools/fixlist.js runs/real-audit-mobl-30.json --out site/fixlist-mobl.csv --base https://one-atlas-ngpq.atlassian.net

# 3) owner 人工按 CSV 修 —— 只改 Jira 里的记录链接 / 决策评论，不装写权限、不调我们的 API
#    每一行改完在 Jira 里留一条评论，评论 ID 就是"人工导入"的凭证

# 4) 重扫 → 第二张收据
node tools/mandate-receipt.js build --input runs/real-audit-mobl-v2.json --out receipts/mobl-v2.json

# 5) 相减：只报"本次修掉了什么、还剩什么"，并校验两份收据的 CO 一致
node tools/mandate-receipt.js gate --now receipts/mobl-v2.json --since receipts/mobl-v1.json
```

`gate` 的输出就是评审要的 delta，字段名是它真打出来的四个桶：

```
added N (carrying M) · worse N · better N · removed N
GATE PASS|FAIL  new debt a/b · worse c/d
```

`added` 是修完之后新出现的缺口，`better` 是被修掉的，`removed` 是整条消失的条目，`carrying`
是从上一份延续下来的旧缺口（不是新债）。它读两份收据里已哈希封存的字段，不联网。

**2026-12-16 已验证这条路可用**：把 `runs/real-audit-mobl-30.json` 重新 build 成一张收据，
再与 `receipts/mobl-2026-11-28.json` 相减，得到
`added 0 (carrying 0) · worse 0 · better 0 · removed 0` / `GATE PASS new debt 0/0 · worse 0/0`。
同项目相减、哈希校验、四桶统计都跑通了；缺的是**第二份真实扫描**，不是功能。

## 验收标准（不给通过就明写失败）

| 检查 | 通过的样子 | 今天 |
|---|---|---|
| 两份收据同 CO、不同 `scannedAt` | `gate` 打出 `from r-…` / `to r-…` 两个不同时间戳，且不出现 `NOT COMPARABLE` | ❌ 只有一张真实收据（用同一份 run 重建的收据时间戳相同，delta 必为 0） |
| delta 四桶能对上 issue key | `better` ≥ 1，且每个 key 在 v1 里确实是缺口 | ❌ 未跑 |
| CSV 任务数与 v1 缺口数一致 | 29 条任务 / 30 条条目（missing 28 · stale 1，1 条不可判被排除；文件 146 物理行，长描述自动折行） | ✅ `site/fixlist-mobl.csv` |
| 修复动作有凭证 | 每条任务一个 Jira 评论 ID | ❌ owner |

跑完把 `gate` 的原始输出贴进 `docs/STATUS.md` 新一段，并把两份收据一起提交。**在它跑通之前，
提交面写的是"Fix list 已给、闭环待第二份扫描"，不写"已闭环"。**

## 一条更便宜的旁证（可先做，不替代上面）

`receipts/kafka-2026-11-28.json` 是 0/30 scored 的真实收据：它证明"没有任何决策记录时，
系统给 NO CALL 而不是给一个好看的分数"。这条与闭环无关，但能挡住"分数是编的"这类质疑，
已经在 `docs/gallery-1216/` 的第二张图里作为 live 证据。