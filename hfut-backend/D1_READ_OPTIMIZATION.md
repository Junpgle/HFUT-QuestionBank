# D1 读取量优化

生产监控发现删除私有题库触发全用户 JSON 扫描，在线人数及注册人数频繁聚合。0012 增加索引、全局在线人数 60 秒快照以及由 SQLite 触发器维护的准确注册数/累计浏览量。私有题库删除仍同步清理所有关联学习数据；没有授权记录的历史进度也不会遗漏。浏览量去重收据、北京时间每日统计、历史估算值均保持原语义。

## 部署

先执行迁移，再部署 Worker；旧 Worker 可以继续使用原来的 SQL。迁移可重复执行，计数重新按原表校准。

```sh
cd hfut-backend
npx wrangler d1 execute hfut-db --remote --file migrations/0012_d1_read_optimization.sql
npm run deploy
````

部署后检查 `/api/site-metrics`、`/api/onlineCount` 及 D1 Insights。计数器以少量额外写入换取大量读取减少；不需要新增 KV/R2 或付费资源。在线人数最多约 60 秒刷新一次（不改变 3 分钟活跃定义）。
