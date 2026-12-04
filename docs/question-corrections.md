# 题库勘误与审核工作流

内置题库答后可选择勘误类型并提交具体修改建议及理由。默认填入注册昵称，用户可自行修改或勾选匿名提交（匿名时仅发送空署名，后端映射为匿名用户），单独同意将内容、理由及署名公开于 GitHub PR。普通用户不能直接修改题库；D1 仅保存队列和状态，正式 JSON 是唯一发布来源。支持答案、解析、答案及解析、题干及选项四类勘误；单选/判断用单选控件，多选用复选控件，填空/简答可提交完整参考答案。题面只允许修改文字，不增删、移动选项或改变题型。所有改动仍须人工核对原始判分依据，不自动合并。每科目每批最多 10 道不同的题，每小时最多创建一个该科目的待审 PR。已存在待审 PR 则等待。按稳定 ID、原题干、旧解析校验；涉及答案和题面时还校验原选项和原答案，旧版本冲突不自动覆盖。解析单独投稿沿用旧格式，其他新投稿使用带版本标记的结构化队列内容，复用 D1 的 proposed 字段，无需数据库迁移。必须先合并工作流，再部署 Worker，最后发布前端。

审核者在 PR 中查看具体勘误类型、原值、建议值、理由及贡献者。答案单独勘误不覆盖原解析，审核时需确认解析是否仍正确；题面勘误同样需要核对答案及解析。合并后，题目 JSON 的 explanationCorrection.contributor 显示于普通及智能学习答案解析旁。审核 PR 可以修改建议解析，但如采纳请保留 explanationCorrection.id 和 contributor；如果取消某一题修订，请恢复该题所有被改字段与元数据。保留原始来源字段、争议题标志、稳定 ID 与学习记录；explanationCorrection.kind 记录实际类型并兼容现有署名及采纳识别。只有人工合并后、正式前端版本发布才会展示新解析。已采纳状态不代表已经上线。构建时根据内置题库内容和前端版本生成缓存指纹，刷新正式站及 PR 预览的旧缓存。

## 启用步骤（维护者）

1. 备份 D1，进入 hfut-backend 执行 `npx wrangler d1 execute hfut-db --remote --file=./migrations/0007_question_corrections.sql`，然后通过 `npx wrangler secret put QBANK_CORRECTION_SECRET` 配置至少 32 字符随机密钥，手动部署 Worker。
2. GitHub Actions Secrets 中设置同值 QBANK_CORRECTION_SECRET，以及仅限本仓库、Contents / Pull requests 读写的细粒度 PAT QBANK_CORRECTION_GITHUB_TOKEN。凭据仅用于可信 main 的工作流，绝不能放到前端或日志。PAT 允许生成 PR 后正常触发现有 CI。
3. 在 GitHub Actions Variables 设置 QBANK_CORRECTIONS_ENABLED=true，先使用独立测试账号提交一条无个人信息的测试勘误，再手动运行 Question correction PRs。确认自动创建的 PR 只修改对应 JSON，未合并前正式题库不变。关闭测试 PR 并再次运行，确认状态。随后按现有 Release Please 流程发布前端。
4. 每小时工作流对已创建 PR 的合并/关闭状态进行同步，用户可在账号与数据页面查看最近 100 条勘误、撤回尚未进入处理的申请。已公开 PR 无法通过撤回直接删除，需联系维护者。
5. PR 是公开的，未审核的提交文本也可能可见。用户提交前须单独确认；过滤器只拦截部分常见的个人信息和链接，不能保证完全识别。维护者应及时处理滥用及删除请求，禁止自动合并机器人 PR。

验证：`node --test scripts/correction-bank.test.mjs hfut-backend/src/question-corrections.test.mjs`；按 Smart learning checks 运行现有构建及浏览器测试。不要对生产账号进行批量测试。

## Cloudflare Bot Fight Mode

Actions 仅通过已启用的 `https://hfut-backend.a674155783.workers.dev/api/correction-jobs` 请求勘误队列，避免自定义域名区域的 Bot Fight Mode 对非浏览器请求发起质询。网站 API 域名保持原状。机器接口仍使用独立 Bearer Secret 校验，不开放匿名队列、不关闭安全防护；禁止重定向以免凭据被转发。若运行失败，检查状态码及 CF-Ray、cf-mitigated 日志（不输出密钥或用户内容）。

## 勘误采纳通知

登录并确认账号协议的用户进入题库首页时，读取本人的最近 100 条勘误记录；仅 status=merged 的未读记录显示感谢通知。无需启用学习记录云同步，无后台轮询，五分钟内复用检查结果（失败时静默）。点击查看或关闭后，将对应记录 ID 保存到当前浏览器按账号隔离的已读集合；以后新采纳的记录仍可显示。已读状态不跨设备同步。入口 `#/account?section=corrections` 在勘误列表加载后定位并聚焦「我的勘误」。采纳表示审核通过，不代表前端新版本已发布。
