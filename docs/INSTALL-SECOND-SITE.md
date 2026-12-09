# A4 · 第二站点安装实测记录

> 状态：**已完成（2026-12-01 实测）**。在第二个干净 Jira Cloud 站点真实安装 production 包并打开 issue，面板出真实收据。
> 目的：一个站点可以是巧合，两个卫生状况不同的站点才是模式（见 `IMPACT.md` §6）。

## 回填字段（2026-12-01 实测）

| 字段 | 记录 |
|---|---|
| 站点 URL | `https://guyuezheng33.atlassian.net`（第二个干净站点；区别于第一站点 `one-atlas-ngpq.atlassian.net`） |
| 安装日期 | 2026-12-01 |
| Forge / 应用版本 | production 环境 `696b5366-aa30-42fd-8cd6-1f4b2e7c8383`（appVersion 6）；站点安装版本 6，状态 Up-to-date；安装 ID `fc14b879-762a-4297-aa7e-84958b240da3` |
| 打开的工作项 issue key | `KAN-1`（`https://guyuezheng33.atlassian.net/browse/KAN-1`） |
| 授权人 owner | 未分配；报告人 gu yuezheng（`guyuezheng33@gmail.com`） |
| 依据页 record | 无关联依据记录（NO RECORD）——面板判为「无记录」，0 份授权记录 |
| 最后修改日期 | —（无记录，不编日期） |
| Still valid | 无记录 |
| 面板截图文件名 | `submission/gallery/05-second-site-kan1.png`（仓库外 gallery 目录）；仓库内同字节副本 `preview/real-panel-kan1-second-site.png`（sha256 `cb7df517…b775f8`，2026-12-05 入库） |
| 录屏 / 对话记录链接 | 未录屏；本记录与截图即实测证据 |

## 收据事实（KAN-1，第二站点 live 渲染）

- 判决：**无记录（NO RECORD）**；0 份授权记录；关注。
- 授权人：没有授权人记录；最后修改：—；记录在：没有关联的依据记录；今天仍有效：无记录。
- 6 条判据：没有任何授权记录；缺少证据本身就是结论。
- 覆盖 **1/3** · 来源 `rest`；视角「交付」；面板提供「重新计算」与语言切换（EN）。
- 口径：新站点无历史决策记录，缺记录即结论，未把 unknown 说成健康，未编日期或百分比。

## 验收（回填后工程复跑核对）

1. `node tools/install-link-probe.js`：README 首屏是副本 app 的签名 `console/install` 链接（appId + signature + product=jira 三样齐），且不再指向旧的 telegra.ph 说明页。
2. 第二站点打开任意 issue，Mandate 面板出现真实收据（四格事实齐全；不可知条目按 `NO SCORE` 呈现，不编日期）。——**已核对**：KAN-1 面板四格齐全（授权人 / 最后修改 / 记录在 / 今天仍有效），缺记录按无记录呈现。
3. 收据事实与第二站点页面历史 / Jira 时间线可回查，不引用第一站点 `one-atlas-ngpq` 的截图或数字。——**已核对**：截图 URL 为 `guyuezheng33.atlassian.net/browse/KAN-1`，未复用第一站点截图或数字。

## 反例（做了按 sourceHonesty 红线处理）

- `curl 200` 或探针 PASS 不等于第二站点装成功；必须有第二站点面板实拍。
- 不把第一站点截图复用到第二站点条目下。
- 不放点不开的 Try it out 链接；链接失效先在 Console Distribution 重生成签名安装链接。
