# 政策链接匿名可访问性复核（2026-12-20）

用途：评审在无登录、无 cookie、干净会话下点开隐私/安全政策，能不能直接看到内容。
两条链接是本提交与 Marketplace listing 唯一对外引用的政策页。

## 1. 结论

**对读者可用，对本仓工具不可用，因此已迁移。** 两条 telegra.ph 页在浏览器路径各连续 3 次匿名 GET 全部
`200`，无跳转、无登录墙、不依赖 JS，标题与正文小节稳定；但本仓的链接闸门（Node `https`）对 telegra.ph
**在 TLS 层被拦**：三次尝试都是 5 秒无响应后 `socket hang up`，换 Chrome UA、加 `Accept` 头同样如此。
一个永远打红的闸门会让人以为政策挂了，所以把主链接搬到本仓 GitHub Pages（`site/privacy.html`、
`site/security.html`），telegra.ph 保留为镜像。

## 2. 第一条：隐私政策

- 请求 URL：`https://telegra.ph/Privacy-Policy--Mandate-12-08-2`
- 最终 URL：同请求 URL（`url_effective` 无变化，说明没有 302）
- HTTP 状态：`200`（3/3 次）
- 页面标题：`Privacy Policy — Mandate – Telegraph`
- 响应体：11,570 B，单次 0.77–0.83 s
- 页面 SHA-256：`D484F296E207405CAB8B29A3FB16A796692F93D9D57EAD203E46402C39082EAA`
- 正文小节（12 个，按页面顺序）：What the app reads · Where the data goes · Storage and retention ·
  Logs · Third parties, analytics and advertising · Automated processing and AI · Security ·
  Roles, control and deletion · Data residency · Children · Changes to this policy · Contact
- 关键内容摘要：只读 scope 读 Jira 条目字段；数据不出 Atlassian；不落库、无备份，渲染结束即丢弃；
  无第三方 SDK / 分析 / 广告；判定由确定性规则得出，运行时不调外部模型；卸载即断访问；
  联系邮箱 `guyuezheng33@gmail.com`；标注 `Last updated: 8 December 2026`。

## 3. 第二条：安全政策

- 请求 URL：`https://telegra.ph/Security-Policy--Mandate-12-08`
- 最终 URL：同请求 URL（无跳转）
- HTTP 状态：`200`（3/3 次）
- 页面标题：`Security Policy — Mandate – Telegraph`
- 响应体：10,404 B，单次 0.67–0.83 s
- 页面 SHA-256：`B3FC211F98CFD4050C22F0477A8ED1469984A167B8AA282C592335D598A7A458`
- 正文小节（9 个）：Scope · How the app is built · Reporting a vulnerability · What to expect ·
  Supported versions · Dependency and release practice · Incident notification · Data handling · Contact
- 关键内容摘要：范围覆盖 Forge 函数与浏览器 UI；只读、无第三方 SDK、流量由 Atlassian 加密；
  漏洞报告走邮箱并在 5 个工作日内确认；只支持最新 Marketplace 版本；依赖在 CI 审计、
  经 Forge 流水线部署到 production；事件按 Atlassian Marketplace 安全事件指引通报。

## 4. 两条独立路径

| 路径 | 隐私页 | 安全页 |
|---|---|---|
| `curl.exe -L`（全新进程、无 cookie、Chrome UA，各 3 次） | 200 / 标题一致 / 11,570 B | 200 / 标题一致 / 10,404 B |
| 服务端抓取（另一出口、缓存优先） | 200 / 标题一致 / 正文小节一致 | 200 / 标题一致 / 正文小节一致 |

两条路径读到的标题和小节名逐一相同，不存在"某条路径被挡"的情况。

## 5. 顺带核到的旧链接（不进提交材料）

| URL | 状态 | 处理 |
|---|---|---|
| `https://telegra.ph/Privacy-Policy--Mandate-11-23` | 200（旧版） | 已在 `marketplace/privacy-policy.md` 标 Superseded |
| `https://telegra.ph/Terms-of-Service--Mandate-11-23` | 200 | 保留为条款；冲突处以 12-08 两页为准 |
| `https://telegra.ph/Privacy-Policy--Mandate-11-25` | **404** | 已不在任何材料中引用；若 Marketplace listing 详情页仍声明此 URL，需 owner 改（见下） |
| `https://telegra.ph/Install-Mandate-on-Jira-11-23` | 200，但页内按钮已失效 | 安装入口改用副本签名链接，不引用此页 |

## 6. 唯一遗留风险（owner 账号动作）

`docs/STATUS.md` 记录：listing 详情里声明的隐私 URL 曾是 `…-11-25`（现 404），而 listing 详情字段在
pending 审核期间是只读的。若控制台里仍是这个 404 地址，Atlassian 审核员点开就是死链——这不是我们
这边能改的。动作：到开发者控制台看 Privacy policy 字段，若仍是 11-25，按 `ECOHELP-192128` 工单
回复一条更正请求（工单里已有历史沟通），或等审核退回后改成
`https://telegra.ph/Privacy-Policy--Mandate-12-08-2`。

## 7. 迁移（已于 2026-12-20 执行）

原因：不是页面失效，而是**本仓校验客户端访问不到**——`tools/site-links.js` 用 Node `https`，对 telegra.ph
一律超时后断连（UA 无关），闸门会长期红。评委用浏览器没问题，但材料里留一条自家工具都验不了的链接，
在提交前是纯风险。

落地动作：

1. 新增 `site/privacy.html`、`site/security.html`，正文逐节照抄 12-08 两页（含 `Last updated`、
   app key、联系邮箱），页内注明"这里是主副本，telegra.ph 是镜像，冲突以本页为准"。
2. `site/index.html` 页脚 Privacy / Security 改为相对链接 `./privacy.html`、`./security.html`。
3. 对外引用改主链接：`07` §11、`marketplace/listing.md`、`marketplace/privacy-policy.md`；
   telegra.ph 保留为镜像并写明。
4. push 后等 GitHub Pages 重建，用 `npm run links` 复核：新页应为 200，telegra.ph 不再被扫描。

telegra.ph 两页本身不改、不删——Marketplace listing 若已声明它，审核仍然打得开。

## 8. push 之后的 Pages 实测（2026-12-20T13:0xZ，提交 `7e136fe`）

| 目标 | 路径 A：`curl.exe`（新进程、无 cookie、无登录） | 路径 B：`raw.githubusercontent.com` 同一文件 |
|---|---|---|
| `…/mandate-decision-debt/privacy.html` | `200`，`url_effective` 不变（无 302），5,018 B，0.97 s，`<title>` = `Privacy Policy — Mandate`，`<h1>` 同 | `200`，5,018 B |
| `…/mandate-decision-debt/security.html` | `200`，无 302，3,845 B，0.84 s，`<title>` = `Security Policy — Mandate`，`<h1>` 同 | `200`，3,845 B |

- 正文章节数（本地文件同上 Pages 内容）：隐私 **12 个 `<h2>`**、安全 **9 个 `<h2>`**，与 telegra.ph 12-08 两页逐节同名。
- 站内闸门：`node tools/site-links.js` → `28 checked … all 200`（页脚已改相对路径，不再扫 telegra.ph）。
- 镜像仍可用：telegra.ph 两页 `curl.exe` 各 `200`、无跳转，标题仍带 `– Telegraph` 后缀、体积 11,570 B / 10,404 B。

结论：**主链接与镜像双通**。主席面（Devpost 文本、listing、README、站点页脚）引用 Pages 主链接，
telegra.ph 只作镜像留在证据里。
