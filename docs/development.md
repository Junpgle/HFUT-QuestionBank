# 开发与部署

[返回项目首页](../README.md) · [文档目录](README.md)

## 技术栈

- **前端 (`hfut-quiz_cf/`)**：React 19、Vite 8、Tailwind CSS 3、React Router 7、Lucide React、React Markdown、`vite-plugin-pwa`
- **文档解析**：内置纯 OOXML `.xlsx` 解析器（基于 `jszip`）、`mammoth`、`jszip`
- **本地存储**：LocalForage (IndexedDB) + LocalStorage
- **后端 (`hfut-backend/`)**：Cloudflare Workers + Hono + Cloudflare D1 + Resend

## 目录结构

```text
HFUT-QuestionBank/
├── hfut-quiz_cf/                 # 当前主前端项目（React + Vite + PWA）
│   ├── src/
│   │   ├── App.jsx               # 主应用与刷题状态管理
│   │   ├── components/           # 题目面板、智能学习、导航及搜索组件
│   │   ├── learning/             # 记忆调度、学习事件及同步
│   │   ├── config/quizConfig.js  # 版本号与科目/章节配置
│   │   ├── utils/                # 填空判题/提示、题型、存储、更新工具
│   │   ├── CustomUploadModal.jsx # 自定义题库导入
│   │   ├── AIQuestionModal.jsx   # AI 出题弹窗
│   │   └── Report.jsx            # 数据报表页
│   ├── public/                  # 主前端内置题库、离线词典及内容来源声明
│   └── package.json
├── hfut-backend/                 # Cloudflare Workers + D1 后端服务
│   ├── src/index.js
│   ├── migrations/              # 智能学习、答题统计及站点统计迁移
│   ├── schema.sql
│   └── wrangler.toml
└── questions/                    # 题库数据文件
```

## 快速开始

### 前端开发 (`hfut-quiz_cf`)

```bash
git clone https://github.com/Junpgle/HFUT-QuestionBank.git
cd HFUT-QuestionBank/hfut-quiz_cf

npm install
npm run dev      # 启动本地开发服务器
npm run build    # 构建生产版本
npm run preview  # 预览生产构建
```

### 后端开发 (`hfut-backend`)

```bash
cd hfut-backend
npm install
npm run dev      # 启动 wrangler 本地调试
npm run deploy   # 部署至 Cloudflare Workers
```

## 数据库迁移与检查

部署前先备份数据库并按顺序应用 `hfut-backend/migrations/` 中新增的 D1 迁移，再部署 Worker 和前端。若推送包含 `hfut-backend/migrations/` 变更，`deploy-backend.yml` 会阻止自动部署并提示先手动迁移、再通过 `workflow_dispatch` 部署。算法测试：`cd hfut-quiz_cf && node --test src/learning/scheduler.test.js`。本地记录不应因同步失败而删除。

详细的数据库迁移、API 和部署兼容性要求见[同步与后端机制](architecture.md)。

## 自动发布

见 [前端 CI、PR 预览与正式发布](frontend-ci.md)。前端由 Release Please 自动发版部署；后端 Worker 在不含 D1 迁移变更时可随 `main` 推送部署，含迁移时须先手动执行迁移再触发 `workflow_dispatch`。
