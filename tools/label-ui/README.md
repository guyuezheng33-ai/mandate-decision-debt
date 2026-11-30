# tools/label-ui — seed 标注台（T1）

把 B2 真实站点样本的人工标注从逐条翻页面压到键盘选择。离线、零外部模型、不联网。

## 输入

- 默认 seed：`../../data-inbox/site/seed-21.csv`（合成测试语料，**不能**当校准依据）。
- 真实骨架：`../../data-inbox/site/seed-21-real.csv`（`node tools/pull-seed.js` 拉取，`human_label` / `human_note` 留空）。
- 列顺序与 `tools/pull-seed.js` 的 `COLS` 完全一致。

## 每条展示

- Jira key、标题；
- 引擎判定：verdict、debt、grade、certainty、覆盖率；
- 六条判据逐条拆解（hit / clear / unknown + 权重 + 理由）；
- 缺失证据项（unknown 抑制原因）；
- 与引擎判定不一致的候选标签；
- 一行"凭什么这么判"。

## 交互

| 键 | 动作 |
|---|---|
| `1` | 同意引擎判定（无命中则标签留空） |
| `2` | 分歧，再从六个标签里选一个 |
| `3` | 无法判断，标签留空 |
| 回车 | 跳过 `human_note` 备注 |

六个标签：无依据 / 依据过时 / 依据冲突 / 目标漂移 / 反复翻案 / 单人无复核。

## 硬约束

- **只写 `human_label` / `human_note` 两个字段**，其余字段逐字保留，不改写任何引擎字段。
- **不自动填默认值**：未选择就是空字符串；引擎没命中时同意也是留空。
- 中断后重跑自动从第一条未填样本继续；已填记录原样保留。`--redo` 忽略已填记录重标。

## 输出（默认 `tools/label-ui/out/`）

| 文件 | 内容 |
|---|---|
| `labels.json` | 与 seed 同 schema 的记录数组（只含标签两列改动） |
| `labels.csv` | 同列顺序 CSV，供校准管线 `tools/calibration.js` 读取 |
| `analysis.json` | 引擎只读视图快照（供续填时复现展示，不回写） |
| `report.json` | 总数 / 一致 / 分歧 / 留空 / 各标签计数 / 每条平均耗时 |

## 用法

```bash
# 交互标注真实骨架
node tools/label-ui/label.js --seed ../../data-inbox/site/seed-21-real.csv

# 指定输出目录
node tools/label-ui/label.js --out path/to/out

# 非交互（脚本自测；answers 为 issue_key → {choice,label?,note?} 的 JSON，可传文件路径或内联 JSON）
node tools/label-ui/label.js --answers answers.json
```

## 与其他闸门的关系

- 本台产出的是 **B2 权重校准标签**；`npm run pilot:check` 读的是 **B1 真人 pilot 评分表**（`pilot/scorecard.csv`），两者独立。本台输出不会把 pilot 闸门变成 PASS——未真人填之前它始终 `INCOMPLETE 0/20`。
- 合成 SITE_ID 语料跑出的标签只用于自测管道，`docs/calibration.md` 仍保持 SYNTHETIC 状态，不能声称权重已校准。
