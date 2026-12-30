# 前端 CI、PR 预览与正式发布

管理 hfut-quiz_cf 前端正式发布及可选的 SystemConfig 版本通知同步。D1 迁移保持手动操作；当 `hfut-backend/migrations/` 变更时，`deploy-backend.yml` 会阻止自动部署 Worker，要求先手动迁移再通过 `workflow_dispatch` 部署。

## 启用前检查

本 PR 默认不修改现有 Cloudflare Pages 控制台配置，三个 GitHub 仓库 Variables 默认均未启用。现有 question-bank 项目仍由 Git 集成自动构建，须在迁移时关闭重复部署。

1. 在 GitHub Settings → Secrets and variables → Actions 配置 CLOUDFLARE_ACCOUNT_ID 与 CLOUDFLARE_API_TOKEN（只授予目标账号的 Cloudflare Pages Edit，不授予 Worker/D1 权限）。也可配置在对应 GitHub Environment。创建 frontend-production、frontend-preview Environment；生产环境建议设置 main 分支限制及人工审核（确保 Worker 已手动部署）。如需自动清理自定义域名异常缓存，另建并配置 `CLOUDFLARE_CACHE_PURGE_TOKEN`（见下文「自定义域名资源校验与缓存清理」），不要扩大原 Pages Token 权限。
2. Cloudflare Pages → question-bank → Settings → Builds & deployments：保留生产分支 main；关闭自动 production 部署与所有自动 preview 分支构建。Git 集成项目仍可通过 Wrangler 直接部署，无需迁移域名。
3. 设置仓库 Variables QBANK_RELEASE_ENABLED=true、QBANK_FRONTEND_DEPLOY_ENABLED=true、QBANK_PREVIEW_DEPLOY_ENABLED=true；不要在关闭旧自动部署之前启用新生产发布。首次需要在 Actions 手动运行 Frontend Release Please 生成发布 PR，合并后触发新版本部署。已有正式版本仅在需要补发时手动运行 Deploy frontend release。
4. 默认 GITHUB_TOKEN 需要仓库 Actions 设置允许创建 PR。可选 RELEASE_PLEASE_TOKEN 采用细粒度 PAT 让机器人创建的 PR 触发 CI；不需要 Cloudflare Token 用于 Release Please。
5. 仓库内 PR 预览默认连接正式 Worker（https://worker.junpgle.me/api），可完整测试登录、题库、云同步及统计。维护者需手动部署包含 preview-origin.js 的 Worker，CORS 仅允许 https://pr-<编号>.question-bank-456.pages.dev。若需要隔离测试数据，可配置 QBANK_PREVIEW_API_BASE 为独立 HTTPS 测试 API。无效配置拒绝请求；外部 Fork PR 仅构建、不自动发布，以免未审查代码接触正式账号。

## 触发规则

- 普通分支 push：不由新工作流直接部署。
- PR opened/synchronize/reopened：只读构建独立预览产物；仓库内 PR 成功后 workflow_run 只发布静态文件（外部 Fork PR 仅构建），固定使用 pr-编号 分支，不检出或执行 PR 源码。Cloudflare 为每个分支分配独立预览地址。
- main push：现有 CI + Release Please。按前端目录的 Conventional Commits 维护版本。自动发版 PR 不生成预览。
- 合并发版 PR：Release Please 创建 Tag/Release，随后调用生产前端部署。部署时重新查询最新正式 Release，校验 tag 对应提交属于 main、前端 package.json 版本一致，运行测试，发布前再次查询版本。手动补发同样只部署最新正式 Release。
- Worker 和 D1 不执行自动部署或迁移。前后端有不兼容变更时，先手动部署兼容后端，再批准前端生产环境发布。启用版本通知同步后，只有正式前端部署验证成功才更新 D1 的 app_version 记录。

## 版本号

以 hfut-quiz_cf/package.json 为前端版本唯一源码，Release Please 同步 lockfile 和 manifest；CURRENT_APP_VERSION 直接读取 package.json。新日志写入 hfut-quiz_cf/CHANGELOG.md，历史 docs/changelog.md 保留。5.5.0 为迁移基线，不创建虚假的历史 Release。首次发版应人工核对版本号。

## 安全与限制

预览禁用新 Service Worker 注册；默认请求生产 API，登录、同步、答题统计及浏览量可能实际写入生产数据，建议使用专用测试账号；不同预览 origin 与主站浏览器存储分离。发布任务不执行 PR 提供的脚本，只上传静态文件，并拒绝 Workers / Functions 文件。Cloudflare Token 只出现在可信发布任务。预览可能保留旧版本，关闭 PR 不自动删除 Cloudflare 历史部署；可在 Pages 控制台删除。不能将预览视为对恶意代码的绝对隔离。上线前检查 CI、实际 Pages 地址、缓存和前后端兼容性，必要时使用 Cloudflare Pages 回滚功能。

## 发布工作流维护与补发

Release Please 调用可复用部署工作流时显式传递 Pages 凭据及可选的独立 D1、缓存清理 Token，不传递其他凭据。修改 deploy-frontend.yml 并推送 main 时会重新部署最新正式 Release（不是 main 的未发布代码），用于验证部署配置和恢复失败的发布；也可手动运行 Deploy frontend release。凭据缺失时立即停止上传。

## 正式站冒烟测试

先通过 Cloudflare Pages API 校验 canonical_deployment 为 production、状态 success、提交 SHA 与正式 Release 一致且绑定 qbank.junpgle.me；再通过部署专属 pages.dev URL 检查 HTML 引用的构建资源。正式自定义域名单独检查：HTTP 200 必须引用相同资源；HTTP 403 记录警告并要求人工浏览器核验（Bot Fight Mode 等可能拦截 CI），不是自定义域名访问成功的证明；其余非 200 状态仍失败。不关闭防护、不对生产后端发起测试请求。

### 自定义域名资源校验与缓存清理

部署完成并确认自定义域名引用新入口后，会逐个请求本次 `dist/assets` 中的全部构建文件（JS/CSS），校验 HTTP 200 且 Content-Type 不是 `text/html`（JS 必须包含 javascript、CSS 必须为 text/css）。Cloudflare Pages 的 SPA 回退页可能在部署切换瞬间以 HTTP 200 返回 `index.html`，并被 `/assets/*` 的 `immutable` 规则缓存在边缘节点；这种情况会被判定为异常资源。

发现异常时脚本会按 URL 调用 Cloudflare `purge_cache` 清理对应 Zone 的异常缓存，并在清理后轮询复检直到恢复；复检仍异常则发布任务失败。调用缓存清理接口需要独立的 `CLOUDFLARE_CACHE_PURGE_TOKEN` Secret：在 Cloudflare API Tokens 中创建仅限 `junpgle.dev`、`junpgle.me` 两个 Zone 的 Zone→Zone Read 与 Zone→Cache Purge 权限 Token，并配置到仓库或 `frontend-production` Environment；不要复用或扩大 Pages Token。未配置该 Token 时，若部署检查全部正常仍可继续；一旦发现异常资源会明确报错并阻止静默成功。自定义域名对 CI 返回 HTTP 403 时按现有规则视为安全过滤并跳过对应资源校验。

## 自动同步后端版本通知（可选）

1. 在 Cloudflare API Tokens 创建独立的 Account → D1 → Edit（D1 Write）Token，限制为目标账号；不要扩大原 Pages Token 的权限。
2. 在 GitHub Settings → Secrets and variables → Actions → Secrets 新建 `CLOUDFLARE_D1_API_TOKEN`（也可设在 frontend-production Environment）。复用已有 `CLOUDFLARE_ACCOUNT_ID`。
3. 在仓库 Variables 设置 `QBANK_VERSION_CONFIG_SYNC_ENABLED=true`，并保持正式前端发布开关已启用。未启用时不写入数据库。
4. 合并发版 PR 后，正式 Pages 部署及验证成功才执行同步；也可手动运行 Deploy frontend release 补发当前最新正式版本。缺少凭据、日志为空、发现更高版本或 D1 校验失败均报错，不静默成功。

仅操作 hfut-db 的 `SystemConfig` 表中 `key=app_version` 的一行：`value` 为正式 Release tag 去除 v 的版本号，`changelog` 为本次 GitHub Release 正文整理后的纯文本（去除提交链接，保留条目，常见标题中文化，不自动翻译正文），`updated_at` 为数据库实际修改时的 UTC 时间。同版本同日志重复执行不刷新时间。使用参数绑定、写前重新检查最新 Release 和当前 D1 版本、写后回读校验。不会部署 Worker、迁移 D1 或写入其他题库和用户记录。D1 Token 仍拥有目标账号 D1 写权限，务必作为 Secret 保管。公开版本接口可能有 300 秒缓存。

## 中文发布日志与 PR 合并流程

- 功能、题库或修复先创建独立分支及中文 Conventional Commits PR，同一功能的连续修订留在同一个 PR。CI 通过后 Squash merge，发布日志以 PR 为单位，保留作者、PR 链接及完整比较链接。
- 5.29.0 是迁移版本：5.28.0 之后的旧直接提交仍使用 `release-please-transition.json` 生成完整提交日志（中文分类）；不删除尚未发布的记录。manifest 更新后切换到 `release-please-config.json` 的 GitHub 原生日志。
- `.github/release.yml` 与 `.github/workflows/pr-label.yml` 控制题库更新、AI 解析、新功能、修复、性能、UI 等分类；社区公开署名与上游作者继续由题库注册表生成，不以 PR 作者替代。
- README 和历史贡献者同步创建文档 PR，不直接推 main；待审核 PR 不被自动覆盖。启用分支保护前需确认机器人可创建 PR、必需检查实际触发、发布 PR 能正常合并；Settings → Rules → Rulesets 可要求所有 main 更新经 PR。
- 正式 Release 仍由 Release Please 从合并的发布 PR 生成；Cloudflare 部署和 D1 版本通知继续使用正式 Release 内容，不重写已发布版本的更新正文。
