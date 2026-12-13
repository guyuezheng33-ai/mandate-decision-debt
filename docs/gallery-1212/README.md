# gallery 换图（12-12 定稿 + 12-13 补 agent 图 + 12-13 晚补并排图与缩略图）

前四张是 1440 宽、2 倍像素的线上截图，不是设计稿，也不是拼的图。
第五张是 12-13 在真机上截的 Rovo 对话（1280×960，1 倍像素），因为它只能这么截。
`thumb-side-by-side.png` 是 12-13 当天两张真机截图的并排合成图（1200×630），专门当列表缩略图。

| # | 文件 | 说明（给评委看的一句话） |
| --- | --- | --- |
| 0 | `thumb-side-by-side.png` | **列表缩略图**：Nothing on the left is broken. That is the problem. 左边 Jira 自己的 All work，右边同一批数据被 Mandate 读出来。 |
| 1 | `g2-receipt.png` | The receipt re-derives itself in your browser: hash, per-item debt, project totals — no request sent. |
| 2 | `g1-landing.png` | The claim and the panel it comes from: 25 work items, 29 scored, 28 flagged. |
| 3 | `g3-zero.png` | A receipt that proves nothing still verifies — the check is not a rubber stamp. |
| 4 | `g4-check-any-receipt.png` | Any receipt this engine wrote can be checked here, including one we never gave you. |
| 5 | `g5-rovo-agent.png` | Ask in Jira, get both clocks and a named owner: "changed 20 days ago · approved 1,703 days ago · Alana Grant re-confirms MOBL-57." |

顺序的理由：缩略图先给冲突感（左边正常、右边没记录），点进来第一张就是"别信分数，自己重算"；
第二张交代来源；第三张是自曝短板（0 分收据也照样验过），比自夸更能说明校验不是摆设；
第四张说明这套东西对别人也成立；第五张是唯一一张"人在 Jira 里问一句、产品作答"的画面。

第五张可放可不放：放上去，Impact 那栏就从"没人用过"变成"在真站点里被问过一次"；但它是一张对话截图，
视觉上比前四张弱。若只放四张，把这张留在 `docs/gallery-1212/` 里，正文用一句话指路也行。

## 怎么换

Devpost 项目页 → Edit project → 删掉旧图 → 按上表顺序上传（缩略图用 `thumb-side-by-side.png`）→ 保存。

## 落地页首屏图已换（12-13 晚）

`site/assets/jira-page.png` 已由 12-09 旧构建换成 **12-13 当天**的真机整屏裁切（980×785）：
判决带 `NO CALL 4/8 scored`、四栏计数 0/1/3/4、八行判定、release sheet `3 of 9 checked`、
页脚 `8 of 25 requested scanned` 全在同一张图里。同一批素材还产出
`site/assets/gap-left.png`（Jira 自己的 All work，50 of 53 全有经办人）与
`site/assets/gap-right.png`（同一项目在 Mandate 里，28/30 无审批记录）。

三张图都来自同一租户、同一天，页面图注写明了这一点，没有再拿旧图冒充新构建。