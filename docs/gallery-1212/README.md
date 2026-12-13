# gallery 换图（12-12 定稿 + 12-13 补一张 agent 图）

前四张是 1440 宽、2 倍像素的线上截图，不是设计稿，也不是拼的图。
第五张是 12-13 在真机上截的 Rovo 对话（1280×960，1 倍像素），因为它只能这么截。

| # | 文件 | 说明（给评委看的一句话） |
| --- | --- | --- |
| 1 | `g2-receipt.png` | The receipt re-derives itself in your browser: hash, per-item debt, project totals — no request sent. |
| 2 | `g1-landing.png` | The claim and the panel it comes from: 25 work items, 29 scored, 28 flagged. |
| 3 | `g3-zero.png` | A receipt that proves nothing still verifies — the check is not a rubber stamp. |
| 4 | `g4-check-any-receipt.png` | Any receipt this engine wrote can be checked here, including one we never gave you. |
| 5 | `g5-rovo-agent.png` | Ask in Jira, get both clocks and a named owner: "changed 20 days ago · approved 1,703 days ago · Alana Grant re-confirms MOBL-57." |

顺序的理由：第一张就是"别信分数，自己重算"，评委三秒内知道这作品在证明什么；第二张交代来源；
第三张是自曝短板（0 分收据也照样验过），比自夸更能说明校验不是摆设；第四张说明这套东西对别人也成立；
第五张是唯一一张"人在 Jira 里问一句、产品作答"的画面，用来回答"这东西到底怎么被用"。

第五张可放可不放：放上去，Impact 那栏就从"没人用过"变成"在真站点里被问过一次"；但它是一张对话截图，
视觉上比前四张弱。若只放四张，把这张留在 `docs/gallery-1212/` 里，正文用一句话指路也行。

## 怎么换

Devpost 项目页 → Edit project → 删掉五张旧图 → 按上表顺序上传 → 保存。
第一张同时是列表缩略图。

## 一处已知的旧图

落地页里嵌的那张 Jira 面板截图是 12-09 的构建（`site/assets/jira-page.png`）。它没有写版本号，
也不含 32% 那行被修掉的矛盾的文字，所以不算自相矛盾；但它是旧构建的画面。若要换成当前构建，
只能由你登录 Jira 后在面板上截一张（1024 宽即可），替换该文件后我这边重跑 `npm run ci` 确认没有断言依赖它。