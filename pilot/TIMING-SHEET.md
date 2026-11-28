# 计时表 · 每任务一张（研究员只记录，不提示）

issue_key：____  participant：____  condition：baseline / mandate  order：____

| 事件 | 秒数（从"开始"起） |
|---|---|
| 找到授权人 seconds_to_owner | ____ |
| 找到依据页 seconds_to_record | ____ |
| 判断是否仍有效 seconds_to_validity | ____ |
| 四件事都说全 seconds_to_all_four | ____ |

- 四项正确（对照 ground-truth.csv，0/1）：owner __ record __ validity __ action __
- 信心 confidence_1_5：____
- 选择的下一步 escalation_choice：重申 / 关闭 / 调查 / 不确定
- 他主动说的第一句反对或疑问（逐字）：____

条件指令（逐字念，不解释）：
- baseline：「只用你平时的方式：Jira 搜索、Confluence 搜索、问同事也可以。请回答四件事：
  谁授权的、依据在哪份文档、那份文档最后什么时候改的、这份授权今天还算不算数。准备好了就开始，我会计时。」
- mandate：「现在用 Mandate 面板回答同样四件事。你可以点开任何链接，但不要另开 Confluence 搜索。
  准备好了就开始，我会计时。」

找不到就记"未找到"，不要替他打开页面。mandate 条件不允许外部搜索。