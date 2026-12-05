# Marketplace Console 送审操作单（A3，倒排 12/05）

口径：**工程侧前置已备齐（2026-12-01 核实）**；本单只列你本人在 Atlassian Partner Portal / Developer Console 里要做的点击与粘贴。
文案原文、scope 说明、P&S 问答全部在 `listing.md`，本单只做字段映射。

## A. 工程已备齐（已回代码/回文件核实）

| 前置项 | 状态 | 出处 |
|---|---|---|
| 单元/引擎回归 | 292/292 PASS、`npm test` 292 pass / 0 fail，以 `docs/verification.md` 为准 | 2026-12-05 复跑 |
| 远端 CI | master HEAD 与 CI 结论见 `docs/STATUS.md` GitHub 行；CI conclusion=**success** | GitHub Actions |
| 上架工程自检 | `npm run marketplace` **9/9 READY**（无外部调用 / 不持久化 / 无写权限 / graph scope 在用 / 四入口在位 / 包内只有运行时文件） | `marketplace/check.js` |
| 隐私政策 / 条款 / 安装说明 | 三个 telegra.ph URL 匿名 GET 均 **200** | `privacy-policy.md` / `terms-of-service.md` |
| 图标 | `icon-48.png` 48×48、`icon-144.png` 144×144，manifest 随包资源 | `assets/` |
| 主截图 1840×900 ×3 + 可选上下文图 | `marketplace/listing-assets/primary-1/2/3-*.png`；重生成 `python marketplace/prep-assets.py` | 见 `listing.md` §5.1 |
| Rule-of-3 highlight 裁切 580×330 ×3 | `listing-assets/highlight-1/2/3-*.png`，title/summary/caption/alt 已在 §5.2，字符限额全过 | `marketplace/check-limits.py` |
| Scope 逐条理由 | 3 条 read scope 与代码消费一致；未申请 Confluence/team/storage/write | `listing.md` §4，`manifest.yml` |
| P&S 标签页问答 | 无存储 / 60s 内存缓存带 userId / 无外部主机 / 无合规认证 / 只读 | `listing.md` §6 |
| 文案合规 | 无效率百分比、无客户引语、无 pilot 结果、无"全行业"说法；数字与 `runs/real-audit-mobl-30.json` 对账 | `submission` banned/sourceHonesty PASS |

## B. Console 步骤（账号动作，按顺序）

### B1. 打开 listing 并绑定 Forge app
1. 登录 Atlassian Partner Portal，新建/打开 Mandate listing。
2. 绑定 Forge app，App ID `c3df8fe6-3626-4829-9025-47d55b1bde54`，生产环境 `696b5366-aa30-42fd-8cd6-1f4b2e7c8383`（production appVersion 6；送审 Marketplace 版本 6.14.0/6014000）。
3. 确认 sharing / distribution 已启用；app key 与本 app 一致，未错绑到其他 listing。

### B2. Metadata（粘贴 `listing.md` §1）
- Name：Mandate — Authority Audit for Jira
- Tagline：Who approved this — and is that approval still valid?
- Summary：见 §1（240/250 字符）
- Category：Productivity（次选 DevOps）
- Supported product：Jira Cloud；Languages：English
- Pricing：Free
- Support email：guyuezheng33@gmail.com
- Documentation：https://github.com/guyuezheng33-ai/mandate-decision-debt#readme

### B3. Long description（粘贴 `listing.md` §2 代码块整段）
- 粘贴前再扫一眼：无具体 live 分数承诺；六判据为确定性事实；unknown 与 absent 分开；只读、无外部模型。

### B4. Visuals 上传（`listing.md` §5.1）
| 槽位 | 文件 |
|---|---|
| 必需主图 1 | `listing-assets/primary-1-context.png` |
| 必需主图 2 | `listing-assets/primary-2-checks.png` |
| 必需主图 3 | `listing-assets/primary-3-no-record.png` |
| 可选上下文图 | `submission/gallery/04-live-context-mobl57.png` |
| 可选封面 | `submission/gallery/00-cover.png` |

每张图的 caption（≤220）与 alt text 见 §5.1 表，逐行粘。

### B5. Highlights（§5.2，正好 3 条）
- H1 / H2 / H3 的 title、summary、580×330 裁切文件按表上传。
- 裁切图与主图不要重复传同一文件。

### B6. Compliance / P&S 标签页（`listing.md` §6）
- Privacy policy、Terms of Service 填 §1 两个 telegra.ph URL。
- P&S 各题按 §6 逐条粘；scope 理由贴 §4。
- Compliance certifications：None held at this time（不要填虚构证书）。

### B7. 安装路径验证（reviewer 会真装）
- 在一个**干净/第二站点**走安装流程，确认首屏能出一张授权收据（对应 A4）。
- 若 Console 里有旧签名安装链接/死链，重生成；Try it out 指向公开安装说明页。

### B8. 协议与联系人
- 接受 Marketplace Partner Agreement。
- 确认 Partner profile 里至少一个联系人已注册 Atlassian Developer Community（审查会去查）。

### B9. Submit for listing，并回填凭证
1. 提交 review。**Best Marketplace 资格：submitted for listing 即可，不要求 approved。**
2. 复制 review ticket URL 或公开 listing URL，回填：
   - `07_Devpost提交稿.md` §11.5 `[PASTE_MARKETPLACE_TICKET_OR_LISTING_URL]`
   - Devpost 表单 Best Marketplace bonus 字段。
3. 验收：`npm run submission` 的 `bonusEvidence` 由 FAIL 转 PASS。

## C. 不做 / 风险备注

- **Listing 演示视频**：可选。当前 82.6s Devpost 样片超过 Marketplace 推荐的 30s，**不要直接传 listing**；除非重剪一条 ≤30s 的 live 演示。
- **截图语言**：现有 live 截图的 Jira 导航/任务栏是中文 chrome。不阻塞提交；若评审观感优先，可在英文站点重截主图 1/2/3 后替换 `listing-assets/`（重跑 `prep-assets.py`）。
- **trust 徽章**（Runs on Atlassian / Bug Bounty）：未 enroll；免费 app 非必需，不阻塞。
- **manifest action 描述**里示例 issue 仍写 `KAN-3`，属内部 action metadata，不在 listing 前台展示；不影响审查。
- 若 review 被明确拒绝且 12-22 前无法重提，才撤 Best Marketplace 勾选；在途/已提交都保留勾选。
