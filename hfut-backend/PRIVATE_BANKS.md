# Qbank 私有题库

私有题库不进入公开题库 JSON、社区题库注册表或前端构建产物。题库正文存放在现有 `hfut-db` D1 数据库中，每个题库默认占用 `PrivateBanks` 表的一行。

## 设计约束

- 一个题库一行，`payload_json` 保存完整 JSON；前端一次读取整份题库并缓存到 IndexedDB。管理员上传时通过临时分块表绕过 D1 的 100 KB SQL 语句长度限制，拼接完成后立即清理分块，正式题库仍只有一行。
- D1 单行大小有限，管理脚本将正文限制为 **1,750,000 UTF-8 字节**，为行元数据留出余量。超过上限的题库暂不允许上传，不会自动拆分。
- 邀请码为随机 128 位值，数据库只保存 SHA-256 摘要；兑换次数更新与账号授权在同一个 D1 batch 中完成。
- 授权绑定 Qbank 账号。列表和题目读取 API 只返回当前账号已解锁的题库。
- 私有题库 API 使用 `Cache-Control: no-store`；前端缓存键包含账号 ID，避免同一设备不同账号共用缓存。
- 私有题库读取不要求用户开启学习云同步，但仍要求完成账号协议确认。学习记录只有在用户开启云同步后才通过现有同步机制上传。
- 私有题库读取与兑换在资源保护达到 80% 预警线时暂停；资源监控尚未就绪或不可用时也会默认关闭，优先保护现有 D1 免费额度。管理员 CLI 写入前会检查 `/api/resource-status`，达到 78% 或监控不可用时直接拒绝写入，留出上传临时分块的余量。可通过 `QBANK_API_BASE` 指定非生产 Worker API 地址。

## 部署

在合并代码后，从 `hfut-backend` 目录应用迁移：

```bash
npx wrangler d1 migrations apply hfut-db --remote
```

然后部署 Worker：

```bash
npm run deploy
```

邀请码兑换已配置 Cloudflare 原生限流：每个账号/IP 组合每分钟最多 10 次。

## 题库 JSON 格式

上传文件为 UTF-8 JSON，包含题库元数据、章节和题目：

```json
{
  "name": "操作系统内部题库",
  "shortName": "操作系统",
  "category": "专业课程",
  "description": "仅供受邀同学使用",
  "icon": "🔒",
  "lectures": [
    { "id": 1, "name": "第一章 操作系统概述" },
    { "id": 2, "name": "第二章 进程管理" }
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

题型沿用 Qbank 现有格式：`single`、`multiple`、`judgment`、`fill`、`big`。选择题的 `answer` 可以使用选项字母（如 `"AC"`）或下标；判断题使用布尔值；也可以直接提供现有规范中的 `rawAnswer`。

每题的 `lectureId` 必须对应一个章节 ID；只有一个章节时可以省略。也可以用 `category` 精确匹配章节名称。可选的 `id` 必须符合 `PRV-题库ID-Q数字`，不提供时按文件顺序自动生成。更新题库时请保留原题 ID，避免用户已有的刷题和智能学习记录失去对应关系。

## 管理命令

先在 Cloudflare CLI 登录有权访问该账号的管理员环境：

```bash
npx wrangler login
```

上传题库（首次上传或更新都会通过同一行 upsert；更新会递增版本号）：

```bash
npm run private-banks -- upload --id os-final --file ./private/os-final.json
```

生成邀请码。默认不限兑换人数、永不过期：

```bash
npm run private-banks -- invite --bank os-final
```

限制兑换人数和有效期：

```bash
npm run private-banks -- invite --bank os-final --max-uses 30 --expires-at 2027-01-01T00:00:00Z
```

其他管理操作：

```bash
npm run private-banks -- list
npm run private-banks -- revoke-invite --code QB-<32位十六进制>
npm run private-banks -- revoke-user --bank os-final --user-id 123
npm run private-banks -- disable --bank os-final
npm run private-banks -- enable --bank os-final
```

邀请码只在创建成功时显示一次。请通过私下渠道发给目标用户，不要将邀请码或私有题库 JSON 提交到 Git 仓库。

## API

- `GET /api/private-banks`：列出当前账号已解锁的题库元数据。
- `POST /api/private-banks/redeem`：提交 `{ "code": "QB-..." }` 兑换。
- `GET /api/private-banks/:bankId`：授权后读取完整题库。

智能学习同步只接受当前账号仍有授权的私有题库，并验证题目 ID 的题库前缀。更新时请保留原题 ID；允许编号不连续，以便删除题目后仍能保留其他题目的学习记录。普通刷题进度仍复用现有 `/api/sync-all`，不另建进度表。
