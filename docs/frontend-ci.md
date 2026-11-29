# 前端 CI、PR 预览与正式发布

只管理 hfut-quiz_cf 前端。现有 Worker 构建检查及手动 Worker 部署、D1 迁移、SystemConfig 版本通知均保持原样。

## 启用前检查

本 PR 默认不修改现有 Cloudflare Pages 控制台配置，三个 GitHub 仓库 Variables 默认均未启用。现有 question-bank 项目仍由 Git 集成自动构建，须在迁移时关闭重复部署。

1. 在 GitHub Settings → Secrets and variables → Actions 配置 CLOUDFLARE_ACCOUNT_ID 与 CLOUDFLARE_API_TOKEN（只授予目标账号的 Cloudflare Pages Edit，不授予 Worker/D1 权限）。也可配置在对应 GitHub Environment。创建 frontend-production、frontend-preview Environment；生产环境建议设置 main 分支限制及人工审核（确保 Worker 已手动部署）。
2. Cloudflare Pages → question-bank → Settings → Builds & deployments：保留生产分支 main；关闭自动 production 部署与所有自动 preview 分支构建。Git 集成项目仍可通过 Wrangler 直接部署，无需迁移域名。
3. 设置仓库 Variables QBANK_RELEASE_ENABLED=true、QBANK_FRONTEND_DEPLOY_ENABLED=true、QBANK_PREVIEW_DEPLOY_ENABLED=true；不要在关闭旧自动部署之前启用新生产发布。首次需要在 Actions 手动运行 Frontend Release Please 生成发布 PR，合并后触发新版本部署。已有正式版本仅在需要补发时手动运行 Deploy frontend release。
4. 默认 GITHUB_TOKEN 需要仓库 Actions 设置允许创建 PR。可选 RELEASE_PLEASE_TOKEN 采用细粒度 PAT 让机器人创建的 PR 触发 CI；不需要 Cloudflare Token 用于 Release Please。
5. 仓库内 PR 预览默认连接正式 Worker（https://worker.junpgle.me/api），可完整测试登录、题库、云同步及统计。维护者需手动部署包含 preview-origin.js 的 Worker，CORS 仅允许 https://pr-<编号>.question-bank-456.pages.dev。若需要隔离测试数据，可配置 QBANK_PREVIEW_API_BASE 为独立 HTTPS 测试 API。无效配置拒绝请求；外部 Fork PR 仅构建、不自动发布，以免未审查代码接触正式账号。

## 触发规则

- 普通分支 push：不由新工作流直接部署。
- PR opened/synchronize/reopened：只读构建独立预览产物；仓库内 PR 成功后 workflow_run 只发布静态文件（外部 Fork PR 仅构建），固定使用 pr-编号 分支，不检出或执行 PR 源码。Cloudflare 为每个分支分配独立预览地址。
- main push：现有 CI + Release Please。按前端目录的 Conventional Commits 维护版本。自动发版 PR 不生成预览。
- 合并发版 PR：Release Please 创建 Tag/Release，随后调用生产前端部署。部署时重新查询最新正式 Release，校验 tag 对应提交属于 main、前端 package.json 版本一致，运行测试，发布前再次查询版本。手动补发同样只部署最新正式 Release。
- Worker 和 D1 不执行自动部署或迁移。前后端有不兼容变更时，先手动部署兼容后端，再批准前端生产环境发布。生产前端部署不自动修改 D1 版本通知。

## 版本号

以 hfut-quiz_cf/package.json 为前端版本唯一源码，Release Please 同步 lockfile 和 manifest；CURRENT_APP_VERSION 直接读取 package.json。新日志写入 hfut-quiz_cf/CHANGELOG.md，历史 docs/changelog.md 保留。5.5.0 为迁移基线，不创建虚假的历史 Release。首次发版应人工核对版本号。

## 安全与限制

预览禁用新 Service Worker 注册；默认请求生产 API，登录、同步、答题统计及浏览量可能实际写入生产数据，建议使用专用测试账号；不同预览 origin 与主站浏览器存储分离。发布任务不执行 PR 提供的脚本，只上传静态文件，并拒绝 Workers / Functions 文件。Cloudflare Token 只出现在可信发布任务。预览可能保留旧版本，关闭 PR 不自动删除 Cloudflare 历史部署；可在 Pages 控制台删除。不能将预览视为对恶意代码的绝对隔离。上线前检查 CI、实际 Pages 地址、缓存和前后端兼容性，必要时使用 Cloudflare Pages 回滚功能。

## 发布工作流维护与补发

Release Please 调用可复用部署工作流时显式传递两个 Cloudflare Secrets，不传递其他凭据。修改 deploy-frontend.yml 并推送 main 时会重新部署最新正式 Release（不是 main 的未发布代码），用于验证部署配置和恢复失败的发布；也可手动运行 Deploy frontend release。凭据缺失时立即停止上传。

## 正式站冒烟测试

先通过 Cloudflare Pages API 校验 canonical_deployment 为 production、状态 success、提交 SHA 与正式 Release 一致且绑定 qbank.junpgle.me；再通过部署专属 pages.dev URL 检查 HTML 引用的构建资源。正式自定义域名单独检查：HTTP 200 必须引用相同资源；HTTP 403 记录警告并要求人工浏览器核验（Bot Fight Mode 等可能拦截 CI），不是自定义域名访问成功的证明；其余非 200 状态仍失败。不关闭防护、不对生产后端发起测试请求。
