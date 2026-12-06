# 社区题库投稿与通用注册表

用户从题库广场选择「贡献题库」，上传 Qbank JSON 或选择已导入的本地自定义题库；Excel / Word 先走已有本地导入器。无需 GitHub 账号。学习通刷题助手 0.1.3 及以上支持一键交接：主动授权 Qbank 站点后，将题库草稿暂存于新标签页 sessionStorage（24 小时有效），自动进入投稿表单。不会自动提交、上传答题记录或预先勾选授权；也可继续手动导出 JSON。投稿支持五种题型、章节、来源、许可和自定义署名（最多 24 个字符，留空则显示为匿名用户）。当前限制 1–2000 题、规范化后最多 5 MB，不支持图片附件；特殊材料仍由维护者处理。不超过 1.5 MB 的投稿继续保存在主表单行；更大的投稿自动按完整题目拆成不超过 300 KB 的 D1 分片，最多 32 片。审核任务按序读取分片，逐片及整体校验 SHA-256 后还原为原始投稿；分片写入与主记录使用同一个 D1 batch 事务，失败不会留下半套投稿。直接 JSON 必须有明确答案，本地导入过的题库须对照原文件确认答案，旧导入器可能补默认值。重复题保留并报告，答案冲突禁止投稿；机器人 PR 附带现有题库同名及题干文本重合提示（非完整语义比对）。无解析可投稿；不自动猜测答案。

## 维护者启用（后端手动部署）

1. 备份 D1，先执行：
   `cd hfut-backend && npx wrangler d1 execute hfut-db --remote --file=./migrations/0008_bank_contributions.sql`
   再执行新增分片表迁移：
   `cd hfut-backend && npx wrangler d1 execute hfut-db --remote --file=./migrations/0011_bank_contribution_chunks.sql`
2. Worker 复用现有 QBANK_CORRECTION_SECRET，确认密钥已配置后手动部署 Worker。
3. Actions 复用 QBANK_CORRECTION_SECRET 和 QBANK_CORRECTION_GITHUB_TOKEN（仅本仓库 Contents / Pull requests 读写），保留 QBANK_CONTRIBUTIONS_ENABLED=true。另创建仅本仓库 Actions: Read and write 的细粒度 PAT，将其配置为 Worker Secret `QBANK_CONTRIBUTION_DISPATCH_TOKEN` 后重新部署；不要复用有 Contents 写权限的机器人 PAT。投稿成功后尝试自动启动 Bank contribution PRs；GitHub 每 10 分钟独立检查积压，手动 Run workflow 仍可立即恢复。
4. 先用独立测试账号提交一份无个人信息、可公开的测试题库，确认 PR 的注册表和数据正确、CI 通过；不要合并无意义测试题库。合并 PR 后确认 main 推送触发工作流、状态同步；仅关闭而未合并的 PR 由定时或手动检查同步。
5. 审核者必须核对来源、许可、正确答案、与已有题库重叠；不自动合并。通过正常 Release Please 发布前端，构建内容指纹自动更新缓存。

注册表 hfut-quiz_cf/src/config/community-banks.json 和 public/community-<投稿编号>.json 共同构成正式数据。新题库稳定 ID 为 COMM-<投稿编号>-Q<序号>；追加题目时不得重新编号，章节 ID 也必须保持稳定。旧题库没有迁移；社区题库支持原有解析勘误流程。Worker 对新增社区科目从固定可信 GitHub main 注册表读取、缓存 5 分钟，已部署清单兜底，未知科目失败关闭；因此新题库合并后不必逐门重新部署 Worker。网络失败时未缓存的新科目暂不能云同步。队列每次只处理一份待审投稿，避免注册表冲突。GitHub PR 是公开的，包括审核前资料。账号撤回会取消未进入审核的记录，注销删除关联队列；已经公开的内容需要人工处理，无法保证删除所有副本。

## 当前边界

当前自动流程支持新社区题库和现有题库增量投稿，不自动生成解析，也不自动重写既有题库。用户可通过账号与数据查看状态，待处理时撤回；已进入处理需要联系维护者。后端与前端启用顺序必须为 D1 迁移、Worker、前端、工作流变量。

## GitHub Issue 快速投稿

在 [Issue 模板选择页](https://github.com/Junpgle/HFUT-QuestionBank/issues/new/choose) 选择「贡献新题库」或「补充已有题库」，填写课程、来源和分享授权，直接上传 Qbank JSON（或仅包含一个 JSON 的 ZIP）。题量、重复和答案检查由机器人完成。公开 Issue 的 GitHub 用户名、附件与讨论均公开；题库署名可自定义（最多 24 个字符），留空则在题库中显示为“匿名用户”，但不会隐藏 Issue 页面的 GitHub 身份。

工作流 `Issue bank contribution PRs` 在创建或编辑投稿 Issue 时运行，复用 `QBANK_CORRECTION_GITHUB_TOKEN` 的 Contents/Pull requests 读写权限，使用工作流自身的 issues:write 权限回复 Issue，无需增加 PAT 的 Issue 权限或重新部署 Worker。设置 `QBANK_ISSUE_CONTRIBUTIONS_ENABLED=false` 可关闭渠道。仅下载 GitHub 公开附件，限制下载及解压大小，不执行用户内容。每人最多一份待审 PR，全站最多五份 Issue 投稿 PR；并发审核可能发生注册表冲突，须人工解决，不自动合并。若附件或格式有误，可编辑原 Issue 重新触发；已有 PR 不会自动覆盖。

新题库使用由仓库名及 Issue 编号派生的稳定 ID。网页和 Issue 增量投稿共用独立增量注册表及去重机制，支持全部在架科目，保留历史 ID、章节及逐次来源与授权。ZIP 不落盘解压；Excel/Word 先在网站导入并导出 JSON。公开附件无法访问、图片题或超大题库联系维护者。合并后沿用现有发版流程；PR 通过 Closes 关联 Issue。

## 增量投稿

选择补充任意在架内置或社区题库。原始题库文件不改动，新增题通过 `bank-supplements.json` 注册和 `public/supplement-<科目>.json` 加载；稳定 ID 为 `SUP-<科目>-<投稿编号>-Q<原投稿序号>`。同题干同答案（含选项重排）自动跳过，同题干但选项或答案不一致的题目也跳过且提示审核，不覆盖原答案。新增题沿用匹配章节或追加新章节，接入学习记录、云同步、错题榜及勘误。没有新增题时关闭网页投稿并显示原因，Issue 则回复检查结果，不创建空 PR。沿用 0008 队列 JSON payload，无新增数据库迁移，但需要重新部署 Worker；增量使用独立 `/api/bank-contributions/append` 接口，旧后端会拒绝，避免误当新题库。

## 投稿接口限流

Worker 使用 Cloudflare 原生 Rate Limiting bindings，在 `wrangler.toml` 配置两个独立命名空间。普通新建/增量投稿、历史查询、撤回共用 IP 20 次/60 秒及已签名验证用户 ID 5 次/60 秒额度；失败请求也计入相应限额。IP 检查位于 JWT 校验之前，用户检查位于账号及隐私 D1 查询之前。只使用 Cloudflare 的 CF-Connecting-IP，不接受 X-Forwarded-For 自报地址。机器人队列接口使用独立 IP 计数键（20 次/60 秒），仍必须通过机器人密钥校验。OPTIONS 与其他站点 API 不限流。超限返回 429、Retry-After: 60、不可缓存提示；绑定异常时仅投稿相关接口返回 503，避免无保护放行。每天每账号最多成功投稿 3 次的 D1 硬限制不变。

原生限流不需要额外 D1/KV 写入或新迁移；随 Worker 部署自动配置绑定（Wrangler >= 4.36，当前锁定版本 4.59.2）。计数按 Cloudflare 数据中心近似生效，不是全球精确硬上限；同一出口 IP 的校园网用户可能共享额度，可按实际使用情况调整。如果要在请求进入 Worker 前拦截流量，还需要在自定义域名的 Cloudflare WAF 配置边缘限速；原生绑定不能阻止已进入 Worker 的请求消耗请求额度。此变更不代替 GitHub Issue 渠道防刷。

## 事件驱动审核与低频定时补偿

网站和扩展投稿在 D1 成功入队后，由 Worker 调用固定的 GitHub workflow_dispatch API（main 分支），不传题目、用户 ID 或其他凭据。仅成功入队才触发，未授权、格式错误、限流或重复投稿均不会启动工作流。Worker 对网络异常、超时及 GitHub 5xx 等暂时性错误最多尝试 5 次（总预算 12 秒），请求使用兼容旧 Workers 的 redirect: manual，显式拒绝 3xx 且不转发令牌；401、普通 403、404 等错误不盲目重试；限流遵循 Retry-After/重置时间，较长等待交给定时补偿。失败不撤销已保存投稿。Workers Logs 记录受控错误类别、次数与 HTTP 状态，不记录密钥、响应正文、题目或用户信息。维护者仍可手动运行 main 工作流立即恢复。

本仓库 `contribution/bank-*` 审核 PR 合并后由 main 的 push 事件自动触发同一工作流；仅关闭未合并时由定时或手动检查同步。不再依赖公开仓库受限的 pull_request_target 事件，仅检查并执行可信 main 中的脚本，不 checkout PR 代码。工作流并发串行、队列始终从 D1 重新读取；已有待审 PR 时不创建下一份，自动拒绝无新增题目后继续处理直到队列空或出现下一份待审 PR。GitHub Actions 每 10 分钟（UTC）直接检查已有鉴权队列接口，不依赖 Worker 的 Actions PAT；空队列不 checkout、不安装依赖、不执行审核脚本。存在 pending/processing/review 时复用原有串行工作流，恢复未完成任务并同步已关闭 PR。每次 main 推送（包括 PR 合并和配置变更）均执行轻量队列检查。GitHub 定时执行可能延迟，且仍依赖机器人审核密钥、启用变量及 D1 可用性；不可用时可手动恢复。GitHub Issue 投稿与解析勘误工作流不变。

网页、扩展和 Issue 投稿机器人统一使用包含课程名称与本次新增题量的 Conventional Commits 标题，例如 `feat(banks): 新增《思想道德与法治》题库（988 题）`、`feat(banks): 补充《计算机网络》题库（新增 12 题）`；新分支的提交信息与 PR 标题一致，便于自动生成发布日志。审核流程不变。

## GitHub 共同作者（网页及扩展投稿）

公开署名时可选填 `https://github.com/用户名`，并单独确认本人账号及公开署名授权；匿名投稿不能填写。后端将主页与授权保存在既有 D1 投稿 JSON，无新增迁移。审核机器人通过固定 GitHub API 核对个人账号存在性，使用公开数字 ID 和 login 构造 `ID+LOGIN@users.noreply.github.com`，为新题库及增量投稿的 Git 提交和 PR 正文末尾附加 `Co-authored-by`。不获取私人邮箱，不自动合并，也不验证账号实际控制权。无效账号会提示重新投稿；GitHub API 暂时失败保留队列重试。维护者 squash 合并时应保留共同作者尾注（尤其 PR 有多个提交时），避免丢失主分支贡献记录。旧投稿、匿名和未填写主页的投稿保持原署名方式。
