# 当前任务：清除全部占位符

截止 2026-12-23 04:00。

## 要做
1. 全仓搜索 `REPLACE_WITH_`，列出每一处：文件、行号、上下文。
2. 逐处分类：
   - 需要真实值（URL、App ID、凭据）→ 不编造，标 BLOCKED 进报告。
   - 可用合理默认值（文案、超时、日志级别）→ 填保守值。
3. 改完重搜，除 BLOCKED 外必须为 0。
4. 跑 `npm run check`，贴输出。

## 不要做
- 不改 Forge manifest 的 app id / 权限声明。
- 不动 marketplace/ 下的已上架内容。
- 不执行 npm install 之外的依赖变更。

## 完成标准
报告分三栏：已填 / BLOCKED 待我填 / 有功能影响的改动。