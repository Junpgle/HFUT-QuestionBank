# Qbank 动态公告

Qbank 公告由 Cloudflare D1 的 `SystemConfig` 表提供，不需要公告管理后台，也不需要为每次公告修改重新构建前端。

## 数据存储

直接复用已有的 `SystemConfig` 表，不新增表、不需要 D1 迁移：

- `key` 固定为 `announcements`
- `value` 保存 JSON 数组
- 每条公告必须包含 `id`、`title`、`content`、`placement`
- `enabled` 设为 `false` 可撤回公告；不写或设为 `true` 表示启用

## 首次初始化 / 更新公告

在 Cloudflare D1 控制台执行下面的 SQL。之后只需修改 JSON 数组并再次执行，不需要部署 Worker 或前端。

```sql
INSERT INTO SystemConfig (key, value, changelog)
VALUES (
  'announcements',
  json('[
    {
      "id": "exam-update-check",
      "title": "考前重要提醒｜务必核对学习通最新题库",
      "content": "老师可能会在考试前临时更新学习通题库，而且不一定会提前发布通知。请所有同学务必在正式考试前，重新打开学习通，检查并完整刷一遍老师发布的最新题库！",
      "emphasis": "不要只依赖本站题库或之前保存的旧版题目。站长本人已经被坑过一次，请大家引以为戒，千万不要大意。",
      "level": "urgent",
      "placement": "modal",
      "enabled": true,
      "priority": 100,
      "rememberDismissal": true
    },
    {
      "id": "hanzi-final-revision",
      "title": "题库公告 · 已同步老师最终修正版",
      "dateLabel": "2026-12-04 16:36",
      "content": "已同步老师 12 月 4 日下午 16:36 的最终题库，234 条记录归并为 228 道题。原有学习进度自动迁移，无需重刷；旧版不再收录的题不计入当前题量。答案以老师最新题库为准。",
      "footerText": "感谢加勒比水稻与 gforoosge 共同提供此次修正版。",
      "level": "warning",
      "placement": "banner",
      "courseId": "cql-hanzi",
      "showHanziChanges": true,
      "enabled": true,
      "priority": 20
    }
  ]'),
  '动态公告'
)
ON CONFLICT(key) DO UPDATE SET
  value = excluded.value,
  changelog = excluded.changelog,
  updated_at = CURRENT_TIMESTAMP;
```

## 公告字段

| 字段 | 说明 |
| --- | --- |
| `id` | 稳定唯一 ID；用户的「不再自动弹出」按 ID 记录 |
| `title` | 标题 |
| `content` | 正文；支持 Markdown 与 GFM（粗体、斜体、标题、列表、链接、引用、表格、任务列表等）；用空行分段 |
| `emphasis` | 可选的重点强调内容；同样支持 Markdown |
| `level` | `info`、`warning` 或 `urgent` |
| `placement` | `modal` 首页弹窗，或 `banner` 题库页面横幅 |
| `courseId` | 横幅限定的课程 ID；省略则对所有课程显示 |
| `dateLabel` | 可选的展示日期文字 |
| `footerText` | 可选的底部补充文字；支持 Markdown |
| `footerLinkText` / `footerLinkUrl` | 可选的 HTTPS 链接 |
| `showHanziChanges` | 设为 `true` 时，在「习概」公告中附带本地计算的答案变更列表 |
| `enabled` | 是否启用 |
| `priority` | 数值越大越靠前 |
| `startAt` / `endAt` | 可选 ISO 8601 时间；未到开始时间或已到结束时间的公告不会返回 |
| `rememberDismissal` | 弹窗是否显示「不再自动弹出此公告」选项，默认显示 |

## API

`GET /api/announcements` 无需登录，返回当前已启用且处于有效期内的公告：

```json
{
  "success": true,
  "announcements": [],
  "updatedAt": "2026-12-10 00:00:00"
}
```

接口使用 30 秒短缓存。修改 D1 后，通常在 30 秒内对用户生效；重新打开网站或切回标签页也会重新检查。

如果修改一条公告后希望曾经选择「不再自动弹出」的用户再次看到弹窗，请更换该公告的 `id`。清空所有公告可将 `value` 更新为 `[]`。


## Markdown 展示

`content`、`emphasis` 和 `footerText` 均由前端 Markdown 组件渲染，弹窗与横幅使用同一套样式。为避免脚本注入，前端不启用原始 HTML 渲染；公告中的 HTML 标签不会作为 DOM 执行。图片语法不展示图片。
