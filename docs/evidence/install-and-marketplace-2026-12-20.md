# 评委安装链接轮换 + Marketplace 状态（2026-12-20 / 21）

用途：证明评委点开的是「评委副本」的、当前有效的签名安装链接，且页面上的三要素与我们对外声称的一致；
同时记录 Marketplace listing 的当前状态与隐私 URL 更正动作。

## 1. 新安装链接（旧票已作废）

- app：`af8ffd49-a3a0-4a5f-90ef-6b42f95038d0`（评委副本，Mandate · Handover Pack for Jira）
- production 环境：`b8ead4e2-1c03-45e8-bedc-3f40b244e681`；Forge 主版本 2
- 生成：**2026-12-20**，开发者控制台 → 该 app → Distribution → `Generate new link` → 弹窗确认
  （原文：`Generating a new link will disable the current link. Users with the current link will no longer be able to install your app.`）
- 有效期：**控制台不公布到期时间**。失效条件只有两个：再次点 `Generate new link`（点了立即作废当前票），
  或该 production 版本被替换。→ 截止前**不要再点一次**。
- 生成后立即在浏览器打开新链接复核（见 §2），页面正常渲染，说明签名被服务端接受。

链接正文见 `submission/install-link.txt`（唯一权威副本）。本次会话中它的 sha 前缀为
`...install/af8ffd49-...?signature=AYABeEJ812Gm6...&product=jira`（长度 1442 字符）。

## 2. 三要素核验（浏览器打开新链接后的页面原文）

| 要素 | 页面原文 | 结论 |
|---|---|---|
| 应用名 | `Mandate · Handover Pack for Jira`（标题行） | 与提交材料一致 |
| 发布者 | `By gu yuezheng (Mandate)`；产品行 `For Jira` | 与开发者空间 `Mandate` 一致 |
| 权限 | `Permissions` 下恰三条：`View Jira issue data` / `Read work items via Teamwork Graph` / `Read Atlassian users via Teamwork Graph` | 全部为读取，**无任何写 scope** |

旁证：
- 页面另有 `This app is currently installed on at least one site or workspace`（副本已在真实站点装过）。
- AX 层可见第一个权限项的内部 id 为 `read:jira-work`，与 CLI 读到的三条只读 scope 对应
  （`read:jira-work` / `read:graph:issue:jira` / `read:graph:user:atlassian`，见 `forge-parity-2026-12-20.md`）。
- 截图：`docs/evidence/install-page-2026-12-20.png`（同一屏含应用名、发布者、权限三条）。

## 3. 主 app 为什么不能作为安装入口（控制台原文）

主 app `c3df8fe6-3626-4829-9025-47d55b1bde54` 的 Distribution 页：

```
This method is not available for apps currently listed on Marketplace.
Distribution status: Sharing with anyone
Installation link: No link available. Your app can only be installed from Marketplace, share the app listing instead.
Listing status: Marketplace listing — Link to public listing on Marketplace will appear when available.
```

即：主 app 已提交 Marketplace listing，Forge 不再给它生成安装链接。评委只能走副本，这不是偏好而是唯一路径。
`submission/install-link.txt` 里 2026-11-24 那张主 app 票因此**永久作废**，已在该文件里标注 VOID。

## 4. Marketplace 状态（读到的原文）

副本 app（`af8ffd49`）Distribution 页：

```
Distribution status: Sharing with anyone
Marketplace listing status: Not currently listed on Marketplace.
APP DETAILS — App owner: gu yuezheng · Company/Department: Mandate
Customer support contact: guyuezheng33@gmail.com
Privacy policy: https://telegra.ph/Privacy-Policy--Mandate-12-08-2
Terms of Service: https://github.com/guyuezheng33-ai/mandate-decision-debt
Stores personal data? No
Installation link: Jira (只勾 Jira)
Last deployed to production: Dec 16, 2026 07:27:36 UTC
```

注意：副本的 **app 级**隐私 URL 指的就是 12-08 的 telegra.ph 正确版本，不是 404 的 `-11-25`。

### 4.1 listing 审批状态与可见性（2026-12-21 浏览器实读，vendor 后台）

vendor 后台入口（控制台 Distribution 页「manage vendor account」链接给出）：
`https://marketplace.atlassian.com/manage/vendors/1070208535/addons`

Apps 表（表头 `Name / Visibility / Last updated`）：

```
Mandate — Authority Audit for Jira   SUBMITTED   2026-12-07
```

listing 管理页 `https://marketplace.atlassian.com/manage/apps/1796581168/versions` 顶部横幅原文：

```
This app is pending approval by Atlassian and cannot be edited
```

其中 `pending approval` 三个字就是链接，指向 `https://ecosystem.atlassian.net/browse/ECOHELP-192128`
（即后台自己给出的评审工单，与我们对外引用的工单号一致）。

Versions 表（3 条）：

| App version | Build | Version status | Released by | Released date |
|---|---|---|---|---|
| 6.19.0 | 6014010 | PRIVATE | gu yuezheng | 2026-12-06 |
| 6.14.0 | 6014000 | **PUBLIC** | Marketplace Hub [Atlassian] | 2026-12-01 |
| 6.13.0 | 6013000 | PRIVATE | gu yuezheng | 2026-12-01 |

页面另有 `Versions pending Marketplace approval` 与 `Rejected versions` 两张表，读取时均为
`Loading table`（抓取瞬间没有行数据），因此**不能声称"pending 表为空"**。

结论：**可见性 = SUBMITTED（已提交、待 Atlassian 审批），不可编辑**；已有一条 PUBLIC 版本
（6.14.0，由 Atlassian 侧 Marketplace Hub 发布）。这与控制台主 app Distribution 页的
`Listing status: Submitted` 一致。

### 4.2 listing 上实际声明的隐私 URL（重要更正）

listing 页 `https://marketplace.atlassian.com/apps/1796581168` 的 `Privacy policy` 区块给的是：

```
https://telegra.ph/Privacy-Policy--Mandate-11-23
```

**不是**我们此前记录的 `…-11-25`。2026-12-21 用浏览器在同一会话内分别打开两条链接核对：

| URL | 浏览器结果 | 内容 |
|---|---|---|
| `…-Privacy-Policy--Mandate-11-23` | 正常渲染 | 标题 `Privacy Policy — Mandate`，署名 gu yuezheng，`November 24, 2026`，正文含 `Last updated: 2026-11-24`、三条只读 scope、无外部服务、60 秒内存缓存、retention/contact 等完整段落 |
| `…-Privacy-Policy--Mandate-11-25` | `404  Page does not exist` | —— |

即：**listing 当前挂的是可正常打开的 11-23 版，不存在死链**。此前"listing 里是 404 的 11-25"
这一说法在本轮被推翻；`-11-25` 确实 404，但它已不在 listing 上。因此"更正死链"从**必须做**降级为
**可选优化**（把 listing 指到自有域名的 Pages 页），而 pending 期间该字段不可编辑。

同一次读取里，listing 页还显示 `Version 6.19.0 · for Jira Cloud`、`Release date Dec 7th 2026`、
`Get it now`、`Free app`、`works with Jira Cloud`、`TRUST SIGNALS · UNSUPPORTED`（未加入 Bug Bounty）。
注意 6.19.0 是 **Marketplace 版本号**，与本仓库的 Forge 构建标签 `6.37.0` 不是同一套编号，不要混引。
匿名 `curl` 该 listing URL 得到 HTTP 200，但响应只是 SSR 骨架（内容由客户端 JS 渲染），所以
**匿名公众可见性本轮无法从 curl 证实**，只记录"vendor 登录态下可正常渲染"。

## 5. ECOHELP-192128 工单：当前账号无权访问，回帖未提交

提交位置本应是 `https://ecosystem.atlassian.net/browse/ECOHELP-192128` 底部评论框 → `Add comment`。
2026-12-21 实测**不可提交**，现象如下（不伪造成功）：

- 页面主体：`We can't show this space` / `You don't have permission to view this space, or it may not exist.`
  另有 `Ask for access` 按钮。
- 同源 REST 自查（页面内 `fetch`）：`/rest/api/3/myself` → **200**，返回
  `accountId 712020:9b024745-5dbc-43d3-8abb-191fc6ea4527`、`emailAddress guyuezheng33@gmail.com`
  （说明登录态有效，不是掉登录）。
- `/rest/api/3/issue/ECOHELP-192128` → **404**，原文
  `Issue does not exist or you do not have permission to see it.`

即：账号正常登录，但该工单对 partner 侧不可见（属 Atlassian 内部/受限空间）。**评论框根本不存在，
所以无法"直接提交"**。由于 §4.2 已证明 listing 上没有死链，本轮不把它当成阻塞项。

若之后仍想把 listing 的隐私 URL 换成自有 Pages 地址，成品英文文本如下（改自原稿，去掉了已被推翻的
"当前是 404 死链"前提），可粘到任一可用渠道：

```
Privacy policy URL for listing 1796581168 (Mandate)

We would like the privacy policy link on our Marketplace listing to point at
our own domain instead of the telegra.ph mirror:

  https://guyuezheng33-ai.github.io/mandate-decision-debt/privacy.html

The policy content is unchanged; the telegra.ph page currently on the listing
(https://telegra.ph/Privacy-Policy--Mandate-11-23) is the same policy and still
resolves, so this is a consolidation request, not a broken-link fix. A mirror
of the same text remains at
https://telegra.ph/Privacy-Policy--Mandate-12-08-2 if a telegra.ph domain is
required.

The listing is currently pending approval and the field is read-only to us,
which is why we cannot change it ourselves.

Thanks — Mandate (Forge app af8ffd49 / listing 1796581168)
```

可用渠道（本账号可尝试，均未在本文档中执行）：Marketplace partner support 表单
`https://support.atlassian.com/`（选 Marketplace / Partner 类目），或 vendor 后台内的联系入口。

## 6. 已同步的材料（旧票 → 新票）

`submission/install-link.txt`、`README.md`、`site/index.html`（按钮 href，`&` 已转义为 `&amp;`）、
`07_Devpost提交稿.md`（Try it out 行 + §11）、`08_线上追加段_粘贴用.md`（§A 第 6 行）。
除本文档为留档而写出旧票前缀外，全仓 grep 旧签名前缀
（`AYABeMta1hVs6aYPx0ozRSshB9`、`AYABeCFdALJj9RXm0z7mQ3EnLq8`）在引用位置 **0 命中**。

## 8. 2026-12-21 复验记录

设备恢复在线后重跑，全部通过：

- `node tools/submission-check.js` → `submission check READY · 通过 15/15 · 待填 0 · 失败 0`，其中
  `PASS installLink  Try it out 指向公开说明页，无已知死链`。
- `node verify.js` → `total 470/470 => PASS`。
- 浏览器重新打开新签名链接：页面渲染出 `Mandate · Handover Pack for Jira`、
  `By gu yuezheng (Mandate)`、`For Jira`、`Get app`，`Permissions` 仍恰三条
  （`View Jira issue data` / `Read work items via Teamwork Graph` / `Read Atlassian users via Teamwork Graph`），
  AX 层第一条内部 id 仍为 `read:jira-work`；另有 `This app is currently installed on at least one site or workspace`。
  即轮换后的票在 12-21 仍然有效，未被任何后续动作作废。


## 7. 教训（写给后续操作者）

轮换签名会让旧票**立即失效**。所以顺序必须是：先生成 → 立即写进所有材料 → 立即 push →
再确认公开站点按钮可用。本次在生成后遇到设备离线，公开站点上出现过一段旧票死链窗口，
恢复后第一时间替换并复跑闸门（`submission-check` installLink PASS，`verify.js` 470/470）。

## 7.1 公开站点死链窗口何时真正关闭（2026-12-21 实测）

Pages 走 `.github/workflows/pages.yml`，只在 push 触及 `site/**` 时部署，且历史上多次出现
`deploy-pages` 竞态重试。所以"push 成功"≠"站点已换票"。本次实测的时间线：

| 时刻（本地 UTC+8） | 事实 |
|---|---|
| 08:5x 提交 `5812f46` 并 push | git 远端已有新签名 |
| push 后立即 curl 站点 | 线上按钮仍是旧票 `AYABeMta1hVs…`（`Last-Modified: Sun, 20 Dec 2026 13:01:41 GMT`）——死链窗口仍在 |
| 等 `pages` 工作流跑完（`conclusion=success`，head `5812f46`） | 线上 `index.html` 按钮变为 `…signature=AYABeEJ812Gm6%2BjIHwN…`，与 `submission/install-link.txt` 一致 |

结论：**判断公开站点是否已换票，必须看 Actions 里 pages run 的 conclusion + 再 curl 一次签名前缀**，
不能只看 commit。

同轮 `node tools/site-links.js` 报 7 条 `DEAD`，全部指向 `github.com/.../blob/...`，原因为本机网络：
同一时刻 `curl` 这三条也是 `000`（21 秒超时），而 `raw.githubusercontent.com` 与 `api.github.com` 正常、
`git push` 正常。属**网络不可达**而非链接失效，不据此改站点。

