# MCP 现网调用 · 抓包 SOP（已完成，留作复验流程）

> **2026-12-19 已完成：** 官方 `@modelcontextprotocol/inspector` 已对三个只读工具完成真实客户端调用，三次均为 200 且 `source: "rest"`；原始请求/响应存于 `runs/mcp-live-2026-12-19.json`，说明见 `docs/mcp-examples.md` 的 `Client check (2026-12-19, production app)`。两个站点的 Expose tools 均已 Enabled。下文是后续复验流程，不要再把“待开关、待抓包”写成当前状态，也不要重复制造一份替代证据。

复验目标：确认三个只读工具仍返回真实生产响应，并保持 `docs/mcp-examples.md`、原始抓包与提交文案一致。
这是 Best MCP 赛道上把"代码级声明"变成"评委可自己复现的事实"的关键动作；站点开关与客户端授权必须由
站点管理员/账号持有人完成。

**不接受什么当证据**（写了就别做）：工具列表的截图、`curl` 打某个 REST 地址、别处抄来的响应、
"我试过能用"的口述。只接受**一次真实客户端调用产生的请求与响应原文**。

---

## 1. 先确认模块在 manifest 里（30 秒，不用登录）

```powershell
cd D:\桌面\Codegeist 2026\decision-debt
Select-String -Path manifest.yml -Pattern 'rovo:mcp|mandate-mcp|get-issue-provenance|list-context-debt|trace-drift'
```

应当看到：`rovo:mcp:` → `- key: mandate-mcp` → 三个工具 key。app id 是
`c3df8fe6-3626-4829-9025-47d55b1bde54`（主 app）。若这一项缺失，后面的步骤全部无意义。

## 2. 打开"允许外部客户端"的开关（这一步可能卡住）

Atlassian 侧把"让外部 MCP 客户端读 app 的工具"做成租户级设置，位置随版本变；按官方
"MCP connections / Expose tools" 文档找，不要按本文档猜菜单名。**找不到就停在这里，记 BLOCK**：

```text
mcp:capture  BLOCK  tenant 未提供 external client 开关（日期 · 站点 · 截图路径）
```

不编路径、不写给不存在的菜单编号——这类"看起来做完了"的记录比没做更糟。

## 3. 配一个客户端并调用三个工具

客户端形式各家不同，两种常见写法（以你的客户端文档为准，别照抄）：

```jsonc
// 形式 A：支持 URL 直连的客户端
{ "mcpServers": { "mandate": { "url": "https://mcp.atlassian.com/forge/c3df8fe6-3626-4829-9025-47d55b1bde54", "transport": "http" } } }

// 形式 B：走 mcp-remote 的客户端（Claude Desktop 常见）
{ "mcpServers": { "mandate": { "command": "npx", "args": ["-y", "mcp-remote", "https://mcp.atlassian.com/forge/c3df8fe6-3626-4829-9025-47d55b1bde54"] } } }
```

依次调用三次，参数用真实站点上的条目（示例是 MOBL 的）：

| 工具 | 参数示例 | 期望看到 |
|---|---|---|
| `get-issue-provenance` | `{ "issueKey": "MOBL-57" }` | 六条判据的三值结果 + 缺哪条 + 谁能签 |
| `list-context-debt` | `{ "projectKey": "MOBL" }` | 四条路由的条目清单（与面板同一份） |
| `trace-drift` | `{ "issueKey": "MOBL-57" }` | 记录变更时间、距调用时刻的天数与是否漂移 |

## 4. 把原文存成一份文件（不要手抄）

```powershell
# 新建并把客户端里复制出来的原文粘进去（保序、别改字段名）
notepad runs\mcp-live-2026-12-18.json
```

约定形状（字段少一个就算没抓）：

```json
{
  "server": "mandate-mcp",
  "appId": "c3df8fe6-3626-4829-9025-47d55b1bde54",
  "at": "2026-12-18T10:12:00+08:00",
  "client": { "name": "<客户端名>", "version": "<版本>" },
  "calls": [
    { "tool": "get-issue-provenance", "request": { "issueKey": "MOBL-57" }, "response": { } },
    { "tool": "list-context-debt", "request": { "projectKey": "MOBL" }, "response": { } },
    { "tool": "trace-drift", "request": { "issueKey": "MOBL-57" }, "response": { } }
  ]
}
```

硬要求：`at` 必须是真实时间；`client.name/version` 必须真实；`response` 必须是客户端显示的那段
（可以截断长数组，但要在文件里写 `truncated: true`）。

## 5. 回填与复跑（我教你怎么改，两分钟）

1. 打开 `docs/mcp-examples.md`，把对应示例块的 `source:` 从 `fixture` 改成 `live`，并把
   `at` / `client` 填上；**旧的 fixture 示例保留**，不要删——两份并存才说明我们分得清。
2. 在 `docs/BONUS-EVIDENCE.md` §2 的表格里加一行：`runs/mcp-live-2026-12-18.json`。
3. 复跑这三条，任何一条红就停下来修：

```powershell
npm run submission      # sourceHonesty：fixture 不许被称 live
npm run devpost:claims   # 数字仍要 all numbers agree
npm run check            # full-check 12/12
```

4. 截图进 gallery：客户端里 `get-issue-provenance` 的完整响应（含工具名与时间），图注写
   `live · 2026-12-18 · <客户端名> <版本>`。

## 6. 做完这件事买到什么（以及买不到什么）

- **买到**：MCP 赛道的评委不必相信我们的 `docs/mcp-examples.md`——他可以打开自己的客户端，
  用同一个端点复现。这是这次提交里**唯一**能给出"可复现"三字的 bonus 证据。
- **买不到**：它不会让主赛道的分母变小，也不会替我解决"评委只看两分钟"的问题。它只提高
  一件事的概率：评委愿意把这条赛道认真看一眼。
- **如果卡在开关上**：把这页的 BLOCK 文案贴进 `docs/STATUS.md`，提交面继续只写"schema 与
  示例响应已给，现网调用未做"。不勾 TWG 的理由同源：拿不出的东西不许勾。