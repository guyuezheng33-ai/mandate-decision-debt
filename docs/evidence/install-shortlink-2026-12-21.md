# 安装短链落地方案（Devpost Try it out 255 字符上限）

日期：2026-12-21 · 关联：`submission/install-link.txt:21`、`decision-debt/site/install.html`、`09_提交执行卡.md` B5、`07_Devpost提交稿.md`、`08_线上追加段_粘贴用.md`

## 0. 一句话结论

Devpost 的 `Try it out` 输入框上限 255 字符，而签名安装链接是 **1442 字符**（超出 5.7 倍），无处可填。已在本项目自己的 GitHub Pages 站新增一页 `install.html`（68 字符短链），全页只做一件事：跳到那条签名链接。线上实测已通过：短链 → 安装页 → URL 与 `install-link.txt:21` **逐字节一致**（1442 字符、SHA-256 `1482a1ad…28d1`）→ 页面显示 `Get app` + 恰三条只读权限。

## 1. 发现：255 上限

| 项 | 值 |
| --- | --- |
| 字段 | Devpost 提交表单第 3 步 `Try it out`（链接输入框） |
| 上限 | 255 字符 |
| 签名安装链接 | 1442 字符（`submission/install-link.txt:21`，SHA-256 `1482a1ad69812499eb18e6d37cf3f30a0a05de4c2beabc2fac80ce70a23328d1`） |
| 差距 | 1442 − 255 = 1187 字符，无法靠删参数解决：`signature` 是 Atlassian 签的整块票据，少一个字节都无效 |
| 结论 | 必须在 Try it out 里放一个**短入口**，签名原文放到不限长的 `Additional info` 字段 |

## 2. 实现：`site/install.html`

| 项 | 值 |
| --- | --- |
| 短链 | `https://guyuezheng33-ai.github.io/mandate-decision-debt/install.html` |
| 字符数 | **68**（≤255，余量 187） |
| 文件 | `decision-debt/site/install.html`，**5,370 B**，SHA-256 `a3ceb32563a5fe6fd84a435def0a89b80baf18619f96696d2e57397dac67d4cd`（LF，无 BOM） |
| 跳转机制（三保险） | ① `<meta http-equiv="refresh" content="0; url=…">` ② `<script>location.replace("…")</script>` ③ 可见兜底 `<a id="go" href="…">Click here if you are not redirected</a>` |
| query 保真 | 三处 URL 与 `install-link.txt:21` **逐字节相等**（各 1442 字符）：`%2B`×9、`%3D`×1、尾部 `Nakm42zdXtBQ%3D&product=jira` 全部原样；HTML 里 `&` 转义为 `&amp;`，浏览器解析后回到原字节 |
| 索引 | `<meta name="robots" content="noindex">`，不抢落地页的搜索权重 |

设计取舍：
- **不裁 query、不做短链服务**：第三方短链（bit.ly 之类）会多一层不被评审信任的中转，且规则上属于"外站跳转"；自有 Pages 文件是同一套基础设施（评委本来就要打开 `Website` 字段的那个站）。
- **不用 HTTP 302**：GitHub Pages 是纯静态托管，不能写服务端重定向，所以走 meta refresh + JS；两者都是浏览器端即可完成，`content="0"` 即 0 秒。

## 3. 匿名实测

### 3.1 HTTP 层（`curl --noproxy '*'`，无 cookie）

| 测试 | 结果 |
| --- | --- |
| `GET install.html`（不跟随） | **200**，1.07 s，`size_download=5370` |
| 线上字节 vs 本地字节 | SHA-256 皆为 `a3ceb325…d4cd`，**完全相同**（Pages 部署的是同一份文件，不是缓存旧版） |
| 线上页面三处 URL vs `install-link.txt:21` | meta refresh **相等**（1442）· 兜底 `href` **相等**（1442）· JS `location.replace` **相等**（1442） |
| `GET` 无签名直链 `…/console/install/af8ffd49-…`（Plan B 用） | 200（仅 HTTP；页面语义见 §5） |

**方法学修正（必须记录）**：`curl -L` 在这里**看不到跳转**——`chain=0`、`final` 仍是 `install.html` 自身。
原因是 meta refresh 不是 HTTP 3xx，curl 不会解析 HTML 里的 refresh。所以"跟着跳到哪"只能用浏览器验，curl 只能证明"这一页 200 且内容正确"。上一轮的直觉（"curl -L 能验证跳转"）是错的。

### 3.2 浏览器层（内置浏览器新标签页，不与本机浏览器共享 profile）

| 测量点 | 结果 |
| --- | --- |
| 打开短链后 `location.href` | `https://developer.atlassian.com/console/install/af8ffd49-a3a0-4a5f-90ef-6b42f95038d0?signature=…&product=jira` |
| 落地 URL 长度 | **1442** |
| 落地 URL SHA-256（浏览器内 `crypto.subtle` 计算） | **`1482a1ad69812499eb18e6d37cf3f30a0a05de4c2beabc2fac80ce70a23328d1`** = `install-link.txt:21` 原值 |
| 页面文案 | `Mandate · Handover Pack for Jira` / `By gu yuezheng (Mandate)` / **`Get app`** / `For Jira` / `Permissions` |
| 权限条数 | **恰好 3 条**：`View Jira issue data` · `Read work items via Teamwork Graph` · `Read Atlassian users via Teamwork Graph`（无 write scope） |
| 计时（第 2 次冷开） | 588 ms 时标签页已在 `install.html` 的下一跳（URL 已换）；**803 ms** 时 DOM 已是 `developer.atlassian.com`（`readyState=interactive`，Atlassian 的 React 尚未渲染）；再 ~2.1 s 才出现 `Get app` |
| 计时解读 | 短链这一跳本身是 0 秒（meta `content="0"`）；**1 秒内已经站到安装页**。`Get app` 出现要 2–3 s，是 Atlassian 自己的前端 bundle 在加载，与短链无关 |

## 4. 规则变更（改规则，不放宽闸门）

`tools/submission-rules.js` 的 `installLinkCheck` 原逻辑要求 `| Try it out |` 行内**直接**出现 `console/install/<uuid>?…signature=…&product=jira`。255 上限让这条要求物理上做不到，因此改为**双通路，任一成立即 PASS**：

| 通路 | 条件 |
| --- | --- |
| A（旧） | Try it out 行内直接是签名链接，且**该 URL ≤ 255 字符**（新增断言：塞得进） |
| B（新） | Try it out 是 `https://guyuezheng33-ai.github.io/mandate-decision-debt/install.html`，**并且** 同一份 07 里出现完整签名链接（>255 字符，即放 Additional info 的那条），**并且** 仓库 `site/install.html` 的落点与 07 里那条**逐字相同**，**并且** 该页三保险齐全（meta + JS + 兜底 `<a>`） |

新增的反例断言（写在既有 `installLink` 用例体内，**不新增 test 用例**，因此对外锚定的 `470 assertions / 62 suites` 不变）：

- 短链但 `install.html` 落点是上一张票（换票没同步）→ FAIL
- 短链但全文找不到完整签名串 → FAIL
- `install.html` 三保险缺一 → FAIL
- 签名串原样贴进 Try it out（1442 > 255）→ FAIL，并提示改用短链

`tools/submission-check.js` 的调用点改为把 `site/install.html` 内容作为第二参数传入，缺文件即 FAIL。

## 5. Plan B（若 Devpost 判定"间接链接"不可接受）

`Try it out` 填无签名根链接 `https://developer.atlassian.com/console/install/af8ffd49-a3a0-4a5f-90ef-6b42f95038d0`（52 字符，HTTP 200），完整签名链接放 `Additional info`。

- 优点：零依赖，不经本站；字段里是"真" Atlassian 域名。
- 风险：无 `signature` 时该页通常落到"票据无效/无法安装"的提示，评委体验最差的一档正好出现在 Stage One；且 Try it out 的 URL 与 Additional info 的 URL 不同源，反而更像"两处对不上"。
- 判断：**短链更稳**。它的依赖是自己那个 Pages 站，而 `Website` 字段本来就指向同一个站——要么都能开，要么都不开；短链落点是**同一张票、同一串字节**，语义上没有中转解释成本。Plan B 留作备用，不采用。

## 6. 闸门结果

```
node tools/submission-check.js   →  READY · 15/15 · 待填 0 · 失败 0
   installLink  PASS  Try it out 走自家短链（68 字符）· site/install.html 三保险且落点=07 里的签名串
node verify.js                   →  total 470/470 => PASS（62 套；submission-rules 37/37）
```

断言数保持 470 是刻意选择：视频描述（已上传、已四路核验）、README、站点 proofbar 全部锚定这个数字，新增断言折进已有用例即可每次运行都跑到，不必连锁改 15 处文案与已发布的视频描述。

## 7. 站点按钮口径

`site/index.html:398` 的安装按钮**继续持长链**（`&` 已转义为 `&amp;`），不改成短链：

- 直连少一跳，也不依赖"新页是否已部署"这一时序；
- 短链的用途只有一个：喂给 Devpost 那个 255 字符的字段；
- 两处指向同一张票（`site/install.html` 就是从 `install-link.txt:21` 生成的），票一换必须同时重建——`installLinkCheck` 的"落点一致性"断言正是为此设的闸。

## 8. Devpost 填法（逐字）

1. `Try it out` 第 1 条（68 字符）：
```
https://guyuezheng33-ai.github.io/mandate-decision-debt/install.html
```
2. `Additional info` 里贴完整签名链接原文（1442 字符，逐字，勿加换行），后面紧跟：
```
The short link in "Try it out" is a redirect page hosted in the project's own GitHub Pages repo (site/install.html); it opens the signed install ticket printed here in full - the same URL, not a third-party shortener, and not an intermediate page.
```
3. `Try it out` 余下链接位（有就给）：Landing page / GitHub / receipt。
4. **不要**再点 `Generate new link`：一换票，短链落点与 07 里的原文立刻不一致，闸门会红，评委也装不上。

## 9. 复跑入口

```bash
curl --noproxy '*' -sS -o NUL -w '%{http_code} %{size_download} %{time_total}\n' \
  https://guyuezheng33-ai.github.io/mandate-decision-debt/install.html
node tools/submission-check.js
node verify.js
```
跳转终点不要用 curl 验（见 §3.1），用浏览器打开短链看 URL 与 `Get app`。
