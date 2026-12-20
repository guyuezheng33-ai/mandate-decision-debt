# Forge 主 app 与评委副本构建一致性复核（2026-12-20）

用途：回答"评委装到的副本，和我们对外声称的生产构建，是不是同一份代码"。
所有数字都是本机 2026-12-20T12:53Z 前后用 Forge CLI 16.1.0 直接读回，不是抄文档。

- 主 app：`c3df8fe6-3626-4829-9025-47d55b1bde54`
- 评委副本：`af8ffd49-a3a0-4a5f-90ef-6b42f95038d0`
- CLI 登录身份：`guyuezheng33@gmail.com`（`forge whoami`）
- CLI 路径：`C:\Temp\forge16\forge.cmd`（版本 16.1.0）

## 1. 结论

**一致。** 两者是同一份源码树在同一天连续两次 `forge deploy -e production` 的产物：
生产部署时间相差 **77 秒**，归一化后的部署详情 **420 行逐行相同**，唯一差异是 Forge 自己的主版本编号
（主 app `6` / 副本 `2`）与图标 CDN 路径里的 app/env id。

## 2. 部署时间与版本

| 项 | 主 app `c3df8fe6` | 评委副本 `af8ffd49` |
|---|---|---|
| production 环境 id | `696b5366-aa30-42fd-8cd6-1f4b2e7c8383` | `b8ead4e2-1c03-45e8-bedc-3f40b244e681` |
| production 最后部署 | **2026-12-16T07:26:40.999Z** | **2026-12-16T07:27:57.636Z** |
| Forge 主版本号 | 6（该主版本首发 2026-11-23T16:07:45.418Z） | 2（该主版本首发 2026-12-09T12:10:34.064Z） |
| scopes 数 | 3 | 3 |
| functions 数 | 4 | 4 |
| services / remotes / connect keys | 0 / 0 / 0 | 0 / 0 / 0 |
| modules | issuePanel 1 · projectPage 1 · action 3 · rovo:agent 1 · rovo:mcp 1 | 同左 |

命令：`forge environments list`、`forge version list -e production`、`forge version details -v <major> -e production --non-interactive`。

**版本号口径**：Forge 只对外给"主版本号"（主 app 6、副本 2），**没有** `6.37.0` 这种编号。
`6.37.0` 是本仓库自己的构建标签，指"2026-12-16T07:26Z 那一次部署的树"；仓库里已不存在 `6.48.0`
（2026-12-18 起全仓清除，本次 `grep 6.48.0` 为 0 命中）。对外只用一个标签 `6.37.0`，并在
`docs/JUDGE-PACKET.md` 与本文里写明它对应哪次部署。

## 3. 部署内容比对（归一化）

同一命令对两个 app 各跑一次，去掉三类必然不同的内容后逐行比对：

- 图标 CDN 路径（含 app id / env id）：`icon.cdn.prod.atlassian-dev.net/<appId>/<envId>/...`
- `deployment date` 行（该行是**主版本首发**日期：主 app 11-23、副本 12-09，必然不同；环境最后部署以 `environments list` 为准）
- CLI 抬头 `App [6]` / `App [2]` 与升级提示

结果：两边各 **420 行**，`Compare-Object` **仅 2 行差异**，就是 `App [6]` 与 `App [2]` 这一行。
functions 与 modules 明细完全一致，例如：

```
functions
- [mandate-resolver]        runtime: nodejs22.x  handler: index.handler
- [mandate-act-provenance]  runtime: nodejs22.x  handler: agent/handlers.getIssueProvenance
- [mandate-act-project]     runtime: nodejs22.x  handler: agent/handlers.listContextDebt
- [mandate-act-drift]       runtime: nodejs22.x  handler: agent/handlers.traceDrift
modules
jira:issuePanel  [mandate-issue-panel]   resolver: mandate-resolver   resource: main
jira:projectPage [mandate-project-page]  resolver: mandate-resolver   resource: main
action ×3 · rovo:agent ×1 · rovo:mcp ×1
scopes: read:graph:issue:jira, read:graph:user:atlassian, read:jira-work
```

## 4. 源码指纹（评审可自行复算）

| 指纹 | 值 |
|---|---|
| HEAD | `905cee5`（首次复核时）→ `7e136fe`（当日复验时；`HEAD:src` 两次相同） |
| `git rev-parse HEAD:src` | `96b1a6e862c69212882c0a44339405a9576dac2d` |
| `git rev-parse HEAD:manifest.yml` | `632771f090f492a5abda79151bc7f38be91abdca` |
| 工作区 `manifest.yml` SHA-256 | `D9D402861C0EB9BCFE6F4D7E3FA0F39AC96EC49DE1DAEB7A4EA2B823D41AC9D2` |
| 最后一次 `src/` 提交 | `1f1e421` 2026-12-16T14:42:06+08:00（早于 15:26 的部署） |
| 部署后唯一进 app 目录的改动 | `3d1053e` 2026-12-16T16:48:52+08:00，只给 `package.json` 加本地脚本 `site:live`（不参与运行时） |

即：**部署之后 `src/` 与 `manifest.yml` 一字未改**，所以 `HEAD:src` 就是两个 app 上跑的那份代码的指纹。
复查副本时临时把 `manifest.yml` 的 app id 换成副本 id，命令结束后按字节写回，
SHA-256 与改前相同（`D9D40286…`），工作区没有残留改动。

## 5. 取不到的东西（不影响评委复现）

- **服务端构建产物的哈希**：Forge CLI 16.1.0 不暴露服务器侧 bundle 摘要，只能读到模块/函数/scope 结构。
  要取需要开发者控制台的构建产物下载，属 owner 账号动作。
- **单次部署的 minor 版本号**：CLI 只报主版本；`6.37.0` 是本仓库标签，不是 Atlassian 编号。
- **图标资源哈希**：每个 app/env 的图标 URL 不同（同一张 `assets/icon-48.png` 上传后各自成址），
  属预期差异，已在比对中剔除。

上述缺项影响的是"能不能拿到一份字节级证明"，不影响"两个 app 的行为是否同一份代码"这个结论：
时间差 77 秒 + 归一化详情逐行相同 + 部署后 `src/` 零改动，三者合起来足以复现判断。

## 6. 复跑方式

```powershell
$env:PATH="C:\Temp\nodejs-new\node-v24.24.0-win-x64;$env:PATH"
cd 'D:\桌面\Codegeist 2026\decision-debt'
& C:\Temp\forge16\forge.cmd environments list
& C:\Temp\forge16\forge.cmd version list -e production
& C:\Temp\forge16\forge.cmd version details -v 6 -e production --non-interactive
# 副本：把 manifest.yml 的 c3df8fe6… 换成 af8ffd49… 后重跑，结束务必还原
```

若 12-20 之后又改过 `src/`，上述结论失效，必须重跑 `tools/deploy-judge-copy.ps1` 并复核本文件。

## 7. 当日二次复验（2026-12-20T13:0xZ，提交 `7e136fe`）

同一天晚些时候用同一 CLI 重跑一次，读回值与 §2 完全一致，无漂移：

- `forge environments list`：主 app production 最后部署仍是 `2026-12-16T07:26:40.999Z`，
  副本 production 仍是 `2026-12-16T07:27:57.636Z`（相差 77 s）。
- `forge version details -v 6` / `-v 2`：两份各 **428 行**，去掉图标 CDN、`deployment date`、`App [n]`、
  CLI 升级提示与空行后各 **419 行**，`Compare-Object` 差异 **0 行**（上一轮把 `App [6]/[2]` 那行也算进去，
  故当时报 2 行）。
- **口径校正**：`version details` 里的 `deployment date` 是**该主版本首发时间**
  （主 app `2026-11-23T16:07:45.418Z`、副本 `2026-12-09T12:10:34.064Z`），不是最后一次部署；
  "最后一次部署"只能从 `forge environments list` 读。两个数字容易混，本文以 environments 为准。
- 源码：HEAD 已推进到 `7e136fe`（本轮 docs/site 改动），但 `git rev-parse HEAD:src` 仍是
  `96b1a6e862c69212882c0a44339405a9576dac2d`、`HEAD:manifest.yml` 仍是
  `632771f090f492a5abda79151bc7f38be91abdca`——即部署的代码树与 12-16 那条结论同一份。
- 切 id 复验后 `manifest.yml` 按字节还原，SHA-256 仍为 `D9D402861C0EB9BCFE6F4D7E3FA0F39AC96EC49DE1DAEB7A4EA2B823D41AC9D2`，
  `git status manifest.yml` 为空。

仍然取不到的：服务端 bundle 哈希、单次部署 minor 号、图标资源哈希（见 §5）。
