# A4 · 第二站点安装实测记录（owner 回填槽位）

> 状态：**未完成（待 owner）**。HTTP 可达 ≠ 能装上；本记录只有在另一个站点真实装出收据后才可填。
> 目的：一个站点可以是巧合，两个 Confluence 卫生状况不同的站点才是模式（见 `IMPACT.md` §6）。

## 回填字段（owner 实测后填写，工程不预造）

| 字段 | 记录 |
|---|---|
| 站点 URL | ＿＿＿＿＿＿＿＿ |
| 安装日期 | ＿＿＿＿＿＿＿＿ |
| Forge / 应用版本 | ＿＿＿＿＿＿＿＿ |
| 打开的工作项 issue key | ＿＿＿＿＿＿＿＿ |
| 授权人 owner | ＿＿＿＿＿＿＿＿ |
| 依据页 record | ＿＿＿＿＿＿＿＿ |
| 最后修改日期 | ＿＿＿＿＿＿＿＿ |
| Still valid | ＿＿＿＿＿＿＿＿ |
| 面板截图文件名 | ＿＿＿＿＿＿＿＿（入 `submission/gallery/` 或证据包） |
| 录屏 / 对话记录链接 | ＿＿＿＿＿＿＿＿ |

## 验收（回填后工程复跑核对）

1. `node tools/install-link-probe.js`：页内按钮是签名 `console/install` 链接，appId 与 signature 齐，无死链 `http://6.12.0.0`。
2. 第二站点打开任意 issue，Mandate 面板出现真实收据（四格事实齐全；不可知条目按 `NO SCORE` 呈现，不编日期）。
3. 收据事实与第二站点页面历史 / Jira 时间线可回查，不引用第一站点 `one-atlas-ngpq` 的截图或数字。

## 反例（做了按 sourceHonesty 红线处理）

- `curl 200` 或探针 PASS 不等于第二站点装成功；必须有第二站点面板实拍。
- 不把第一站点截图复用到第二站点条目下。
- 不放点不开的 Try it out 链接；链接失效先在 Console Distribution 重生成签名安装链接。
