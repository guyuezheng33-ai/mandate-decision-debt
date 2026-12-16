# 四态验收矩阵（2026-12-16 实跑记录）

评审文档 P2 要求"主 app 与评委副本分别验收四种输入"：正常项目、空项目、只有一个项目、
无权限/读失败。下表是**今天真实读回的文本**，不是期望值。凡未在真实站点跑过的，写"未验收"
并给出为什么、以及谁能一步关掉它。

## 一、正常项目

| | 主 app（MOBL，one-atlas-ngpq） | 评委副本（KAN，guyuezheng33） |
|---|---|---|
| 判决带 | `NO CALL 4/8 scored — the grade is a lower bound…` | `NO CALL 1/1 scored` |
| 四栏计数 | `0 / 1 / 3 / 0` | 单条 issue，`not judged: P1, P4, P5, P6` |
| 页脚 | `0 confirmed Decision debt · 4 scored · 4 unread · 4 with a gap, certainty 32%` | 同一模板，按 1 条计价 |
| 扫描上限披露 | `8 of 25 requested scanned` | `1 of 1` |
| 导出三键 | Copy pack / Download .md / Fix list (.csv) | Copy pack / Download .md / Fix list (.csv)，逐个在位 |
| 结论 | ✅ 通过（12-16 读回） | ✅ 通过（12-16 读回） |

读回方式：Forge 面板在跨源 iframe 里，`tab.evaluate` 不可用，改读 AX 快照文本后按
`indexOf('confirmed Decision debt')` 切片。冷启动约 18–20 秒，早读会读到骨架屏。

## 二、只有一个项目

KAN 站点只有 1 条 issue 的项目被完整渲染：`NO CALL 1/1 scored`，四条判据里三条
`not judged` 而没有崩、没有把未判当 0 分、没有出现空表。**✅ 通过。**

## 三、空项目（0 条 issue）

- 引擎层：`src/engine/empty.js` + `test/empty.test.js` 覆盖"没有可扫条目"的分支，
  输出是显式的 `nothing to grade`，不产出 0% 的假分数。**✅ 单测覆盖。**
- 面板层：本地 harness（`npm run harness`）渲染过空态。
- 真实站点：**❌ 未验收。** 原因：需要在评委可见站点上新建一个空 Jira 项目，属于站点状态
  变更，我不擅自做。

**一步关掉它（owner，约 3 分钟）**：在 `guyuezheng33.atlassian.net` 新建 `EMPTY` 项目（不建
issue）→ 打开副本面板 → 截一张图。判定标准：出现空态文案 + 不出现百分比/`NaN`/空表；
若出现任何"0% certainty"，就是 P0，必须改。

## 四、无权限 / 读失败

- 代码层：`read:graph:page:confluence` 缺 scope 时的降级有记录（2026-11-24，`UNAVAILABLE_TOKEN_ERROR`），
  面板会点名缺哪个 scope，而不是静默计 0。
- 真实站点：**❌ 未验收。** 要制造读失败必须撤掉副本的 `read:jira-work`，会连带打断评委的
  安装副本本身，风险大于收益。
- 可用的干净旁证：`receipts/kafka-2026-11-28.json`（0/30 scored）是同一降级路径的真实产物，
  已在 `docs/gallery-1216/02-zero-scored-live-3x2.png` 里作为 live 证据出现——它证明"读不到
  证据时不编分数"，但它不是"权限被拒"本身。**记为旁证，不记为通过。**

**一步关掉它（owner，可选）**：在副本 app 的 Permissions 里临时取消 `read:jira-work` →
打开面板读一句报错 → 截图 → 立刻加回。只在这一步由 owner 做，因为改权限可能在若干分钟内
影响评委点开副本。

## 五、这张表怎么用

- 提交面只写前三项里已通过的，第四项（空项目）写成"引擎分支有单测，真实空项目未跑"。
- 每张截图在图注里标 `live`（今天真站点）/ `fixture`（本地 harness）/ `designed`（设计稿），
  三者不混用——`docs/gallery-1216/README.md` 已经按这个规则标注。
- 任何一项从 ❌ 变 ✅，回来改这张表和 `docs/STATUS.md`，不要只改 Devpost。