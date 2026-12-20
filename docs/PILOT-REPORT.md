# Pilot report

> **状态（2026-12-20 定稿）：N/A — 未开展真人试点。** 本文件是空表生成物，不含任何观测；
> 提交材料不引用其中的任何内容，也不存在"0/20"这种可被误读为已测量的口径。

> 由 `npm run pilot:report` 生成，不要手改。数据源：`pilot/scorecard.csv`。
> 判定门槛写在代码里：3 位参与者、每个条件 3 次测时。

**Status: INCOMPLETE** — 还不能引用任何数字。缺什么见下。

# Pilot: what five people did, timed

**INCOMPLETE — do not quote a number yet.**

- missing: baseline: 0/3 filled sessions
- missing: mandate: 0/3 filled sessions

| Question | Without Mandate | With Mandate | Difference |
|---|---|---|---|
| Who signs it | — | — | — |
| Where the record is | — | — | — |
| Is it still valid | — | — | — |
| All four answers | — | — | — |
| Confidence (1-5) | — | — | — |
| Got the signer right | — | — | — |
| Found the record | — | — | — |
| Judged validity right | — | — | — |
| Chose the right action | — | — | — |

Sessions: 0 baseline · 0 with Mandate · 5 participants. Difference is `mandate − baseline`; negative seconds means faster.


## How it was run

- 同一个人、同一台机器、同一批 issue：先做 baseline（只用 Jira 原生界面），再做 mandate（打开面板），顺序按 `scorecard.csv` 的 `order` 列交叉，避免学习效应只落在一边。
- 每个条件四个问题：谁签的字、记录在哪、这条还算不算有效、下一步该做什么。
- 计时以"问完问题"到"说得出答案"为止，用秒表，四舍五入到秒。
- 答对与否只看事实，不看态度：签字人是否与记录一致、是否找到那条记录、是否判对过期与否、是否选了与判决一致的动作。
- 协议与同意书：`pilot/TIMING-SHEET.md`、`pilot/CONSENT.md`。原始行不可改，只允许追加。

## Chart

![pilot delta](pilot-delta.svg)

（SVG 源文件在 `pilot/pilot-delta.svg`；站点若要引用，先 `cp` 到 `site/assets/` 再改路径。）

## What they said

# 可引用原话 · 最多 3 条（每条须本人确认措辞 + 同意）

> 规则：consent 必须为 yes 才可进入提交材料；反悔直接删，不替换成研究者写的话。
> 不写公司名/真名；署名=角色+团队规模。N=5 不写百分比/p 值。

## Q1
- quote: ""
- speaker_role: ""
- consent: no
- confirmed_wording: no
- used_in: video / devpost / qa

## Q2
- quote: ""
- speaker_role: ""
- consent: no
- confirmed_wording: no
- used_in: video / devpost / qa

## Q3
- quote: ""
- speaker_role: ""
- consent: no
- confirmed_wording: no
- used_in: video / devpost / qa


## What this does not prove

- 五个人不是市场。它证明的是"这四问能在几十秒内被答出来"，不是"所有团队都会买"。
- 计时实验有主场优势：操作者知道这个工具。缓解办法是让每个参与者在两个条件下都先冷读一遍 issue。
- 样本在 3–5 人区间时，中位数比均值稳，但仍会被一个人拉偏；报告只给中位数，不给"提升 X%"。
