# Marketplace Console 送审操作单（A3，倒排 12/05）

> **2026-12-12 状态（先读这段）**：本单是 owner 在 Console 里点击的操作记录，不是评审材料；当前事实以 `docs/STATUS.md` 的 12-12 复核段为准。两处已过期，读下文时请替换：
> 1. 断言数不是下表写的固定值，以 `docs/verification.md` 当前输出为准（`node verify.js` 现跑 369/369）。
> 2. 下文 D 节写于 12-05，当时 Devpost 的 Try it out 指向 Marketplace。现在它指向公开说明页，安装走签名链接（私有副本，app id 以该链接为准），所以**评委装到的不由 Marketplace 在审版本决定**；Marketplace 仍在审（listing 1796581168 / ECOHELP-192128），送审版本 6.14.0，一旦上架需立刻把 6.30.0 推成可发布版本覆盖。D 节保留为当时的判断记录。

口径：**工程侧前置已备齐（2026-12-01 核实）**；本单只列你本人在 Atlassian Partner Portal / Developer Console 里要做的点击与粘贴。
文案原文、scope 说明、P&S 问答全部在 `listing.md`，本单只做字段映射。

## A. 工程已备齐（已回代码/回文件核实）

| 前置项 | 状态 | 出处 |
|---|---|---|
| 单元/引擎回归 | `npm test` 全过，以 `docs/verification.md` 为准 | 2026-12-12 复跑 |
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

## D. 现在最要紧的一件：评委装到的 6.14.0 里没有 v2 界面（2026-12-05 核对）

- 送审版本 **6.14.0 / build 6014000**，建于 12-01。
- 之后 `src/` 有 **6 次**提交，最后一次 12-05 13:40（`747fad2`）。计数带、接手包导出、行动优先面板、放行单九勾——07 与视频里讲的全部界面，都在这 6 次里。
- `manifest.yml` 没有 version 字段，Forge 版本号只来自 `forge version create`；仓库里查不到任何 6.15.0，说明 **v2 从未建成可发布版本**。
- Marketplace 的 Try it out 装的是**已发布版本**，不是环境里的最新 build。所以 `forge deploy -e production` 不够：评委看到的仍是 6.14.0 的旧界面（"Authority receipt"），与视频、07 说的不是同一个产品。

**要做的（约 30 分钟，需在已登录 forge CLI 的机器上）**

1. `forge version create 6.15.0`（在仓库根目录，CI 已是绿的，`node verify.js` 292/292）。
2. Developer Console → 版本列表确认 6.15.0 出现，填 changelog：`Handover pack: project-level release sheet, who to ask, item routes; action-first issue panel.`
3. Submit for review。注意：这会把在途的 6.14.0 替换掉，审核排队重来——所以现在提，比 12-20 提好（judging 2027-01-05 才开始）。
4. 过审后回填 STATUS 第 32 行的版本号，并把第 18/19 行的 gallery 换成 live v2 截图。

**兜底**：若 12-20 前 6.15.0 仍未过审，Devpost 的 Try it out 说明里必须写明"Marketplace 当前可安装版本为 6.14.0；v2 界面见演示片 0:00–1:20 与 gallery"，不能让评委以为装上的就是视频里那个。