# 陌生站点：四份匿名跑批

这份文件只回答一个问题：**换一个我们不拥有的 Jira，这个引擎会怎么做。**

答案不是"也能找出很多债"，而是"能不能判就判，判不了就说判不了"。四份 run 全部匿名（没有 token、没有租户授权）、全部指向别人的站点，结果一律是 **0 条 finding**。这不是产品失败，是边界在起作用——所以这张表同时是**反面证据**：它证明引擎不会为了好看而把"读不到"写成"缺失"。

<!-- third-party:begin -->

| project | host | Jira | items | scored | findings invented |
|---|---|---|---|---|---|
| KAFKA | `issues.apache.org` | Data Center | 30 | 0 | 0 |
| SPARK | `issues.apache.org` | Data Center | 30 | 0 | 0 |
| CONF | `jira.atlassian.com` | Cloud | 30 | 0 | 0 |
| JENKINS | `issues.jenkins.io` | Data Center | 30 | 0 | 0 |

**4 projects · 3 Jira deployments · 120 items · 0 scored · 0 findings invented.**

<!-- third-party:end -->

## 怎么复跑

```bash
# 任何一个公开只读的 Jira 站点，不需要 token
JIRA_BASE=https://issues.apache.org/jira PROJECT=SPARK LIMIT=30 \
  OUT=runs/thirdparty-spark-30.json node scripts/real-audit.js

# 表是否与归档 run 一致（漂移即退出 1）
node tools/third-party-table.js --check
```

四份归档：`runs/real-audit-kafka-30.json`、`runs/thirdparty-spark-30.json`、`runs/thirdparty-conf-30.json`、`runs/thirdparty-jenkins-30.json`。

## 为什么全是 0 分，而且这不算矛盾

引擎要判一条工单，需要一条**能读到的授权记录**：要么是 Jira issue 里带 `MANDATE` 头的关联记录（`approved: 2022-03-26` / `owner: …`），要么是 Jira 运行时经 Graph 读到的合作页面元数据。

公开项目里这两样都不存在：issue 上挂的是 GitHub PR、Bamboo 构建页、内部站点的关联工单，没有任何一条写着"谁在什么时候批准了什么"。引擎能看见这些链接，但不会把 PR 链接当成授权记录——那正是把噪声当证据的开始。

所以四份 run 的 120 条全部 `NO SCORE · UNKNOWN`，理由是"没有可读的记录"，而不是"这条工单有问题"。

## 这份证据不能证明什么

- **不是影响证据**：没有真人用它，也没有采纳率、节省时间的数字。它只证明行为在不同部署上一致。
- **不是抽样**：样本是每个项目"按创建时间最新的 30 条"，不是随机抽样，不能读成"公开项目里 X% 缺记录"。
- **不是客户**：四个项目都与本项目无关，没有人授权我们读取。

能证明的是另外三件更窄的事：

1. 同一套规则在 **Jira Cloud 与 Data Center** 两种 REST 面（`/rest/api/3/search/jql` 与 `/rest/api/2/search`）上跑出同样结论；
2. 没有 token 时它不会假装自己是授权用户，产物显式标 `anonymous`；
3. 120 条里 **0 条编造 finding**——这个数字是可以用 `node tools/third-party-table.js --check` 随时复算的。