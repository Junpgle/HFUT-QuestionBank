# 社区题库投稿与通用注册表

用户从题库广场选择「贡献题库」，上传 Qbank JSON 或选择已导入的本地自定义题库；Excel / Word 先走已有本地导入器。无需 GitHub 账号。学习通刷题助手 0.1.3 及以上支持一键交接：主动授权 Qbank 站点后，将题库草稿暂存于新标签页 sessionStorage（24 小时有效），自动进入投稿表单。不会自动提交、上传答题记录或预先勾选授权；也可继续手动导出 JSON。投稿支持五种题型、章节、来源、许可、匿名署名。当前限制 1–1500 题、规范化后 750 KB，不支持图片附件；特殊材料仍由维护者处理。直接 JSON 必须有明确答案，本地导入过的题库须对照原文件确认答案，旧导入器可能补默认值。重复题保留并报告，答案冲突禁止投稿；机器人 PR 附带现有题库同名及题干文本重合提示（非完整语义比对）。无解析可投稿；不自动猜测答案。

## 维护者启用（后端手动部署）

1. 备份 D1，先执行：
   `cd hfut-backend && npx wrangler d1 execute hfut-db --remote --file=./migrations/0008_bank_contributions.sql`
2. Worker 复用现有 QBANK_CORRECTION_SECRET，确认密钥已配置后手动部署 Worker。
3. Actions 复用 QBANK_CORRECTION_SECRET 和 QBANK_CORRECTION_GITHUB_TOKEN（仅本仓库 Contents / Pull requests 读写）。新增仓库变量 QBANK_CONTRIBUTIONS_ENABLED=true，再手动运行 Bank contribution PRs，或等待整点后第 37 分钟的调度。
4. 先用独立测试账号提交一份无个人信息、可公开的测试题库，确认 PR 的注册表和数据正确、CI 通过；不要合并无意义测试题库。关闭 PR 后再次运行，确认状态同步。
5. 审核者必须核对来源、许可、正确答案、与已有题库重叠；不自动合并。通过正常 Release Please 发布前端，构建内容指纹自动更新缓存。

注册表 hfut-quiz_cf/src/config/community-banks.json 和 public/community-<投稿编号>.json 共同构成正式数据。新题库稳定 ID 为 COMM-<投稿编号>-Q<序号>；追加题目时不得重新编号，章节 ID 也必须保持稳定。旧题库没有迁移；社区题库支持原有解析勘误流程。Worker 对新增社区科目从固定可信 GitHub main 注册表读取、缓存 5 分钟，已部署清单兜底，未知科目失败关闭；因此新题库合并后不必逐门重新部署 Worker。网络失败时未缓存的新科目暂不能云同步。队列每次只处理一份待审投稿，避免注册表冲突。GitHub PR 是公开的，包括审核前资料。账号撤回会取消未进入审核的记录，注销删除关联队列；已经公开的内容需要人工处理，无法保证删除所有副本。

## 当前边界

当前自动流程只收录新社区题库，不自动向旧题库增量追加，不自动生成解析，也不自动重写既有题库。用户可通过账号与数据查看状态，待处理时撤回；已进入处理需要联系维护者。后端与前端启用顺序必须为 D1 迁移、Worker、前端、工作流变量。
