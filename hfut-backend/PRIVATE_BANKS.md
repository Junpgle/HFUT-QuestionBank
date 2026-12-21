# Qbank 私有题库分享与管理

私有题库面向所有登录用户开放创建和分享。题库正文不进入公开题库 JSON、社区题库注册表、前端静态资源或公开搜索结果。

## 功能

- 所有登录用户都可以上传 JSON、创建自己的私有题库，并更新或删除自己创建的题库。
- 创建者可以生成动态单次邀请码或静态共享邀请码、刷新动态码、撤销邀请码、查看授权用户并撤销单个用户的访问权限。
- 动态码每次刷新都会立即撤销旧动态码，且最多兑换一次；静态码不会自动刷新，可重复兑换，并可设置使用人数上限和有效期。
- 私有题库仅显示在创建者和已授权用户的「私有题库」列表中。
- 题库正文（题目、选项、答案、解析和章节内容）在 D1 中只保存密文；题库名称、分类、简介、图标、题目数量和版本等目录元数据以明文存储，但接口仅向创建者和当前授权用户返回。
- 私有题库继续使用原有题目 ID 前缀和学习记录同步，不需要为每个私有题库建立单独进度表。
- 撤销单个用户授权时，立即清理该用户尚未消费的一次性读取会话，并阻止后续读取和云同步；已同步的个人学习进度、答题历史与智能学习事件保留，重新授权后可以继续学习。删除题库时才会清理所有授权用户的关联数据。
- 删除题库时，服务端会清理所有授权用户的云端题目进度、匿名答题历史和智能学习事件；当前设备同步清理本地进度、答题记录、智能学习事件与相关草稿。
- 通用题库包导出/导入不会包含私有题库正文；用户仍可同步题目 ID、掌握结果和智能学习进度，但不会通过通用备份把私有题干和选项写入文件。

## 加密设计

### 上传

1. 浏览器读取用户选择的 JSON 文件，在内存中校验章节、题目和题目 ID。
2. 浏览器生成随机 AES-256-GCM 内容密钥，加密整份题库。
3. 浏览器生成一次性 P-256 ECDH 密钥对，与代码内固定的服务端公钥派生 HKDF 密钥，将内容密钥封装后上传。
4. Worker 使用 Cloudflare Secret Key 解开内容密钥封装并验证其格式，但不会解密题库正文。
5. D1 只保存题库密文、密文 IV、封装后的内容密钥和上传方临时公钥等加密材料。每个题库完整正文仍然只占一行，密文以 BLOB 保存，避免 Base64 体积膨胀。

### 读取

1. 浏览器为本次读取生成全新的临时 ECDH 密钥对和随机会话 ID。
2. Worker 检查账号授权，并将会话 ID 摘要写入一次性会话表；相同会话不能重复使用。
3. Worker 使用服务端私钥重新封装内容密钥，返回密文和封装材料，不返回题库明文或原始内容密钥。
4. 浏览器主线程只发起一次读取请求；本次临时 ECDH 密钥对在独立 Web Worker 内生成，私钥不可导出、不传回主线程。Worker 内完成密钥解封装、AES-GCM 解密和题库解析，解密会话只允许消费一次。
5. 完整题库明文、全文搜索索引和学习计算数据只驻留 Worker。主线程不接收完整题库 JSON，只按需接收当前练习题、搜索命中、少量相关题，以及速览视口附近正在展示的题目。搜索、易混题、相似题、速览筛选排序和智能学习均在 Worker 内本地完成，不增加这些操作的 API 请求。
6. 私有题库正文、题干或选项不写入 IndexedDB、localStorage、Cache API 或 Service Worker 缓存；不保存可恢复整套题目的断点续答快照或智能学习答题草稿；跳过列表只保存不含题目正文的题目 ID。
7. 答题历史只保留题目 ID 和答题结果，不包含题干、选项或用户答案；私有题库不进入公共 QuestionStats 和全站易错榜。完整解锁的私有题库可选择参与独立的内部易错统计：D1 保存题库 ID、题目 ID、随机答题回执 ID、正误、记录时间，以及按题库隔离的去标识化用户哈希（由服务端基于题库 ID、账号 ID 和服务端密钥计算，用于去重统计参与人数）；答错时可附带错选的选项字母（仅 `A-Z`，去重排序）。不保存明文账号 ID、题干、选项正文、标准答案或自由文本作答原文；该哈希属于伪名化标识，并非完全匿名化数据。只有题库创建者和当前有效授权成员可以查看汇总榜单，试用访问不提供内部统计接口。统计受账号「参与答题统计」开关和 statsEpoch 控制；关闭或撤回授权后不再接收新记录。题库版本更新时，仅保留更新预览中确认题目身份与答案均未变化的题目统计；答案修订、删除或无法匹配的题目会清理旧统计，避免把历史错误归到新内容。题库删除时记录随外键级联清理；撤销单个成员访问权限不会删除其已贡献的汇总记录。学习进度仍可云同步，但同步内容只有题目 ID、掌握结果和记忆调度事件，不包含题库正文。
8. 切换题库、退出或会话失效时终止 Worker，释放其运行环境；升级时清理旧版本遗留的私有题库明文缓存、断点续答快照和统计队列。

### 安全边界

- HTTPS 负责传输层加密；额外的 ECDH + HKDF + AES-GCM 应用层加密，确保能够解密 HTTPS 的代理抓包也只能看到题库密文和加密参数。
- D1 泄露时，题库正文仍为密文；服务端私钥由 Cloudflare Secret Key 管理，不进入 Git 仓库、前端构建产物或日志。
- 每次读取使用不同的临时客户端私钥、随机会话 ID 和派生密钥；会话 ID 只能消费一次，有效期为 2 分钟，过期会话由 Worker 定时清理。
- 这不是 DRM。Web Worker 能把完整题库和计算逻辑从主线程移开、缩小意外暴露面，但不是安全沙箱；拥有完整调试权限的授权用户仍可能调试 Worker、分析浏览器进程内存，或从当前展示题目、截图和录屏中获取内容。系统保护的是传输抓包、数据库静态数据和本地持久化缓存，不承诺阻止授权用户复制。
- 撤销授权会立即删除该用户尚未消费的读取会话，阻止后续读取和新的云同步；已有个人学习记录会保留，日后重新授权可继续。已经在某个打开的标签页中解密的题目无法远程回收，需关闭或刷新页面后才会失去访问能力。
- 浏览器应用无法对能够篡改页面 JavaScript 的主动中间人提供原生证书固定级别的保证；本方案假设前端代码通过可信 HTTPS 来源加载。若需要抵御恶意根证书代理同时篡改前端代码，需要原生客户端配合证书固定或独立可信代码完整性机制。

## 密钥配置

前端公钥固定在：

`hfut-quiz_cf/src/utils/privateBankCrypto.js`

生产 Worker `hfut-backend` 当前已配置 `QBANK_PRIVATE_BANK_ECDH_PRIVATE_KEY`，类型为 Cloudflare `secret_key`，算法为 P-256 ECDH，权限仅为 `deriveBits`；前端固定公钥已与该密钥对匹配。私钥由 Cloudflare 托管，不进入 Git 仓库。

仓库保留 `npm run private-bank-key` 作为**首次初始化或尚无任何私有题库数据时**的备用生成工具。它会生成新的 P-256 密钥对、更新前端公钥，并把 PKCS#8 私钥 Base64 写入 Git 忽略的 `private-bank-ecdh-private-key.txt`；脚本输出的后续步骤使用 `secret_text` 方式配置，Worker 代码同时兼容 `secret_key` 与 `secret_text` 两种绑定。

**当前已经配置好生产密钥，不要再运行该脚本。** 已有私有题库后禁止直接重新生成密钥或替换 Worker Secret：旧题库的内容密钥仍由旧服务端密钥封装，直接轮换会导致所有旧题库无法读取。密钥轮换必须先使用旧密钥逐条重新封装 D1 中所有题库的内容密钥，验证完成后才能同步替换新密钥与前端公钥。

**绝对不要**把私钥文件、Base64 私钥、终端输出或任何私钥内容提交到 Git，也不要放入 `wrangler.toml`、普通 Worker vars 或前端代码。

## 数据库与部署

迁移文件：`hfut-backend/migrations/0010_private_banks.sql`

生产 D1 当前已有 0001–0009 的业务表，但没有 `d1_migrations` 迁移记录表。因此不要直接运行 `wrangler d1 migrations apply`，否则 Wrangler 可能尝试重放旧迁移。PR 合并后先确认私有题库表不存在，再只执行本次 0010 SQL：

```bash
cd hfut-backend
npx wrangler d1 execute hfut-db --remote --command "SELECT name FROM sqlite_master WHERE type='table' AND name='PrivateBanks'"
# 确认上一步无结果后，只执行本次迁移
npx wrangler d1 execute hfut-db --remote --file=migrations/0010_private_banks.sql
npm run deploy
```

先迁移 D1，再部署 Worker；不要在 PR 合并前对生产库执行迁移。

Worker 使用 Cloudflare 原生限流绑定 `QBANK_PRIVATE_BANK_WRITE_LIMIT`，并沿用资源保护机制：资源达到 80% 预警线时，私有题库读取和管理操作会暂停，以保护 D1 免费额度。一次性读取会话由 Worker 定时任务清理。

### 内部易错榜迁移

私有题库内部易错榜使用独立表 `PrivateBankAttemptReceipts`，不复用公共统计表。新增迁移为 `migrations/0015_private_bank_error_ranking.sql`。生产 D1 没有完整的 `d1_migrations` 历史记录，因此继续按单文件方式执行，不要运行 `wrangler d1 migrations apply`：

```bash
cd hfut-backend
npx wrangler d1 execute hfut-db --remote --file=migrations/0015_private_bank_error_ranking.sql
```

该迁移已于 2026-12-07 应用到生产 D1，并验证统计表、排序索引及题库版本更新清理触发器均存在。

易错项统计（仅存储答错时的选项字母 `answer_key`）新增迁移为 `migrations/0022_private_bank_option_stats.sql`，部署前同样按单文件方式执行：

```bash
cd hfut-backend
npx wrangler d1 execute hfut-db --remote --file=migrations/0022_private_bank_option_stats.sql
```

### 历史答题统计迁移（0025）

题库升级不再无条件清空整套历史易错统计。前端更新预览会把题目身份与答案均未变化的题目 ID 传给后端；后端只保留这些题目的历史回执，答案修订、删除或未能匹配的题目会清理旧回执。由于题库正文在服务端始终加密，服务端只接收预览生成的题目 ID 白名单，不接触题干或答案内容。

生产 D1 需依次执行新增迁移：

```bash
cd hfut-backend
npx wrangler d1 execute hfut-db --remote --file=migrations/0024_anonymous_attempt_receipt_view.sql
npx wrangler d1 execute hfut-db --remote --file=migrations/0025_preserve_private_bank_attempts.sql
```

0024 将匿名答题凭证改为仅保存随机回执 ID 的底层表，并通过可插入视图触发聚合统计，避免每次写入后再 UPDATE 同一条回执清空临时字段。0025 移除题库版本升级时全量删除内部易错统计的触发器。建议先执行迁移，再部署对应 Worker 与前端。

### 私有题库冗余索引清理（0026）

当前易错榜聚合查询使用 `idx_private_bank_attempts_covering`，该索引以 `(bank_id, question_id)` 开头并额外包含 `is_correct`、`user_hash`，能够覆盖原 `idx_private_bank_attempts_ranking` 的前缀访问路径。仓库中没有其他查询独立依赖旧索引，因此迁移 0026 仅删除该索引；错选项统计索引和答题回执主键索引均保留。

```bash
cd hfut-backend
npx wrangler d1 execute hfut-db --remote --file=migrations/0026_drop_redundant_private_bank_ranking_index.sql
```


## 题库 JSON 格式

上传 JSON 至少包含 `name`、`lectures` 和非空 `questions`：

```json
{
  "name": "操作系统内部题库",
  "shortName": "操作系统",
  "category": "专业课程",
  "description": "仅供受邀同学使用",
  "icon": "🔒",
  "lectures": [
    { "id": 1, "name": "第一章 操作系统概述" }
  ],
  "questions": [
    {
      "lectureId": 1,
      "type": "single",
      "question": "操作系统的主要作用是什么？",
      "options": ["管理计算机资源", "编写应用程序"],
      "answer": "A",
      "explanation": "操作系统负责管理和控制计算机系统资源。"
    }
  ]
}
```

题目 ID 首次上传时可省略，系统会生成 `PRV-题库编号-Q序号`。更新题库时应保留原题 ID，以免已产生的刷题进度和智能学习记录失去对应关系。

正文上限为 1,750,000 UTF-8 字节；最多 100 个章节、10,000 道题。超过上限时前端会拒绝上传，不会自动产生额外付费存储。


## 安全加固与离线租约公钥钉扎（0020 / 0021）

- **迁移 `migrations/0020_security_and_indexes.sql`：** 新增 `EmailVerificationRate`、常用查询覆盖索引及 `PrivateBankCorrections` 账号状态触发器（幂等可重复执行）。
- **迁移 `migrations/0021_users_unique_email.sql`：** 为 `Users(lower(email))` 增加唯一索引；执行前务必先运行注释中的重复邮箱排查查询，确认 0 行后再执行。
- **可选离线租约公钥钉扎（零停机向后兼容）：** 后端支持 Secret `QBANK_PRIVATE_BANK_OFFLINE_SIGNING_PRIVATE_KEY`（base64 PKCS#8 P-256 ECDSA 私钥），配置后不再通过 KV 懒生成签名密钥，并在租约响应中附加 `keyId: "pinned-v1"`。可通过 `node scripts/generate-private-bank-key.mjs --offline-signing` 生成密钥对并更新前端 `PINNED_OFFLINE_SIGNING_PUBLIC_KEY`。

## 广场公开展示及固定试用

在现有数据库上先执行新增迁移 `migrations/0011_private_bank_listings.sql`，再部署 Worker 和前端。历史题库默认不展示。创建者主动启用试用时，后端只在首次生成跨章节均衡随机样本（最多 30 题），加密存储独立快照；后续关闭、重开、正文版本更新不替换快照。试用 API 不接受偏移、题号或章节范围参数，未授权请求不能进入完整读取会话。公开试用内容本身可被保存，不属于完整题库的保密边界。公开署名与联系说明为创建者自行填写的公开文字。资源保护和匿名 IP 限流先于试用读取。删除题库级联删除展示及试用记录。
