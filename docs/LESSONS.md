# LESSONS · append-only 避坑条目（带可执行规则 + 真实证据）

> 只增不删。冲突口径并排保留，不静默覆盖。每条：规则 + 本轮真实证据。

## 2026-11-28 · A/B 组本轮

### L1 · bonus 凭证闸门会被竞品 listing URL 误触发
- 规则：`bonusEvidenceCheck` 判自家 listing 时，必须排除竞品 app id（1211104 / 1220490 / 2595855992），
  且只认专用凭证行 `Review ticket / listing URL` 或点名 Mandate 的 apps URL。不能用裸 `marketplace.atlassian.com/apps/\d+`。
- 证据：本轮先误 PASS（07 §4.5 竞品 URL 被当自家 listing），修正后对合成占位 FAIL。`test/submission-rules.test.js`「只有竞品 marketplace 链接不算自家 listing → FAIL」。

### L2 · 字段行匹配要锚定表格行，别命中清单复选框
- 规则：取 `Try it out` 值用 `/\|\s*Try it out\s*\|/`，不要用 `/Try it out/`（会先命中 §0 复选框「Try it out 链接可用」）。
- 证据：`installLinkCheck` 先 FAIL「未指向公开安装说明页」，改锚定后 PASS。

### L3 · 占位符检测要区分「规则提及」与「真实占位」
- 规则：`REPLACE_WITH_` 检测用 `/REPLACE_WITH_[A-Z]/`；07 自检里的 `REPLACE_WITH_*`（星号）是规则说明，不是占位。
- 证据：`a7FieldsCheck` 先误 FAIL「07 仍有 REPLACE_WITH_ 占位」，改后 PASS。

### L4 · verify 聚合 test/*.test.js，加测试就改断言总数
- 规则：新增 `test/*.test.js` 后必须跑 `node tools/sync-counts.js` 回填 README/02/07/09/STATUS 等数字，再 `--check`。
- 证据：本轮 verify 221→242→246（29 suites）；未回填时 docs:check 报 8 处漂移，回填后仅剩 calibration 一处（诚实）。

### L5 · GitHub push 凭据会在会话中失效（owner 动作）
- 规则：GCM 缓存凭据可能过期；`password authentication is not supported`。推送失败 exit 128 时不要反复重试或改写法，
  交 owner 重新认证（GCM 浏览器流或新 PAT）。本地 commit 不丢。
- 证据：本轮 A2 早期 push 950aebf 成功；后续 9 commit push 报 `Invalid username or token` / exit 128。HEAD 2018def，origin 仍 950aebf，ahead 9。

### L6 · API.txt 在 ROOT/../../，不是 ../
- 规则：Atlassian token 读 `path.resolve(ROOT,'..','..','API.txt')`（D:\桌面\API.txt）第 9 行（index 8），
  提取 `($l -replace '^AtlassianAPI\s*[:=]?\s*','').Trim()`。
- 证据：`pull-seed.js` 先用 ../API.txt → FAIL「无 JIRA_TOKEN」；改 ../../ 后 PASS（21 条真实 MOBL）。

### L7 · 合成语料不能当权重校准依据
- 规则：`calibrationCheck` 见 `SITE_ID` 即 FAIL；权重行须带真实 issue_key + 「原句」，禁「作者判断」。
  真实 human_label 由 owner 对真实站点填，不来自产品输出，不预填。
- 证据：`node tools/calibration.js` 产 calibration.md 标 SYNTHETIC；docs:check 该项 DRIFT（诚实，待 owner）。
  `test/calibration.test.js` 4 反例全过。

### L8 · P2 hit 是日期门，不得伪造
- 规则：MDEMO-2 editedAt 2026-11-23 + driftDays 14 → 最早 2026-12-07；且需 MOBL-57 非复核更新推进 asOf。
  改 driftDays / 手改 asOf 造 hit = 立即 FAIL 回滚。
- 证据：本轮 `P2_ASSERT=hit node scripts/real-audit.js` → `no P2 hit` exit 1；profiles.js driftDays 14/14/30 未改。见 docs/P2-HIT-GATE.md。

### L9 · 图库 live 与 fixture 必须分离
- 规则：gallery 只放 live 截图；fixture 项目图（04-project-sample）移除，live 全屏收据补位。
  `galleryCheck` 要求 ≥4 live 行 + 07 引用 GALLERY.md + 无 04-project-sample / Sample data 图库声明。
- 证据：本轮以 real-screen-mobl57-en.png 替换 fixture；gallery 5 文件（cover + 4 live）；gate PASS。

### L10 · CI 只 checkout repo，集成测试不得依赖 repo 外兄弟文档
- 规则：读 `repo/..` 作战文档（00/07/10）的集成测试，须在这些文件缺失时 skip（CI 环境）；
  纯函数反例测试在所有环境强制判据。不能用「本地有兄弟目录」假设写死集成断言。
- 证据：950aebf 的 CI Test 步 ubuntu failure；Linux 克隆复现 `not ok statusBaseline：仓库真实 STATUS + 00/07/10`
  （兄弟目录不存在 → readIf 返回空 → FAIL）。加 skip 后 Linux 220 pass / 0 fail / 1 skip，npm run ci 与 marketplace 均 exit 0。
  本地 Windows（兄弟文档存在）仍 246 pass。