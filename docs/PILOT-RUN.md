# 真人跑测手册（3 人 × 2 任务 · 45 分钟/人）

> **状态（2026-12-20 定稿）：N/A — 本提交不开展真人试点，不作任何效果声明。**
> 下面这份手册只作为"未来研究需要什么条件"的规格保留，不是已发生的实验，也不作为提交材料引用。

目标不是"证明有用"，是**拿到 6 条可核对的观测**：同一批工作项，一次用平时的方式，一次用 Mandate，记时间和答案。跑完 `npm run pilot:stats` 能打印出 median 对，才算这批数据能进材料。

空表就是空表：`pilot/scorecard.csv` 现在是 0/20 行。本文件只说明怎么把它变成真数据，不许先写结论再补数。

---

## 0. 跑之前先做三件事（15 分钟）

1. **准备被审计的项目**：用一个装好 Mandate 的 Jira 站点，选一个 8–30 条工作项的真实项目。`one-atlas-ngpq.atlassian.net` 的 `MOBL` 可以，但它是 seeded demo —— 如果参与者自己有站点，优先用他自己的，那才有 `Impact` 的说服力。
2. **填 ground truth**：`pilot/ground-truth.csv`，由你（研究员）在**跑测之前**从页面历史和 Jira timeline 里查，不许看产品输出反推。每条至少：授权人、依据文档、最后修改日期、是否仍有效、正确下一步。
3. **打印/打开**：`pilot/CONSENT.md`（念）、`pilot/TIMING-SHEET.md`（每人每任务一张）、`pilot/scorecard.csv`（最后汇总填）。

## 1. 招谁（3 人即可，5 人更好）

优先级从高到低：

| 人 | 为什么优先 |
|---|---|
| 真做过交接的人（接过别人的项目 / 交出去过） | 这正是产品叙事的场景，他的第一句话就是最好的引语 |
| 交付经理 / PMO / 技术负责人 | 目标用户本人，能判断"这东西我会不会留着" |
| 同专业同学里做过小组项目交付的 | 门槛低，能凑够 3 人 |

不要找：完全不懂 Jira 的人（测的是学习成本，不是产品）、已经听你讲过产品的人（污染冷读）。

## 2. 每人 45 分钟怎么跑

| 分钟 | 做什么 | 不许做什么 |
|---|---|---|
| 0–5 | 念 `CONSENT.md` 的边界说明；确认是否同意记录时间与引用原话 | 不许先演示产品 |
| 5–8 | 给两条工作项，让他熟悉这个项目（只说明"这是我们的 Jira 项目"） | 不许说"这工具能干什么" |
| 8–23 | **baseline**：逐字念 TIMING-SHEET 里的 baseline 指令，计时，记四个时间 + 四个对错 + 信心分 | 不许提示、不许帮他搜 |
| 23–28 | 休息，顺便问一句"刚才最难的是哪一步" | 不许解释 |
| 28–43 | **mandate**：装好/打开面板，念 mandate 指令，同样计时记分 | 不许让他另开 Confluence 搜索（那是另一种条件） |
| 43–45 | 问三个问题，逐字记：① 这东西你会留着吗，为什么 ② 哪一句话你觉得是吹的 ③ 如果要你付钱，你会付吗 | 不许引导答案 |

`order` 列要如实记：先 baseline 后 mandate 是 `1/2`，反过来是 `3/4`。顺序会影响时间，所以要记。

## 3. 数据落在哪

- 每任务一行写进 `pilot/scorecard.csv`（列名不要改，脚本按列名读）。
- 原话写进 `pilot/quotes.md`，**只写同意引用的人**，不写公司名与真名。
- 参与者画像写进 `pilot/testers/P-01.md`（模板已在那）：角色、团队规模、Jira 用了几年、是否做过交接。

## 4. 什么时候可以写结论

```
npm run pilot:stats
```

- 少于 3 个参与者、或某条件少于 3 条观测 → 打印 `INCOMPLETE` 并列出缺什么。**这就是不能写结论的状态。**
- 达标后它打印三行：**唯一的 median 对**（`seconds_to_all_four`，baseline vs Mandate）、**三项答对数**（owner / record / validity，各自 `k/n`）、以及一句"只有描述统计、没有百分比"的声明。只许用这三行，不许自己加百分比。
- `confidence_1_5` 与"选了正确下一步"（`correct_action`）**不在工具输出里**：要引用就自己从 `pilot/scorecard.csv` 现数，并在句子里写明"N=k，手数"。

拿到这三行之后，按这个句式写进 `docs/IMPACT.md` §5 与 Devpost：

> In a pilot with **N** participants (**2N** tasks, half baseline / half Mandate), the median time to a correct four-part answer was **X s** with the current process and **Y s** with Mandate; answers right: owner **a/N vs b/N**, record **c/N vs d/N**, still valid **e/N vs f/N**.

`N`、`X`、`Y` 与六个分数只能来自 `pilot:stats` 的输出。任何一项对不上，就不写这一句。

## 5. 三条硬规矩

1. **不摆拍**：不替参与者点鼠标，不在他卡住时提示，不重跑"跑到好看为止"。第一次的记录就是记录。
2. **不补人**：招到 3 人就报 3 人。写到 "3 participants" 不丢分，写成 "5" 而查不出来才是灾难。
3. **不删坏数据**：参与者说"我没看懂"要原话进 `quotes.md`，那是最有价值的反馈，也是改文案的依据。

## 6. 如果只剩 1 小时

跑 1 个人 × 2 任务也算数据，但它过不了统计闸门，只能当**定性证据**用：一句原话 + 一张他盯着面板的截图，写进 Devpost 的 "What we learned from one install"，并明写 n=1。这比编 5 个人诚实，也比什么都不写强。