# 同步与后端机制

[返回项目首页](../README.md) · [文档目录](README.md)

## HFUT-CS-Online 扩展账号云同步

本项目的 Cloudflare Worker 后端也为独立项目 [HFUT-CS-Online-Sync-Extension](https://github.com/Junpgle/HFUT-CS-Online-Sync-Extension) 提供**可选的账号同步服务**。

- 复用 Question-Bank 原有的用户名、bcrypt 密码验证、邮件激活和 30 天 JWT，无需注册第二套账号；浏览器扩展需单独登录一次。
- `https://worker.junpgle.me/api/site-sync/exchange`：受现有 JWT 中间件保护，双向合并题目状态、阅读位置和课程同步控制。对同一用户使用乐观并发版本检查，防止不同设备覆盖更新。
- `POST /api/site-sync/course`：禁用或恢复指定课程同步；`DELETE /api/site-sync`：删除当前登录用户的全部独立云学习记录。
- 数据独立保存在 D1 的 `SiteSyncState` 表，不修改已有的 `UserProgress`、`Users` 等题库业务表。
- 扩展独立云同步默认关闭，只有用户主动登录后才上传学习记录；JWT 留在扩展本地存储，明文密码不持久保存。
- 服务每个账号的学习快照上限约 190 KB，支持登录后手动同步，前端正常使用浏览器存储且服务器故障时不丢失已有本地记录。
- 仅允许指定浏览器扩展来源与题库现有前端域名；所有读写仍必须验证 JWT，CORS 不是身份认证替代品。

数据库迁移语句已附于 `hfut-backend/schema.sql`，线上 D1 `hfut-db` 已新增该表。扩展的 Microsoft Edge 商店正式包需由扩展项目另行提交更新和审核，详情见扩展的 [隐私政策](https://github.com/Junpgle/HFUT-CS-Online-Sync-Extension/blob/main/PRIVACY.md)。

## 账号安全与密码重置

相关 API：`POST /api/password-reset/request`（提交邮箱获取验证码，统一响应不透露账号是否存在）和 `POST /api/password-reset/confirm`（提交邮箱、验证码及新密码）。数据库中的 `PasswordResetRequests` 独立保存验证码的 HMAC 摘要、有效期及错误次数；`PasswordResetIpRate` 使用带密钥摘要限制异常请求，不存储明文来源 IP。密码仍按 bcrypt 保存；重置流程不会读取或删除题库成绩及 HFUT-CS-Online 学习记录。

线上 D1 `hfut-db` 已增加上述两张表及 `Users.token_version` 列，原有账号无需重新注册。

## Cloudflare 每日资源保护

后端使用 Worker Cron 按北京时间分时监控：08:00–23:59 每 15 分钟一次，00:00–07:59 每小时一次，每日共 72 次；对应 UTC Cron 为 `*/15 0-15 * * *` 和 `0 16-23 * * *`。每次读取 Cloudflare GraphQL Analytics，并将当日保护状态写入 KV（绑定 `RESOURCE_GUARD`）。监控覆盖账号级 Workers 请求量、D1 行读取量和行写入量；按实际使用率与全天使用趋势的较高值分级，避免等到硬额度耗尽才降级。

启用前必须在 Cloudflare Worker `hfut-backend` 的 Settings → Variables and Secrets 中配置 Secret：

- 名称：`QBANK_CF_ANALYTICS_TOKEN`
- 权限：仅目标 Cloudflare Account 的 **Account Analytics → Read**
- 另有非敏感变量 `QBANK_CF_ACCOUNT_ID`，由 `wrangler.toml` 配置。

没有 Analytics Token 时，监控状态会显示 `monitorReady=false`，不会假装已完成监控；配置后 Cron 才能自动更新额度状态。不要把 Token 放进前端、Git 仓库或日志。

保护等级：

| 等级 | 触发参考 | 措施 |
|---|---:|---|
| 预警 | 80% | 停止站点统计、在线人数、排行榜、心跳、版本检查和共享答题统计；普通进度同步仍可继续 |
| 同步暂停 | 85% | 暂停普通进度、智能学习、学习时长及扩展云同步 |
| 非核心暂停 | 90% | 暂停投稿和题目勘误处理；登录、注册、邮箱验证继续开放 |
| 核心保护 | 95% | 保留登录、注册、邮箱验证、密码找回及必要账号安全操作；暂停其他非核心 API |

注册与邮箱验证属于账号基础服务，在 L0–L4 所有资源保护等级下均不会被资源保护中间件主动拦截。该豁免不代表底层 D1 或 Resend 服务在硬额度耗尽、故障或外部限流时仍可成功；实际服务不可用时仍应返回明确错误，不能伪装成功。

隐私政策与服务条款正文随前端静态资源发布，无需 Worker 在线读取。客户端优先读取登录时缓存于 `localStorage.user_info.privacy` 的当前版本授权记录：若记录有效，Worker 暂不可用时沿用该记录继续本地学习，不要求重复授权；但本地缓存不能单独作为云端数据处理授权，云同步、共享统计和学习时长上传必须暂停，直到 Worker 在线确认服务端授权。若本机没有当前版本的授权记录且 Worker 不可用，客户端展示离线授权确认，让用户阅读本地政策后选择仅本地使用，并将 `localOnly` 标记保存在当前浏览器；该记录只解锁本地学习和静态在线题库，不代表同意云端处理，也不启用跨境处理或云同步。后端恢复后重新核实：服务端确认授权则按服务端选择恢复；若只有本地授权，则继续本地模式，用户可在账号管理中在线确认后再启用云同步。

同一天内保护等级只升不降，避免反复启停。额度按 Cloudflare UTC 日期计算，在 UTC 00:00（北京时间 08:00）后自动恢复；监控白天超过 40 分钟未刷新、凌晨超过 2 小时未刷新时，至少暂停云同步。由凌晨切换到白天时，若最后一次成功检查发生在凌晨，则给予 75 分钟交接宽限，避免 08:00 的小时级调度被误判为失联。客户端仅在服务端确认后才清除待同步记录，保护期间所有学习数据继续写入本地，恢复后再增量补传。

认证中间件缓存已验证的账号状态以减少 D1 读取。D1 暂时不可用时，已验证且仍在短时容错窗口内的 JWT 不会被误判为过期；无法确认身份时返回 503，而不是 401，避免客户端错误清除登录状态。登录在保护等级升高时跳过首次进度、在线人数和版本信息聚合查询，优先签发会话。

## 智能学习同步

同步接口禁止 PWA 缓存，返回用户 ID 用于客户端校验；升级时应先部署兼容的 Worker。

部署前先应用 D1 迁移 `hfut-backend/migrations/0001_smart_learning.sql`（先备份数据库），再部署 Worker 和前端。算法测试：`cd hfut-quiz_cf && node --test src/learning/scheduler.test.js`。本地记录不应因同步失败而删除。


### 智能学习低频同步
本地即时保存；30 秒无新增、首条未同步事件满 5 分钟、累计 50 条、退出/页面隐藏且有待同步记录时触发。进入页面拉取冷却 5 分钟，无变化不轮询；失败退避 30 秒起、最长 30 分钟。`POST /api/learning/exchange` 一次上传最多 50 条并增量拉取最多 200 条，旧 GET/POST 接口保留，404/405 时暂时兼容回退。关闭页面的 keepalive 上传为尽力而为，本地事件仅在确认后标记已同步。新接口无需新增 D1 迁移，需先部署 Worker。

### 普通题库进度同步协议 v2
普通题库使用 `/api/sync-all` 的 `progressOps` 增量字段，客户端持久化按账号的待确认变更，服务器 CAS 合并 `UserProgress`，上传同时拉取，恢复/备份均为双向同步。旧客户端快照仅做非破坏性并集，无法表达删除；应更新前后端。新版后端无需额外 D1 表迁移。原已被覆盖的历史记录不会凭空恢复，请保留其他设备和备份。云端历史仍保留最近500条，自定义题库仅本地。

### 智能学习共享答题统计
智能学习完成客观作答后写入普通刷题状态及历史，并复用 `/api/sync-all` 批量统计；即时和跨天复习均计数，不按日期或题目去重。首次看答案不计，主观自评及提示辅助仅更新个人记录；实际答对但自评蒙对按客观正确统计、个人记忆按自评处理。每次作答 UUID 由 D1 唯一键和触发器去重，重复请求不会重复计数。部署新版前执行 `npx wrangler d1 execute hfut-db --remote --file=./migrations/0002_question_attempt_receipts.sql`。排行榜人数仅从新版统计开始，旧版计数保留。

### 首页站点统计
首页展示今日独立访客、累计浏览量和累计注册人数。每次打开或刷新正式站点计一次浏览量，包含游客；同一页面的网络重试通过独立访问 ID 去重，内部切换与答题不计入浏览量。今日访客使用浏览器本地持久化的随机匿名标识，按北京时间日期去重；同一浏览器当天多次访问只计一人，不与账号绑定。注册人数只统计已完成邮箱验证的账号。

正式站点加载时以一次公开 POST 请求返回统计，不定时轮询；本地开发环境使用只读 GET，不计入正式浏览量。累计浏览量和注册人数使用最近一次成功获取的缓存，首次未取得数据时显示「获取中」。今日访客仅从新功能上线后开始累计，旧页面访问记录无法反推出历史独立访客。该指标代表浏览器访客而非精确自然人数，也不作为防机器人流量分析。

新部署需按迁移顺序应用 `hfut-backend/migrations/0003_site_metrics.sql`、`hfut-backend/migrations/0012_d1_read_optimization.sql` 和 `hfut-backend/migrations/0016_site_daily_visitors.sql`，然后部署 Worker。已有生产库只需补执行尚未应用的 0016。
