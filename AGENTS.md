# Qbank 仓库 Agent 规则

本文件适用于整个仓库。所有在本仓库工作的 AI 编程助手均应遵守以下约定。

## Git 提交信息

- 所有由 Agent 编写的 Git commit 标题、正文及变更说明均使用简体中文，默认不得使用英文描述。
- 必须保留 Conventional Commits 格式：`type(scope): 中文变更摘要`。`scope` 可省略；类型和既有模块标识保留标准英文，以兼容 Release Please 自动版本递增和更新日志生成。
- 常用类型：`feat`（新增功能）、`fix`（修复问题）、`docs`（文档）、`refactor`（重构）、`perf`（性能优化）、`test`（测试）、`ci`（持续集成）、`build`（构建）、`chore`（维护）。按照实际变更选择类型，不为改变版本号而滥用类型。
- 摘要应简洁、准确，说明实际变更；若需要提交正文，也使用简体中文。代码标识符、文件名、专业术语及机器识别所需的固定标记（如 `BREAKING CHANGE:`）可保留原文。
- Agent 创建的 PR 标题和正文也默认使用简体中文，PR 标题保留适用的 Conventional Commits 格式。
- Release Please 等工具自动生成且有固定格式要求的提交、发版 PR 和版本标记不强制改写；不要为了翻译而破坏自动发布流程，也不要重写已有 Git 历史。
- 提交之前检查提交标题是否符合上述语言和格式要求。

### 示例

```text
feat(learning): 支持按选项内容搜索题目
fix(banks): 修正创新创业题库的错误解析
ci(release): 自动同步后端版本配置
refactor(ui): 优化智能学习页面布局
docs: 更新题库贡献指南
```

## 分支、PR 与正式发布

- 从最新 main 创建独立功能分支，提交后开 PR 到 main；维护者与 Agent 日常改动不再直接 push main，不重写历史。
- 一个 PR 聚焦一个用户可理解的变更；同一功能的连续修复在同一 PR 内完成，避免发布日志重复。
- PR 标题使用 Conventional Commits + 简体中文，摘要面向用户。题库使用 `feat(banks): ...`，解析使用 `fix(banks): 补充《课程》AI 解析`。
- CI 通过后默认 Squash merge，保留准确的 PR 标题及编号；不得跳过检查。
- Release Please 自动生成独立发布 PR；普通功能 PR 合并不等于正式发版，不手动修改版本号、Tag 或生产部署设置。发布 PR 由维护者核对并合并。
- 自动生成的 README 与历史贡献者文档也通过独立 PR 合并；部署专用分支不在此限制内。
