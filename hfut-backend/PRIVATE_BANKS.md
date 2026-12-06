# Qbank 私有题库分享与管理

私有题库面向所有登录用户开放创建和分享。题库正文不进入公开题库 JSON、社区题库注册表、前端静态资源或公开搜索结果。

## 功能

- 所有登录用户都可以上传 JSON、创建自己的私有题库，并更新或删除自己创建的题库。
- 创建者可以生成动态单次邀请码或静态共享邀请码、刷新动态码、撤销邀请码、查看授权用户并撤销单个用户的访问权限。
- 动态码每次刷新都会立即撤销旧动态码，且最多兑换一次；静态码不会自动刷新，可重复兑换，并可设置使用人数上限和有效期。
- 私有题库仅显示在创建者和已授权用户的「私有题库」列表中。
- 私有题库继续使用原有题目 ID 前缀和学习记录同步，不需要为每个私有题库建立单独进度表。
- 删除题库时，服务端会清理所有授权用户的云端题目进度、匿名答题历史和智能学习事件；当前设备同步清理本地进度、答题记录、智能学习事件与相关草稿。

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
4. 浏览器在当前页面内存中解密题库；临时私钥不导出、不写入本地存储，解密函数只允许调用一次。
5. 页面不将私有题库正文、题干或选项写入 IndexedDB、localStorage、Cache API 或 Service Worker 缓存；私有题库不保存可恢复整套题目的断点续答快照，智能学习答题草稿和跳过题目 ID 不持久化。
6. 答题历史只保留题目 ID 和答题结果，不包含题干、选项或用户答案；私有题库不进入公开答题统计上报。学习进度仍可云同步，但同步内容只有题目 ID、掌握结果和记忆调度事件，不包含题库正文。
7. 升级时会清理旧版本遗留的私有题库明文缓存、断点续答快照和统计队列。

### 安全边界

- HTTPS 负责传输层加密；额外的 ECDH + HKDF + AES-GCM 应用层加密，确保能够解密 HTTPS 的代理抓包也只能看到题库密文和加密参数。
- D1 泄露时，题库正文仍为密文；服务端私钥由 Cloudflare Secret Key 管理，不进入 Git 仓库、前端构建产物或日志。
- 每次读取使用不同的临时客户端私钥、随机会话 ID 和派生密钥；会话 ID 只能消费一次，有效期为 2 分钟，过期会话由 Worker 定时清理。
- 这不是 DRM。获授权用户必须在浏览器中看到明文题目，因此仍可能通过开发者工具、内存调试、截图或复制获取题目。系统保护的是传输抓包、数据库静态数据和本地持久化缓存，不承诺阻止授权用户复制。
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
