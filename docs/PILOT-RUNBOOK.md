# 试点跑测手册（3 个人 · 一人 15 分钟 · 总共 45 分钟）

> **状态（2026-12-20 定稿）：N/A — 本提交不开展真人试点，不作任何效果声明。**
> 本文件是未来研究的操作规格，不是已完成的实验；提交材料中不出现任何试点数字或对比结论。

> 目的：拿到一组"同一批 issue、同一批问题、有没有 Mandate 差多少"的真实测时，
> 让 Impact 这一维从"我认为更有用"变成"五个人实测，中位数差 X 秒"。
> 全程不需要装任何东西：用你自己站点上的 MOBL，加一台手机当秒表。

## 0. 先决条件（2 分钟）

- 被邀请的人里有 2–3 个能给**自己的 Jira 账号**（`guyuezheng33` 或 `one-atlas-ngpq` 都行），
  因为面板要在他们自己的登录态里才读得到数据。
- 装应用的一次性动作交给他们自己点（这本身就是 Impress 的一部分：安装链接是公开的）：
  `README` 首屏那条 `developer.atlassian.com/console/install/...`。
- 读一遍 `pilot/CONSENT.md`：只记秒数和对错，不记姓名、不录屏、不对外引用原话（除非本人同意）。

## 1. 每个人做两轮（各 5 分钟）

顺序按 `pilot/scorecard.csv` 里已经排好的 `order` 列走（P1 是 baseline 先、P2 是 mandate 先），
目的是让"先做哪一轮"不总是同一个方向，抵消学习效应。

**Baseline 轮**——只用 Jira 原生界面，不许打开 Mandate 面板：

1. 打开 `https://one-atlas-ngpq.atlassian.net/issues/?jql=project%3DMOBL%20ORDER%20BY%20created`
2. 问四个问题，从他开始找的那一秒按秒表：
   - Q1 这条 issue 是谁批的？（要说出**名字**）
   - Q2 那条审批记录在哪？（要能点开或说出位置）
   - Q3 这条记录现在还算不算有效？（他自己判断）
   - Q4 下一步该做什么？（一句话）
3. 说得出答案就停表；说不出就记 `—` 并写 `notes`。四个问题都问完记 `seconds_to_all_four`。

**Mandate 轮**——同一批 issue，允许打开项目页上的面板：

1. 打开项目页（MOBL → `Mandate · project context debt`）
2. 同样四个问题，同样计时；`Copy pack` 与 `Fix list (.csv)` 允许用。
3. 记 `correct_*` 四列：与记录一致填 `y`，不一致填 `n`，判不了留空。

填完把 4 行发回给你，粘进 `pilot/scorecard.csv` 对应的行（**只填空格，不改已有行**）。

## 2. 出数（30 秒）

```bash
npm run pilot:report
```

- 打印 `INCOMPLETE` → 还差人/差次数，照提示补；报告里已经列出缺哪几格。
- 打印 `SUFFICIENT` → `docs/PILOT-REPORT.md` 里那张表可以直接贴进 Devpost 的 Impact 段，
  配图是 `pilot/pilot-delta.svg`（要放站点就 `cp` 到 `site/assets/`）。

## 3. 贴进提交稿的写法（样本够了再用）

> Five people who had never seen this project answered four questions — who approved this, where is the record,
> is it still valid, what happens next — twice: once with plain Jira, once with Mandate. Median time to all four
> answers went from **Xm Ys to Xm Ys**; the share who named the right approver went from **A% to B%**.
> The raw rows, including the two they got wrong with Mandate open, are in `pilot/scorecard.csv`.

**不要写"提升 X%"**：样本是五个人，中位数差就是全部结论；把它写成百分比会在评审眼里变成营销。

## 4. 常见坑

- 有人中途去翻 Slack：那一轮作废，重来（记 `notes: restarted`，不删行）。
- 有人第一次就答对，因为他本来就懂这个项目：记 `role: insider`，出数时单列，别混进中位数。
- 面板读不到数据（没装/没权限）：那一轮记 `notes: no panel`，**不要**用你的屏替他答。