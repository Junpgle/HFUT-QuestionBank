# Changelog

## 6.29.4 (2026-12-30)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(ci): 排除资源错误页并复检发布切换期间的异常分包 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/400
* fix(sync): 避免非等价组题目按历史回填错题导致循环同步 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/402
### 其他改动
* fix(ci): 延长自定义域名切换等待时间并并发复检异常分包 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/401


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.29.3...v6.29.4

## 6.29.3 (2026-12-30)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(pwa): 保留上一版程序文件并校验离线缓存完整性 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/397
* fix(sync): 连续分批上传积压的学习记录并修正同步提示 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/398


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.29.2...v6.29.3

## 6.29.2 (2026-12-30)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(sync): 修复 Worker 资源上限误判与静态资源回退缓存 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/393
* fix(ci): 发布后校验自定义域名资源并清理异常缓存 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/394
* fix(quiz): 避免答题侧边栏单独下载失败导致答题页无法打开 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/395


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.29.1...v6.29.2

## 6.29.1 (2026-12-30)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(sync): 修复创新创业等价组共享状态同步循环 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/392
### 工程与维护
* chore(contributors): 补记题库贡献者共同作者署名 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/390


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.29.0...v6.29.1

## 6.29.0 (2026-12-30)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 题库更新
* feat(banks): 完善创新创业题库解析与重复题状态同步 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/389


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.28.2...v6.29.0

## 6.28.2 (2026-12-27)

<!-- Release notes generated using configuration in .github/release.yml at main -->



**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.28.1...v6.28.2

## 6.28.1 (2026-12-25)

<!-- Release notes generated using configuration in .github/release.yml at main -->



**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.28.0...v6.28.1

## 6.28.0 (2026-12-23)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(ui): 集成 anime.js 补充交互与数据动效 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/370


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.27.6...v6.28.0

## 6.27.6 (2026-12-23)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: widen announcement modal on desktop by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/368
### 工程与维护
* build: adapt Tailwind CSS 4 and integrate upstream dependency updates by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/367


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.27.5...v6.27.6

## 6.27.5 (2026-12-22)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(startup): 防止核心程序启动无限等待 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/364


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.27.4...v6.27.5

## 6.27.4 (2026-12-22)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(pwa): 增强动态模块加载失败的自动恢复、局部降级与错误诊断提示 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/361
* fix(pwa): 修复手动升级后重新打开回退到旧版本的问题 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/363


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.27.3...v6.27.4

## 6.27.3 (2026-12-22)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(quiz): 修复返回首页或切换学科后继续学习入口消失的问题 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/358
* fix(quiz): 修复本地进度写入竞态、跨模式历史错题抽题与继续学习加载态 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/360


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.27.2...v6.27.3

## 6.27.2 (2026-12-22)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 性能优化
* perf(quiz): 优化刷题作答与切题的交互响应速度 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/355
* perf(quiz): 降低长会话内存峰值并支持异常重载恢复课程 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/356


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.27.1...v6.27.2

## 6.27.1 (2026-12-22)

<!-- Release notes generated using configuration in .github/release.yml at main -->



**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.27.0...v6.27.1

## 6.27.0 (2026-12-21)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(ui): 多选题展示错选漏选 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/350

<!-- qbank-direct-commits:6.27.0:start -->
### 直接提交

#### 其他改动

* Improve multiple-choice answer feedback UI ([37eeddd](https://github.com/Junpgle/HFUT-QuestionBank/commit/37eedddd0d315e15316ec7cef2cc880961cf0fd3)) — Junpgle
* Show explicit multi-select feedback in learning mode ([634119c](https://github.com/Junpgle/HFUT-QuestionBank/commit/634119cfa329237fd64c03fff6231c899d3385ea)) — Junpgle
* Add reconstruction of global multi-select option errors ([b3ffa70](https://github.com/Junpgle/HFUT-QuestionBank/commit/b3ffa70e18645dccb42e484d6e96eb579aab5bcd)) — Junpgle
* Test historical multi-select wrong and missed counts ([97998ec](https://github.com/Junpgle/HFUT-QuestionBank/commit/97998ec99f1082b4c54b4dd658fe694c25ec7ae2)) — Junpgle
<!-- qbank-direct-commits:6.27.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.26.0...v6.27.0

## 6.26.0 (2026-12-21)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* 移除私有题库统计冗余索引 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/346
* 按 Workers、D1 读取与写入独立实施资源保护 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/347


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.25.3...v6.26.0

## 6.25.3 (2026-12-21)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* 移除已废弃的在线人数与心跳机制 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/342
* 避免重复提交课程同步设置产生无效写入 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/343
* 减少匿名答题写入并保留未变题目的历史统计 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/344


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.25.2...v6.25.3

## 6.25.2 (2026-12-21)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* 迁移 Qbank 验证邮件至 junpgle.dev by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/340

<!-- qbank-direct-commits:6.25.2:start -->
### 直接提交

#### 问题修复

* fix: prevent duplicate email verification submissions ([160136d](https://github.com/Junpgle/HFUT-QuestionBank/commit/160136dff62eae6743ada968c2b71fe9ff2e0943)) — Junpgle
* fix: guide users to login after possible duplicate email verification ([9eb6bde](https://github.com/Junpgle/HFUT-QuestionBank/commit/9eb6bde6f9da6de0b574046b0bcb44b822f2daef)) — Junpgle
* fix: redirect verified registrations to login ([c50fd36](https://github.com/Junpgle/HFUT-QuestionBank/commit/c50fd3675b9d033f3a5e51df5fb2be3c663a0983)) — Junpgle
<!-- qbank-direct-commits:6.25.2:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.25.1...v6.25.2

## 6.25.1 (2026-12-21)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: allow qbank.junpgle.dev in backend CORS by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/328
* fix: allow qbank.junpgle.dev in site metrics by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/329
* fix: allow Cloudflare Web Analytics in CSP by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/330
* fix: route qbank.junpgle.dev API requests through same origin by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/332
* fix: enable homepage metrics on junpgle.dev by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/333
### 工程与维护
* ci(release): 兼容发版 PR 的 Merge Commit 兜底发布 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/327
* chore: 完成新旧域名兼容性审计与修复 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/334


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.25.0...v6.25.1

## 6.25.0 (2026-12-20)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(ranking): 支持私有题库易错项统计与共享选项映射 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/324


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.24.0...v6.25.0

## 6.24.0 (2026-12-20)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(ui): 顶栏双胶囊切换模式、按需弹窗即时加载态与数据页按需拉取题库 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/322


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.23.0...v6.24.0

## 6.23.0 (2026-12-20)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(quiz): 补全答题键盘快捷键并优化提示卡片样式 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/320
* feat(ui): 更新产品介绍页近期功能、精简页面副标题并刷新首页语录 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/321
### 问题修复
* fix(private-banks): 修复无法核实云端授权时已解锁私有题库不显示的问题 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/317
* fix(ui): 修复云同步暂停提示条与悬浮顶栏重叠的问题 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/319


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.22.0...v6.23.0

## 6.22.0 (2026-12-20)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(learning): 支持关键词专题筛选、预设与一键专题学习 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/313
### 问题修复
* fix(backend): 加固认证限流、修复反馈与注册表缺陷并对齐数据库结构 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/303
* fix(ui): 修复报表页私有与社区题库展示、补齐隐私清理并清零 ESLint 错误 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/304
* fix(security): 移除 xlsx 依赖改用纯 OOXML 解析、补齐安全响应头并清理旧版前端 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/305
* fix(backend): 收紧资源保护预测风险触发条件并允许预测等级回落 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/314
* fix(backend): 调整私有题库资源保护分级以保障读取与刷题可用 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/315
* fix(learning): 优化关键词专题预设高亮、筛选重置与突击记忆细节 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/316
### 工程与维护
* ci(workflows): 修复反馈与发版工作流漏洞、补齐检查覆盖并同步文档 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/306


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.21.0...v6.22.0

## 6.21.0 (2026-12-19)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(feedback): 新增站内公开反馈并自动创建 GitHub Issue by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/293
* feat(feedback): 支持站内实时同步展示 GitHub Issue 维护者回复 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/299
* feat(ui): 统一刷题操作卡片样式、展示本题历史记录并隐藏私有题库完整标识 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/301
* feat(loading): 展示应用资源加载模块详情、实时进度与弱网提示 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/302
### 问题修复
* fix(feedback): 修复反馈附带当前页面路径并将反馈入口提升至顶栏 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/300
### 工程与维护
* ci: PR 已通过且文件树一致时跳过 main 合并后的重复检查 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/295
* ci: 简化重复触发的工作流并清理旧版发布过渡配置 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/296
* ci: 精简工作流重复检查、按改动分流并优化空队列预检 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/297


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.20.0...v6.21.0

## 6.20.0 (2026-12-18)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(quiz): 新练习支持筛选历史错题进行背题和刷题 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/291


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.19.0...v6.20.0

## 6.19.0 (2026-12-18)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(quiz): 支持重练历史错题，答对后仍保留 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/290
### 问题修复
* fix(quiz): 将本题进度移至答题页底部 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/288


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.18.0...v6.19.0

## 6.18.0 (2026-12-18)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(ranking): 易错榜支持切换全站与个人本地易错统计 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/285
### 问题修复
* fix(quiz): 开练前合并习概同题与旧题进度并显示单题记录 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/287

<!-- qbank-direct-commits:6.18.0:start -->
### 直接提交

#### 新功能

* feat(compare): 支持题目对比文本差异高亮并优化对比弹窗与内嵌搜索 ([93f71d8](https://github.com/Junpgle/HFUT-QuestionBank/commit/93f71d88b9ca62771d9750465d4087b34dd71c87)) — Junpgle
* feat(ui): 统一页面、弹窗与抽屉的共享元素视图过渡动画 ([17c29d7](https://github.com/Junpgle/HFUT-QuestionBank/commit/17c29d70f16d683eb7ebdfa8e3dc59d8d98e12f0)) — Junpgle
* feat(private-banks): 新增私有题库加密勘误反馈与创建者收件箱 ([23b26f4](https://github.com/Junpgle/HFUT-QuestionBank/commit/23b26f45fb4ce4d412ab1dd53d0777d83312ed06)) — Junpgle

#### 问题修复

* fix(private-bank): 延长私有题库会话超时并明确超时错误提示 ([30d001c](https://github.com/Junpgle/HFUT-QuestionBank/commit/30d001c695335cff90f69f5b2f30e35f8c94af90)) — Junpgle
* fix(quiz): 续学继承答题卡累计用时并优化看答案与静置暂停逻辑 ([ddb93a4](https://github.com/Junpgle/HFUT-QuestionBank/commit/ddb93a45efb33b6cb7fc683cd1abb8610b050bcd)) — Junpgle
* fix(ui): 修复顶栏毛玻璃模糊效果延迟出现的问题 ([8a62514](https://github.com/Junpgle/HFUT-QuestionBank/commit/8a625145b254d0c2cd86ff8fb466d935cbde3168)) — Junpgle
* fix(learning): 补传智能学习题卡 trialMode 参数并同步顶栏隐藏测试断言 ([c660e70](https://github.com/Junpgle/HFUT-QuestionBank/commit/c660e700e32e91d3fd8d2323131a50d308431f21)) — Junpgle
* fix(correction): 恢复公开题库勘误理由输入框占位提示文案 ([44af1d4](https://github.com/Junpgle/HFUT-QuestionBank/commit/44af1d4c56cf297086ff7c085542010e80e4227c)) — Junpgle

#### 功能优化

* refactor(ui): 优化移动端答题工具栏、题型徽章与速览导航栏布局 ([cf4306e](https://github.com/Junpgle/HFUT-QuestionBank/commit/cf4306e011f26c3dd767c14e24db9b984f5eaa78)) — Junpgle
<!-- qbank-direct-commits:6.18.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.17.0...v6.18.0

## 6.17.0 (2026-12-18)

<!-- Release notes generated using configuration in .github/release.yml at main -->

<!-- qbank-direct-commits:6.17.0:start -->
### 直接提交

#### 新功能

* feat(private-banks): 私有题库更新迁移支持忽略“的”字差异 ([bb5f7c2](https://github.com/Junpgle/HFUT-QuestionBank/commit/bb5f7c26f9e051dd3bc5ac47bcd9a970a460b3ac)) — Junpgle
* feat(private-banks): 升级更新预检弹窗明细、人工对照迁移与管理弹窗拆分 ([ecc4109](https://github.com/Junpgle/HFUT-QuestionBank/commit/ecc4109603aedc32040b9d674bd7935ed9f31301)) — Junpgle
* feat(private-banks): 自动检测私有题库 AI 解析并在广场展示标签 ([a9fd801](https://github.com/Junpgle/HFUT-QuestionBank/commit/a9fd8016b668aaec8de5e3841cc11b589871a03f)) — Junpgle
* feat(quiz): 答题卡侧栏新增本次用时与准确率统计并优化滚动恢复 ([22af886](https://github.com/Junpgle/HFUT-QuestionBank/commit/22af8866960618a20d8df4dae978707c4f192d0c)) — Junpgle

#### 问题修复

* fix(ui): 防止浏览器翻译插件误翻首页题库进度数字 ([a2bb479](https://github.com/Junpgle/HFUT-QuestionBank/commit/a2bb47952c0521748649d19ffdca141845fe97ce)) — Junpgle
* fix(ui): 修复题库广场懒加载导致首次共享容器转场丢失 ([feb72ff](https://github.com/Junpgle/HFUT-QuestionBank/commit/feb72ff0876b21676f036dacc8b4d78b45f96f46)) — Junpgle

#### 性能优化

* perf(ui): 优化前端组件懒加载与 PWA 预缓存策略 ([308b6cb](https://github.com/Junpgle/HFUT-QuestionBank/commit/308b6cbc8658664514a65e05834803aabe163519)) — Junpgle

#### 工程与维护

* chore(banks): 清理 public 目录下冗余的旧版 Excel 题库文件 ([bffbdac](https://github.com/Junpgle/HFUT-QuestionBank/commit/bffbdac9c4fd64357bd48b3377773fdb1167df4e)) — Junpgle
<!-- qbank-direct-commits:6.17.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.16.1...v6.17.0

## 6.16.1 (2026-12-18)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 题库更新
* fix(banks):修复共同体概论判断题答案数组解析 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/281
### 问题修复
* fix: restore 20 private Qbank question mappings for v6 update by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/282


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.16.0...v6.16.1

## 6.16.0 (2026-12-18)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(ui): 支持全站无级自定义字体大小 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/280
### 问题修复
* fix(qbank): refresh smart academy maogai to 619 questions by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/279

<!-- qbank-direct-commits:6.16.0:start -->
### 直接提交

#### 新功能

* feat(question-bank): 补充近代史学习通新增题目 ([a2387f6](https://github.com/Junpgle/HFUT-QuestionBank/commit/a2387f63984eb4c16a51133404f00e71be091ee0)) — Junpgle
* feat(question-bank): 更新近代史章节与题量 ([0e47f39](https://github.com/Junpgle/HFUT-QuestionBank/commit/0e47f392ea072af96e96bf1bd77c5d097039d1e5)) — Junpgle
* feat(bank): supplement 37 latest Smart Academy questions ([6ba6a3a](https://github.com/Junpgle/HFUT-QuestionBank/commit/6ba6a3adeb9ebf03620e5c3306e841572f96c70a)) — Junpgle
* feat(question-bank): 补全近代史新增49题AI解析 ([7033daa](https://github.com/Junpgle/HFUT-QuestionBank/commit/7033daa7418966f00e6703914cdb0fa2c9e9a467)) — Junpgle

#### 问题修复

* fix(question-bank): 核实近代史Q428选项并恢复练习 ([d72df34](https://github.com/Junpgle/HFUT-QuestionBank/commit/d72df34e248cf1a2e89e2d781208bd563551207c)) — Junpgle
* fix(question-bank): 更新近代史可练习题量 ([63ddc43](https://github.com/Junpgle/HFUT-QuestionBank/commit/63ddc43167e11b82e39a5f13e26044a98012e018)) — Junpgle
* fix(maogai): clarify corrected On the Ten Major Relationships answer ([7f3eb71](https://github.com/Junpgle/HFUT-QuestionBank/commit/7f3eb71e1d04c7cddfa27ebacc0a3c1c8a2f6b56)) — Junpgle
* revert(maogai): restore standalone course bank after source clarification ([c6c5570](https://github.com/Junpgle/HFUT-QuestionBank/commit/c6c5570895ff1e02f9addc19a50f80fbdf77df08)) — Junpgle
* revert(hgdmy-maogai): restore original 581-question baseline ([3c81d9e](https://github.com/Junpgle/HFUT-QuestionBank/commit/3c81d9eac74413925014a7cd1f688806ec2cb91e)) — Junpgle
* revert(hgdmy-maogai): restore original 581-question baseline ([d2537e3](https://github.com/Junpgle/HFUT-QuestionBank/commit/d2537e3506ee428882dfb7a53951dc89a75854b0)) — Junpgle
* revert(hgdmy-maogai): restore original 581-question baseline ([50b04c1](https://github.com/Junpgle/HFUT-QuestionBank/commit/50b04c19b828d140786d74f9ed6f8f34388c28ff)) — Junpgle

#### 文档更新

* docs(bank): enrich AI explanations for 37 new questions ([89a16fe](https://github.com/Junpgle/HFUT-QuestionBank/commit/89a16fe6ccb2a2e74acdf2b0203e37151112d553)) — Junpgle
* docs(bank): clarify peacefulness explanation ([9d49598](https://github.com/Junpgle/HFUT-QuestionBank/commit/9d49598063e47e4dcc9d9eeab885fa1de45f6971)) — Junpgle
* docs(bank): fact-check and qualify selected explanations ([744a6c4](https://github.com/Junpgle/HFUT-QuestionBank/commit/744a6c4df159dc83a78828d405d8dde3e3634ca1)) — Junpgle

#### 工程与维护

* chore(quiz): reconcile Xigai bank with latest Chaoxing export ([8a84b5d](https://github.com/Junpgle/HFUT-QuestionBank/commit/8a84b5df28987a13e26b14488113a557fa0e3376)) — Junpgle
* chore(hgdmy-maogai): update question count to 1059 ([73617cd](https://github.com/Junpgle/HFUT-QuestionBank/commit/73617cd7d643669a077ba20f4d74a1f225e1b830)) — Junpgle
* chore(hgdmy-maogai): update question count to 1059 ([39538bd](https://github.com/Junpgle/HFUT-QuestionBank/commit/39538bd50c4e9d3507dc3379abd1da7c04369294)) — Junpgle
* test(hgdmy-maogai): expect expanded bank size ([a09d51b](https://github.com/Junpgle/HFUT-QuestionBank/commit/a09d51b4d1ad16ff20b89a3863e9b3748c06e82b)) — Junpgle
* test(hgdmy-maogai): update expanded fill question count ([38d7293](https://github.com/Junpgle/HFUT-QuestionBank/commit/38d729381a174b45562356e408a21ca0a020ee7d)) — Junpgle
* test(hgdmy-maogai): reflect updated fill answer variants ([3e3eda4](https://github.com/Junpgle/HFUT-QuestionBank/commit/3e3eda4b4dc86d6038f8cd7fb2564102e88f575f)) — Junpgle

#### 其他改动

* data(maogai): sync latest Chaoxing questions and fill gaps ([f5ea5d3](https://github.com/Junpgle/HFUT-QuestionBank/commit/f5ea5d39f0124d78d9f1dce3d030f57f03f6a125)) — Junpgle
* data(hgdmy-maogai): sync latest Zhihuimayuan export and fill gaps ([196b5d8](https://github.com/Junpgle/HFUT-QuestionBank/commit/196b5d8d1193ca970f8b9923723f6368c13dbdb9)) — Junpgle
* data(hgdmy-maogai): retain distinct judgment variants from latest export ([ffbd2ca](https://github.com/Junpgle/HFUT-QuestionBank/commit/ffbd2cab58d576c735e13715de476e114e070add)) — Junpgle
* data(hgdmy-maogai): add source-grounded memory keywords to new questions ([eac7310](https://github.com/Junpgle/HFUT-QuestionBank/commit/eac7310ce0b52c59fb13a70b059040033caf13e5)) — Junpgle
* data(hgdmy-maogai): validate keywords against correct answer fields ([6b91085](https://github.com/Junpgle/HFUT-QuestionBank/commit/6b910854b24ccec7d450b792ecad08d693c3fb0a)) — Junpgle
* 去除近代史纲要37道重复题 ([75c4b42](https://github.com/Junpgle/HFUT-QuestionBank/commit/75c4b42b9b8c89001e9e81f001c0693385a5a2fd)) — Junpgle
* 更新近代史题库登记数量 ([2b367a5](https://github.com/Junpgle/HFUT-QuestionBank/commit/2b367a5da20d48abc655ae7f5eb75dca36c7efbb)) — Junpgle
* 兼容近代史重复题历史进度ID ([948a15b](https://github.com/Junpgle/HFUT-QuestionBank/commit/948a15b690a8a94998c25a228032ebd32345b1da)) — Junpgle
* 调整手机端继续学习入口位置 ([bcabdb4](https://github.com/Junpgle/HFUT-QuestionBank/commit/bcabdb467e031d9376a34166988649f4d16f33ac)) — Junpgle
<!-- qbank-direct-commits:6.16.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.15.0...v6.16.0

## 6.15.0 (2026-12-17)

<!-- Release notes generated using configuration in .github/release.yml at main -->

<!-- qbank-direct-commits:6.15.0:start -->
### 直接提交

#### 新功能

* feat(metrics): send stable anonymous visitor id ([56fb9ed](https://github.com/Junpgle/HFUT-QuestionBank/commit/56fb9edeeb2c2852d66faad72eaaf8680b2facb3)) — Junpgle
* feat(metrics): persist anonymous daily visitor key ([fe3ccd5](https://github.com/Junpgle/HFUT-QuestionBank/commit/fe3ccd5373702f10be9cb9296cde707e62a67eed)) — Junpgle
* feat(home): show today's unique visitors ([e0e33f1](https://github.com/Junpgle/HFUT-QuestionBank/commit/e0e33f1c6875d86853b84fa3d6861530fa4dbf27)) — Junpgle

#### 问题修复

* fix(metrics): encode visit and visitor IDs ([1efc216](https://github.com/Junpgle/HFUT-QuestionBank/commit/1efc21687b3a4c22660fc20048ed6d171cda60e5)) — Junpgle

#### 文档更新

* docs(privacy): explain anonymous daily visitor counts ([fe8ce6f](https://github.com/Junpgle/HFUT-QuestionBank/commit/fe8ce6fe235aa912f88351fc02a5d303d16d3001)) — Junpgle
* docs(intro): describe daily visitors ([3bb2e97](https://github.com/Junpgle/HFUT-QuestionBank/commit/3bb2e97088875040e2825df2935ac2112fdd3e05)) — Junpgle
<!-- qbank-direct-commits:6.15.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.14.0...v6.15.0

## 6.14.0 (2026-12-16)

<!-- Release notes generated using configuration in .github/release.yml at main -->

<!-- qbank-direct-commits:6.14.0:start -->
### 直接提交

#### 新功能

* feat: add select-all toggle for multiple-choice questions ([58b4743](https://github.com/Junpgle/HFUT-QuestionBank/commit/58b474360c520b6c3d3925f7cf8941eb44fafaa0)) — Junpgle
<!-- qbank-direct-commits:6.14.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.13.3...v6.14.0

## 6.13.3 (2026-12-16)

<!-- Release notes generated using configuration in .github/release.yml at main -->

<!-- qbank-direct-commits:6.13.3:start -->
### 直接提交

#### 问题修复

* fix: sort chapter options by textbook order ([279d522](https://github.com/Junpgle/HFUT-QuestionBank/commit/279d5228ad6c0751d1d99dee6ad66a72b0d5aa9a)) — Junpgle
* fix: correct chapter sort regex patterns ([2768b8e](https://github.com/Junpgle/HFUT-QuestionBank/commit/2768b8ee5500e8a823caab3d2f04007c2c0e01a0)) — Junpgle

#### 工程与维护

* test: cover chapter option ordering ([78c9617](https://github.com/Junpgle/HFUT-QuestionBank/commit/78c961772c75fe25314e1fd080e5b0b8ab26191a)) — Junpgle
<!-- qbank-direct-commits:6.13.3:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.13.2...v6.13.3

## 6.13.2 (2026-12-16)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 题库更新
* fix(banks): 习概融合版更新时保留已核对的文字修订和填空题进度 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/273
### 问题修复
* fix(learning): 修复习概同题双向进度同步并仅向付费榜汇入免费统计 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/271


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.13.1...v6.13.2

## 6.13.1 (2026-12-15)

<!-- Release notes generated using configuration in .github/release.yml at main -->



**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.13.0...v6.13.1

## 6.13.0 (2026-12-15)

<!-- Release notes generated using configuration in .github/release.yml at main -->



**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.12.0...v6.13.0

## 6.12.0 (2026-12-15)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 文档更新
* docs(qbank): 完善习概新增127题解析 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/268


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.11.1...v6.12.0

## 6.11.1 (2026-12-13)

<!-- Release notes generated using configuration in .github/release.yml at main -->



**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.11.0...v6.11.1

## 6.11.0 (2026-12-13)

<!-- Release notes generated using configuration in .github/release.yml at main -->



**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.10.1...v6.11.0

## 6.10.1 (2026-12-13)

### 私有题库离线优先

- 打开私有题库时优先验证并加载本机有效的 54 小时离线授权，成功后立即进入刷题，不等待网络。
- 在线续期改为后台静默检查，使用轻量接口只更新设备绑定的签名凭证，不重复下载整套题库密文。
- 网络异常不影响当前练习；检测到授权撤销或题库版本变化时清理持久化离线副本，但不打断当前已加载的练习会话。

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.10.0...v6.10.1

## 6.10.0 (2026-12-13)

<!-- Release notes generated using configuration in .github/release.yml at main -->



**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.9.0...v6.10.0

## 6.9.0 (2026-12-13)

<!-- Release notes generated using configuration in .github/release.yml at main -->

<!-- qbank-direct-commits:6.9.0:start -->
### 直接提交

#### 新功能

* feat(private-banks): support 54-hour offline access ([be3fe03](https://github.com/Junpgle/HFUT-QuestionBank/commit/be3fe034bb8f5acd108fece50d17b6b292aef5e1)) — Junpgle

#### 问题修复

* fix(private-banks): validate offline cache bank identity ([8220733](https://github.com/Junpgle/HFUT-QuestionBank/commit/822073387855910ca1f9e4821ab8d5c23b721205)) — Junpgle

#### 工程与维护

* test(private-banks): cover worker-owned offline decryption ([f0c7197](https://github.com/Junpgle/HFUT-QuestionBank/commit/f0c7197e31f2242ca991e6c01ee0be821fb18085)) — Junpgle
<!-- qbank-direct-commits:6.9.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.8.0...v6.9.0

## 6.8.0 (2026-12-13)

<!-- Release notes generated using configuration in .github/release.yml at main -->

<!-- qbank-direct-commits:6.8.0:start -->
### 直接提交

#### 新功能

* feat(square): temporarily pin XiGai banks through Dec 23 ([d89ce0f](https://github.com/Junpgle/HFUT-QuestionBank/commit/d89ce0f8c92c5d90ce785c7930508bd2073eccc9)) — Junpgle
<!-- qbank-direct-commits:6.8.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.7.0...v6.8.0

## 6.7.0 (2026-12-13)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 工程与维护
* test: 修复题库广场移动端导航测试超时 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/259

<!-- qbank-direct-commits:6.7.0:start -->
### 直接提交

#### 新功能

* feat: add wrong and favorite filters to smart learning ([d605539](https://github.com/Junpgle/HFUT-QuestionBank/commit/d60553939ed06ea4a80187e3166cb7140bb00fe3)) — Junpgle
* feat: downweight well-known questions in smart learning ([66657f0](https://github.com/Junpgle/HFUT-QuestionBank/commit/66657f0a8fad2527ed22055bbd813b4a838be4be)) — Junpgle
* feat(quiz): group similar questions in regular practice ([fed378b](https://github.com/Junpgle/HFUT-QuestionBank/commit/fed378b871e8894b759f2e439abe9c6529de3959)) — Junpgle
* feat(private-bank): group similar questions in regular practice ([8cd519f](https://github.com/Junpgle/HFUT-QuestionBank/commit/8cd519f8899d856811e653ba7e21c74a387ec0fc)) — Junpgle

#### 问题修复

* fix: keep current question visible in answer card ([db18a20](https://github.com/Junpgle/HFUT-QuestionBank/commit/db18a20be3ba0327e9ed22ee466a5689a055168b)) — Junpgle
* fix(private-bank): preserve quiz shell while loading questions ([6b293c8](https://github.com/Junpgle/HFUT-QuestionBank/commit/6b293c850c7ef32b2c0311b094104af329d80fab)) — Junpgle
* fix: pass similar question weights to smart scheduler ([b616400](https://github.com/Junpgle/HFUT-QuestionBank/commit/b616400bb0599afcb1cd15f400914338e4411cbb)) — Junpgle
* fix: align private ranking with Worker API ([9cc2d9c](https://github.com/Junpgle/HFUT-QuestionBank/commit/9cc2d9c72e5338e65970150679b38a68420c9815)) — Junpgle
* fix: lazy-load private ranking question text ([97e981a](https://github.com/Junpgle/HFUT-QuestionBank/commit/97e981aac118e0027c4b51329c673506bd6c41b8)) — Junpgle
* fix: connect private Worker to ranking rows ([3c6302b](https://github.com/Junpgle/HFUT-QuestionBank/commit/3c6302bdb7d1daf0286352b327057786a956094f)) — Junpgle

#### 性能优化

* perf(api): reduce Worker and D1 request volume ([296495f](https://github.com/Junpgle/HFUT-QuestionBank/commit/296495fb6cf5318d1d9e50b893adc3bca0eb6aed)) — Junpgle

#### 工程与维护

* test: verify quiz answer card follows active question ([78543e5](https://github.com/Junpgle/HFUT-QuestionBank/commit/78543e524524ddea310057f16f4df50394c3075b)) — Junpgle
* test: simulate private question loading without remounting quiz ([c1eaa3f](https://github.com/Junpgle/HFUT-QuestionBank/commit/c1eaa3f8ff66b5f643964edae708571b00d3f24e)) — Junpgle
* test: preserve answer card during private question loading ([782f1e4](https://github.com/Junpgle/HFUT-QuestionBank/commit/782f1e4499251271193593de812d8fdf5c070034)) — Junpgle
* test: wait for initial private question before navigating ([54a759c](https://github.com/Junpgle/HFUT-QuestionBank/commit/54a759c3f065df3370bd5e9426437eb4be199663)) — Junpgle
* test(quiz): verify similar-question grouping for practice sessions ([ac48d32](https://github.com/Junpgle/HFUT-QuestionBank/commit/ac48d327298613e7c7f54184bfc6deb3c8c42ecc)) — Junpgle
* test(quiz): exercise answer card scrolling below viewport ([cbdb2a7](https://github.com/Junpgle/HFUT-QuestionBank/commit/cbdb2a7d3c0a9ad3009edf0d6c708ae3bfe426cd)) — Junpgle
* test: cover private ranking Worker integration ([2fdcef4](https://github.com/Junpgle/HFUT-QuestionBank/commit/2fdcef46de01064dc703172ab218707f1fb86435)) — Junpgle
* test: simplify private ranking regression assertions ([cdee816](https://github.com/Junpgle/HFUT-QuestionBank/commit/cdee8162501ad292d6eca4fc79bf1e0abedc1638)) — Junpgle
<!-- qbank-direct-commits:6.7.0:end -->

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.6.1...v6.7.0

## 6.6.1 (2026-12-12)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(ui): 顶栏离开顶部即显示毛玻璃并支持慢滑唤回 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/247
* fix(quiz): 避免菜单和弹窗中的按键误触答题或退出练习 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/250
* fix(quiz): 切到后台时立即保存待写入的续练进度 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/251
* fix(sync): 拒绝残缺进度和异常确认，保留同毫秒的本地历史 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/252
* fix(sync): 本地写入失败后补存遗漏的学习进度 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/253
* fix(learning): 按个人速度估时并校正今日待学与考前复习数量 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/254
* fix(pwa): 后台更新等待用户确认，刷题期间不再自动刷新 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/258
### 性能优化
* perf(learning): 减少大题库切题和输入时的题号列表重复计算 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/255
* perf(home): 加快首页进度汇总与广场筛选，减少无效题库读写 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/256
* perf(home): 加快慢网首屏与强制升级，复用未变的离线资源 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/257
### 文档更新
* docs: 标明旧版前端已废弃并指引贡献者使用新版目录 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/246
### 工程与维护
* test(learning): 固定北京时间以避免每日题量测试跨时区失败 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/248


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.6.0...v6.6.1

## 6.6.0 (2026-12-10)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(ui): 调整导航操作按钮顺序 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/244

<!-- qbank-direct-commits:6.6.0:start -->
### 直接提交

#### 新功能

* feat(ui): hide mobile navigation on upward scroll ([b7a60f6](https://github.com/Junpgle/HFUT-QuestionBank/commit/b7a60f6a401fdb0d9cb27b020646f2d4dfe1b8a2)) — Junpgle
* feat: 支持自定义练习题量和多选题型 ([83da8eb](https://github.com/Junpgle/HFUT-QuestionBank/commit/83da8eb58234ec1daa5eba6a7ee72b28b0c081e6)) — Junpgle
* feat: 私有题库支持多题型组合筛选和自定义题量 ([94d0f43](https://github.com/Junpgle/HFUT-QuestionBank/commit/94d0f43a38e716f4fc410098d2cdb8236a66857e)) — Junpgle
* feat: auto-detect clipboard invite on home page ([78c6f16](https://github.com/Junpgle/HFUT-QuestionBank/commit/78c6f16e54ce5fc1701be0ae1389639c62e3c182)) — Junpgle
* feat: scope clipboard invite detection to app home ([df5efe4](https://github.com/Junpgle/HFUT-QuestionBank/commit/df5efe44bb7a50436be1d6009fedb379798f578b)) — Junpgle

#### 问题修复

* fix: 兼容私有练习多选题型与自定义题量记录 ([c845793](https://github.com/Junpgle/HFUT-QuestionBank/commit/c84579308b1be6d3c0556aac904ad36575186bf7)) — Junpgle
* revert: restore full-width trial banner ([09d6383](https://github.com/Junpgle/HFUT-QuestionBank/commit/09d6383dc7106581f49ea77c69f4c92d141adf80)) — Junpgle
* fix: 全部题型按钮支持全选与全不选切换 ([68a50a3](https://github.com/Junpgle/HFUT-QuestionBank/commit/68a50a326a2510c23e9ab25af1fe6b983120c9f8)) — Junpgle
* fix: 私有练习记录保留全不选题型状态 ([ba64cc2](https://github.com/Junpgle/HFUT-QuestionBank/commit/ba64cc2f621ac8bb249b2a7b670d1023e8d632f4)) — Junpgle
* revert: restore compact navigation tab sizing ([90d9e17](https://github.com/Junpgle/HFUT-QuestionBank/commit/90d9e1762cbcd4e7adcb5476e66bd9ebe8ca5f06)) — Junpgle
* fix: remove empty dashboard announcement grid row in trial mode ([cd14b87](https://github.com/Junpgle/HFUT-QuestionBank/commit/cd14b87e4d3a1db5ae76810da1309dc85a356896)) — Junpgle
* fix: always return promise from site metrics loader ([280f79f](https://github.com/Junpgle/HFUT-QuestionBank/commit/280f79fa394611c2506fbfe764c3a2d59cc8ace7)) — Junpgle

#### 界面与交互

* style: constrain private trial banner width ([edce13d](https://github.com/Junpgle/HFUT-QuestionBank/commit/edce13d94658a6beb8fc880ba7079cffecd8ad1c)) — Junpgle
* style: balance private trial banner width ([61ae368](https://github.com/Junpgle/HFUT-QuestionBank/commit/61ae36899f9b929bcdc731c4e4f42f8a63a6cb7b)) — Junpgle
* style: slightly widen primary navigation pill ([cd41ab6](https://github.com/Junpgle/HFUT-QuestionBank/commit/cd41ab6ff1c445c8aebc111895bcb1ccd73168c4)) — Junpgle
* style: widen primary navigation tab items ([a5915db](https://github.com/Junpgle/HFUT-QuestionBank/commit/a5915db295b28ab4e1345bdcac5fbbbaeadf7c50)) — Junpgle
* style: remove excess outer navigation padding ([81de5ed](https://github.com/Junpgle/HFUT-QuestionBank/commit/81de5edd63bb4317e0a53047d2afebc197d8ce14)) — Junpgle
* style: distribute primary navigation across wider bar ([b6472b1](https://github.com/Junpgle/HFUT-QuestionBank/commit/b6472b1736f94fb81693e7b06fc8f89be254d72e)) — Junpgle
* style: set wider desktop primary navigation width ([3914e25](https://github.com/Junpgle/HFUT-QuestionBank/commit/3914e253d2cfb54aeb2c3d2974c12c16db9d3e85)) — Junpgle
* style: widen overall navbar container slightly ([d7e497c](https://github.com/Junpgle/HFUT-QuestionBank/commit/d7e497c0dd57571f242e192eef8af292c78f143d)) — Junpgle
* style: slightly narrow overall navbar container ([a37a1f9](https://github.com/Junpgle/HFUT-QuestionBank/commit/a37a1f9ed906d279f1045b964b933afee81cc94c)) — Junpgle

#### 工程与维护

* test: 覆盖私有练习题型组合与自定义题量 ([bb1d061](https://github.com/Junpgle/HFUT-QuestionBank/commit/bb1d061dae7bf2d11953b902096e78c2a7e49a9f)) — Junpgle
* test: 覆盖全部题型一键取消选择 ([1b4f9ee](https://github.com/Junpgle/HFUT-QuestionBank/commit/1b4f9ee6f34e1f397196f92015b74fc6587c1888)) — Junpgle
* test: enforce async site metrics loader contract ([f7734a5](https://github.com/Junpgle/HFUT-QuestionBank/commit/f7734a5d82ae93b0e0a75825e199d0fa88528312)) — Junpgle

#### 其他改动

* 合并首页刷题与掌握进度展示 ([977113e](https://github.com/Junpgle/HFUT-QuestionBank/commit/977113ebf4d4a1b769a0a5c64e22913896c049a0)) — Junpgle
* 数据报表近七天学习趋势改为双色堆叠柱状图 ([25bfeca](https://github.com/Junpgle/HFUT-QuestionBank/commit/25bfeca76fefaa623eca2efd011cc9ee9b11c5f1)) — Junpgle
* 首页学习进度改为绿色蓝色灰色堆叠进度条 ([f1fc98e](https://github.com/Junpgle/HFUT-QuestionBank/commit/f1fc98e09b8b869d7f1db2351d230a3b8bdb9b68)) — Junpgle
* 柔化数据报表堆叠柱形图配色与圆角 ([23317d6](https://github.com/Junpgle/HFUT-QuestionBank/commit/23317d6dc0acce0fdb50a740a45189c7b5c0b725)) — Junpgle
* 调整学习趋势柱状图堆叠顺序并消除色块接缝 ([258bed3](https://github.com/Junpgle/HFUT-QuestionBank/commit/258bed3a163d3f3e388434697d0ff8caae5ddd36)) — Junpgle
* 首页学习进度改为蓝底绿层覆盖式展示 ([78c81db](https://github.com/Junpgle/HFUT-QuestionBank/commit/78c81db67d2adef79b75a1d7f8f8f4dadbef0d84)) — Junpgle
* 学习趋势柱状图改为蓝底绿层覆盖并统一圆角 ([7423e7a](https://github.com/Junpgle/HFUT-QuestionBank/commit/7423e7a0c5c28a2163e9a98b5b1f97d66cf9fd5b)) — Junpgle
<!-- qbank-direct-commits:6.6.0:end -->

### 共同协作者

- CH3OH（参与本次版本全部改动的需求讨论与方案协商）

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.5.0...v6.6.0

## 6.5.0 (2026-12-10)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: support Markdown in global announcements by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/241


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.4.0...v6.5.0

## 6.4.0 (2026-12-10)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 动态公告改为 D1 读取 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/239


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.3.0...v6.4.0

## 6.3.0 (2026-12-09)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 背题模式与智能学习集中学习相似题 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/233
* feat(donation): 新增微信与支付宝自愿赞助入口 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/235
* feat: 私有题库邀请码智能分享与自动识别 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/238
### 问题修复
* fix(private-bank): merge duplicate questions and preserve progress by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/236
* fix(private-bank): prevent duplicate update submissions on 409 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/237


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.2.2...v6.3.0

## 6.2.2 (2026-12-08)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(theme): 修复深浅主题切换卡顿与视觉割裂问题 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/231


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.2.1...v6.2.2

## 6.2.1 (2026-12-07)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(ci): tolerate custom-domain edge HTML mismatch by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/228
* fix: 修复私有题库智能学习的空任务渲染竞态 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/229


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.2.0...v6.2.1

## 6.2.0 (2026-12-07)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 升级隐私政策并强制重新确认授权 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/225
### 问题修复
* fix: 私有题库 JSON 导入与学习进度映射 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/220
### 工程与维护
* test: 修正隐私政策重新确认浏览器测试 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/227
### 其他改动
* security(backend)：收紧私有题库 Worker 明文数据出口 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/224


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.1.0...v6.2.0

## 6.1.0 (2026-12-07)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 精简手机端题库练习筛选界面 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/218
* feat: 题库速览防复制与虚拟列表 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/222
* feat: 私有题库内部易错榜 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/223
### 性能优化
* perf: 降低私有题库删除与前端重复请求的 D1 消耗 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/221


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v6.0.0...v6.1.0

## 6.0.0 (2026-12-07)

<!-- Release notes generated using configuration in .github/release.yml at main -->

> Qbank 6.0 是一次面向整体产品体验的升级，重点重构全站导航、首页和题库学习工作区，并完善桌面、平板与手机端的使用体验。

### 全站界面与导航
* 重构全站应用外壳与导航层级，重新梳理首页、题库广场和关于页面的入口与职责。
* 翻新首页信息布局，重新组织欢迎区域、学习数据、继续学习、课程入口和快捷操作，并完善首次访问及未登录引导。
* 优化关于与产品介绍页面，集中展示 Qbank 的功能与使用方式。

### 题库学习体验
* 重构题库学习工作区，统一顶部题库导航、侧栏、搜索筛选和答题区域的布局与视觉样式。
* 优化页面切换体验，学习工作区保持常驻，减少页面整体重载；完善首页与题库广场之间的共享容器过渡动画。
* 私有题库试用复用完整题库主页界面，保持学习、速览等体验的一致性。

### 多端适配与 PWA
* 系统优化宽屏、平板和手机端响应式布局，统一组件高度、圆角、间距与对齐；窄屏下自动折叠侧栏并调整工具布局。
* 新增 PWA 安装引导与设置入口，让用户可以将 Qbank 安装为独立应用。

## What's Changed
### 新功能
* feat(ui): 统一全站界面外壳、导航与信息层级 by @SaltGardenia in https://github.com/Junpgle/HFUT-QuestionBank/pull/191
* feat: 将 dev 分支完整合入 main by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/215
### 问题修复
* fix(ui): 修复 PR #191 的入口、排序与 PWA 回归 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/192
* fix(deps): 按关联工具链分组更新依赖 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/207
* fix(ui): 防止页面切换时顶栏闪回默认状态 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/217
### 工程与维护
* chore(deps): 接入 Dependabot 自动依赖更新 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/201
### 其他改动
* feat(nav): 悬浮顶栏拆分为左右两块并对齐内容 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/193
* fix(nav): 移除首页页签并恢复账号入口 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/194
* feat(home): 首页导航移入 Hero 留白并在滚出后吸顶 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/198
* feat: 免费试用复用完整题库主页 UI by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/199
* refactor: 统一全局导航与独立题库广场 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/200
* refactor: 学习工作区常驻与页面无重载切换 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/212
* feat: 题库首页采用三段式悬浮导航 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/213
* feat: 新增全站 PWA 安装引导与设置入口 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/214

## New Contributors
* @dependabot[bot] made their first contribution in https://github.com/Junpgle/HFUT-QuestionBank/pull/202

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.49.1...v6.0.0

## 5.49.1 (2026-12-06)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 题库广场私有题库按更新时间统一排序 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/187
* fix: 私有题库速览复用完整版阅读界面 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/188
* fix: 补齐私有题库续学与数据报表 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/190


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.49.0...v5.49.1

## 5.49.0 (2026-12-06)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 私有题库广场公开展示与固定随机试用 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/181
* feat: 完善私有题库试用智能学习、突击与解锁衔接 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/183
### 问题修复
* fix: 修复 D1 字节数组导致的私有题库解密失败 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/180
* fix: 完善静态邀请码兑换反馈与授权校验 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/184
* fix: 精简私有题库管理界面并折叠失效邀请码 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/185
* fix: 降低 D1 站点统计和私有题库删除读取量 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/186
### 其他改动
* 诊断并修复私有题库读取会话公钥异常 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/179


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.48.1...v5.49.0

## 5.48.1 (2026-12-06)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* 修复私有题库元数据函数未导入 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/177


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.48.0...v5.48.1

## 5.48.0 (2026-12-06)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 优化题库广场分享入口并支持本地题库转私有题库 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/174
* feat: 放宽社区题库投稿上限并支持 D1 自动分片 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/176


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.47.2...v5.48.0

## 5.47.2 (2026-12-06)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 移除首页统计卡片重复缓存时间 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/171
### 其他改动
* 私有题库：共享管理、会话加密与 Worker 隔离 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/173


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.47.1...v5.47.2

## 5.47.1 (2026-12-05)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 修复首页统计长期停留在缓存 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/169


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.47.0...v5.47.1

## 5.47.0 (2026-12-05)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 题库更新
* feat(banks): 补充《文物精品与中华文明》古琴别称题 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/167
### 新功能
* feat: 优化手机端题目搜索体验 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/166


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.46.0...v5.47.0

## 5.46.0 (2026-12-05)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat(notice): 增加全站考前学习通题库提醒 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/164


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.45.0...v5.46.0

## 5.45.0 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 手机端底部快捷答题卡 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/163
### 问题修复
* fix: 修复无限突击同题连续记忆次数回退 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/162


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.44.4...v5.45.0

## 5.44.4 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 修复答题后工具栏换行导致的题目下移 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/155
* fix: 修复勘误提交按钮被底部评分栏遮挡 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/157
* fix: 修复移动端评分栏遮挡勘误提交按钮 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/160


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.44.3...v5.44.4

## 5.44.3 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 精简走进汉字文化答案变更公告与针对性提醒 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/153


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.44.2...v5.44.3

## 5.44.2 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 修复填空题分号备选答案误判（Mickey 勘误） by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/151


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.44.1...v5.44.2

## 5.44.1 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 同步走进汉字文化 12/4 教师最终题库并迁移进度 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/150


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.44.0...v5.44.1

### 题库来源作者

本版本所涉及的上游题库来源作者（不代表其参与 Qbank 后续代码或解析维护）：

- 加勒比水稻
- gforoosge

## 5.44.0 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 题库更新
* feat(banks): 新增《新青年·习党史》题库并补齐 AI 解析 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/147


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.43.0...v5.44.0

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 桃

## 5.43.0 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 修复无限突击改版后的浏览器回归测试 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/143
### 界面与交互
* test(ui): verify feature guide responsive layouts by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/145


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.42.0...v5.43.0

## 5.42.0 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 无限突击复用智能学习完整答题界面 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/141


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.41.0...v5.42.0

## 5.41.0 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 将无限突击集成到智能学习并共用跳过设置 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/139


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.40.0...v5.41.0

## 5.40.0 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 考前无限突击全员开放与循环强化 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/137
### 其他改动
* fix(ci): 修复 PWA 升级测试历史版本选择 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/136


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.39.0...v5.40.0

## 5.39.0 (2026-12-04)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 题库更新
* fix(banks): cql-hanzi 答案勘误（1题） by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/133
### 其他改动
* feat: 完善答案、解析及题面勘误功能 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/134
* feat: 首页提醒勘误已被采纳 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/135


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.38.0...v5.39.0

## 5.38.0 (2026-12-03)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix(pwa): 独立安全启动与资源加载失败恢复 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/131


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.37.0...v5.38.0

## 5.37.0 (2026-12-03)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* feat(banks): 新增《中国道路的经济解释》题库（337 题） by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/127
* feat(banks): 补齐《中国道路的经济解释》337题 AI 解析 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/129


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.36.0...v5.37.0

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- kreouu

## 5.36.0 (2026-12-03)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* docs: 补充历史题库来源与贡献者署名 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/124
* feat(ui): 首页提示未开启云同步 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/126


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.35.0...v5.36.0

## 5.35.0 (2026-12-03)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* feat(banks): 新增《名侦探柯南与科学探秘》题库（247 题） by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/121
* docs: 自动同步全部题库清单 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/122


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.34.1...v5.35.0

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 早点睡觉

## 5.34.1 (2026-12-03)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* docs: 补充历史题库来源与贡献者署名 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/118


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.34.0...v5.34.1

## 5.34.0 (2026-12-03)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* feat(banks): 新增《新中国史》题库（689 题） by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/112
* docs: 自动同步全部题库清单 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/113
* feat(banks): 新增《红色旅游与文化传承》题库（327 题） by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/115
* docs: 自动同步全部题库清单 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/116
* fix(banks): 补充《新中国史》AI解析 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/117


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.33.0...v5.34.0

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 明知
- W

## 5.33.0 (2026-12-03)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* feat(loading): 优化首次加载进度反馈 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/109


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.32.4...v5.33.0

## 5.32.4 (2026-12-03)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 问题修复
* fix: 本地进度为空时自动只读恢复云端学习记录 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/107


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.32.3...v5.32.4

## 5.32.3 (2026-12-02)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* fix: 本地学习记录读取失败时保护原始数据 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/105


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.32.2...v5.32.3

## 5.32.2 (2026-12-02)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* fix(ci): 修复正式发布 Playwright 运行环境不兼容 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/100
* fix(ci): 修复 PWA 初次安装后的受控页面等待 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/101
* fix(ci): 隔离 Playwright 安装，避免 Babel 依赖解析失败 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/102


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.32.1...v5.32.2

## 5.32.1 (2026-12-02)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* fix: 修复版本更新后页面加载失败的恢复流程 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/97
* fix: 错误页强制刷新并增加 PWA 跨版本发布检查 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/99


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.32.0...v5.32.1

## 5.32.0 (2026-12-02)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 其他改动
* fix: 保留并安全渲染版本更新日志 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/95
* feat: 重构题库速览响应式布局并支持多维排序 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/94


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.31.0...v5.32.0

## 5.31.0 (2026-12-02)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 新功能
* feat: 新增题库速览、相似题聚合与四宫格学习入口 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/91


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.30.1...v5.31.0

## 5.30.1 (2026-12-02)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### 题库更新
* fix(bank): 完整去重合并走进汉字文化题库 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/89
* fix(bank): 合并《走进汉字文化》章节题库及去年自测（262 题、34 道争议题），资料贡献者 @lurunfan，by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/90
### 文档更新
* docs: 补充历史题库来源与贡献者署名 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/87
### 其他改动
* fix(ci): 支持外部题库投稿预览与已合并 PR 补跑 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/86


### 题库贡献者
- @lurunfan：提供《走进汉字文化》277 道整理题及 435 条去年自测记录，用于增量合并与争议答案核对。

**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.30.0...v5.30.1

## 5.30.0 (2026-12-02)

<!-- Release notes generated using configuration in .github/release.yml at main -->

## What's Changed
### AI 解析
* feat(banks): 补充《舌尖上的植物学》429 道题 AI 解析 by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/84


**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.29.0...v5.30.0

## [5.29.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.28.0...v5.29.0) (2026-12-02)


### 新功能

* **banks:** 新增《舌尖上的植物学》题库（429 题） ([c513443](https://github.com/Junpgle/HFUT-QuestionBank/commit/c5134435bd1134c0a3db25f59ac1377f231740e8))
* **banks:** 新增《舌尖上的植物学》题库（429 题） ([91363cb](https://github.com/Junpgle/HFUT-QuestionBank/commit/91363cbf146b39f76b6387063da980227d4a41ab))
* **import:** link custom bank guide in upload dialog ([b896740](https://github.com/Junpgle/HFUT-QuestionBank/commit/b896740eaa70f34775db3ab7b4e44c7653454878))
* **quiz:** label disputed questions and suppress smart-learning grading ([eed6112](https://github.com/Junpgle/HFUT-QuestionBank/commit/eed611278525e3d732f16610f2ebadfc0d1c653c))
* **quiz:** show Hanzi source answer conflict notice on course dashboard ([2b09869](https://github.com/Junpgle/HFUT-QuestionBank/commit/2b098699d249e7b4520aa6c3e3006088b9662720))
* **smart-learning:** add sprint mode and carry over missed study tasks ([8db5602](https://github.com/Junpgle/HFUT-QuestionBank/commit/8db560288f2dd871d1aba21aed0b6185593abc4a))


### 问题修复

* **banks:** annotate conflicting Hanzi answers and exclude mastery ([7add9bd](https://github.com/Junpgle/HFUT-QuestionBank/commit/7add9bdafe5709548628d47c913fc0579bdbf769))
* **banks:** audit and repair Chinese culture question bank ([8822175](https://github.com/Junpgle/HFUT-QuestionBank/commit/8822175ad3c7cb034d966928a51793b335ac5352))
* **banks:** retain source conflict notes in explanations ([755b846](https://github.com/Junpgle/HFUT-QuestionBank/commit/755b84654c8db447bb34138a98cec43d71407e47))
* **learning-sync:** retain legacy study plan start dates ([2e6b943](https://github.com/Junpgle/HFUT-QuestionBank/commit/2e6b943ec672c75c88a43d19642e85c330699f9f))
* **learning:** never count disputed questions as mastered ([0390ed6](https://github.com/Junpgle/HFUT-QuestionBank/commit/0390ed655dca63a0d1a98dfda5a22ae63aed3e8c))
* **learning:** self-rate disputed answer questions ([40256a6](https://github.com/Junpgle/HFUT-QuestionBank/commit/40256a6e95496f1d74996195ecb5a5f581ccab45))
* **mastery:** define source-conflict question exclusions ([e9998e3](https://github.com/Junpgle/HFUT-QuestionBank/commit/e9998e3f02bcc62d1e3a33dec724dccbe8a064de))
* **mastery:** exclude disputed questions before bank load ([a015996](https://github.com/Junpgle/HFUT-QuestionBank/commit/a015996deff91e5f413802726c396f241e5a9365))
* **mastery:** exclude disputed questions from mastery tracking ([63a6f06](https://github.com/Junpgle/HFUT-QuestionBank/commit/63a6f06c121837337958bc11d512226a4da89df9))
* **smart-learning:** protect review reserve and reconcile sprint progress and backups ([c100cb8](https://github.com/Junpgle/HFUT-QuestionBank/commit/c100cb804eeef4d7cb96bbb6014ab8a9a751505d))
* **smart-learning:** resume sprint mode after reload ([ec6eb69](https://github.com/Junpgle/HFUT-QuestionBank/commit/ec6eb69e2e5b1a6b454f81b7d7badf25dc5116df))


### 文档更新

* **quiz:** annotate disputed Hanzi answers with research sources ([793589e](https://github.com/Junpgle/HFUT-QuestionBank/commit/793589e442453e8bda216bb4e7edec5b45232606))
* 补充历史题库来源与贡献者署名 ([bc86abb](https://github.com/Junpgle/HFUT-QuestionBank/commit/bc86abb4a60fc92f8480a39a4a06148bd7af9fe6))
* 补充历史题库来源与贡献者署名 ([8fccb30](https://github.com/Junpgle/HFUT-QuestionBank/commit/8fccb30517af2fd9b5f5efb4bb96e68b688e880a))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- SaltGardenia

## [5.28.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.27.0...v5.28.0) (2026-12-02)


### Features

* **banks:** 新增《书法鉴赏》题库（305 题） ([9de3b9f](https://github.com/Junpgle/HFUT-QuestionBank/commit/9de3b9f381aae673b4df157de085bcdf8f7a5b86))
* **banks:** 新增《书法鉴赏》题库（305 题）并补齐 AI 解析 ([eb041d1](https://github.com/Junpgle/HFUT-QuestionBank/commit/eb041d1b3cad7c02771fd80c756c0f5966b86bcc))


### Bug Fixes

* **banks:** 补充书法鉴赏题库AI解析 ([98e735e](https://github.com/Junpgle/HFUT-QuestionBank/commit/98e735e9648cd9ffc8e523741359b2a883c38a72))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 加勒比水稻

## [5.27.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.26.0...v5.27.0) (2026-12-01)


### Features

* **about:** list community contributors and backend resource status ([6771cea](https://github.com/Junpgle/HFUT-QuestionBank/commit/6771cead835f393bc399380ccfda78f52e90c0b9))


### Bug Fixes

* **about:** distinguish unavailable resource monitoring ([7d321b2](https://github.com/Junpgle/HFUT-QuestionBank/commit/7d321b2f3e13ee351057725c32beda35ccd29643))
* avoid false offline-mode banner ([68315fd](https://github.com/Junpgle/HFUT-QuestionBank/commit/68315fdf2b3052291db4c1bb80599f6705717264))
* **banks:** correct microfilm community attribution ([a4ec639](https://github.com/Junpgle/HFUT-QuestionBank/commit/a4ec6392037ba2451ba387ae59deaf23bff9c513))
* **banks:** restore contributor-requested microfilm attribution ([7cf4127](https://github.com/Junpgle/HFUT-QuestionBank/commit/7cf41271db627a13ce711c342da98c454e67e84d))
* keep consent notice state updates pure ([3872954](https://github.com/Junpgle/HFUT-QuestionBank/commit/387295463f0002706939754ce9af831371fd7cff))

## [5.26.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.25.1...v5.26.0) (2026-12-01)


### Features

* **about:** add project page and contributor acknowledgements ([03b96ee](https://github.com/Junpgle/HFUT-QuestionBank/commit/03b96eec4334f9654ec63fa6944c4b41a98e7ea4))


### Bug Fixes

* **about:** keep contributor jump within hash route ([c7be8fb](https://github.com/Junpgle/HFUT-QuestionBank/commit/c7be8fb4c304e3542cdf249923cb1ba20ebd8a69))

## [5.25.1](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.25.0...v5.25.1) (2026-12-01)


### Bug Fixes

* **privacy:** resume sync without reloading cached sessions ([0f5fbba](https://github.com/Junpgle/HFUT-QuestionBank/commit/0f5fbba2a8be466bc9d6c47f61d034f0f5012029))
* **privacy:** reuse cached consent and allow offline local acceptance ([28a59bf](https://github.com/Junpgle/HFUT-QuestionBank/commit/28a59bf89296e795f87364bee19ca103be74e01d))

## [5.25.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.24.1...v5.25.0) (2026-12-01)


### Features

* **resource-guard:** raise thresholds and allow local fallback on worker outage ([7617ed4](https://github.com/Junpgle/HFUT-QuestionBank/commit/7617ed4db90e1e6763e62a81b45a4dfdfa172d32))

## [5.24.1](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.24.0...v5.24.1) (2026-12-01)


### Bug Fixes

* **sync:** surface server resource warning on first guarded sync ([8535a6e](https://github.com/Junpgle/HFUT-QuestionBank/commit/8535a6e04fd3032e1a66455c8f7bbd9e0f7543c6))


### Performance Improvements

* **frontend:** avoid extra status API calls during normal sync ([4d02d8c](https://github.com/Junpgle/HFUT-QuestionBank/commit/4d02d8c3cee42fba417e947fea49ec0ab2fdb0c1))

## [5.24.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.23.0...v5.24.0) (2026-12-01)


### Features

* **frontend:** pause background API calls during resource protection ([6031037](https://github.com/Junpgle/HFUT-QuestionBank/commit/6031037c1a70c92d41195f8179595b1daef4eb8f))
* **sync:** pause cloud sync gracefully and retain local journals ([91f5e6c](https://github.com/Junpgle/HFUT-QuestionBank/commit/91f5e6c1e98475b3d23373c96f75489c04904647))


### Bug Fixes

* **frontend:** cache unavailable guard status and handle protected metrics ([085ea23](https://github.com/Junpgle/HFUT-QuestionBank/commit/085ea23a95f8eae8f91ba7ade452dbeacec766ab))
* **frontend:** stop non-core requests in critical protection mode ([52eea74](https://github.com/Junpgle/HFUT-QuestionBank/commit/52eea7477818d1bba4afe73486f54adda1ba4d3e))

## [5.23.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.22.1...v5.23.0) (2026-12-01)


### Features

* **banks:** 新增《大国兵器》题库（200 题） ([c940f53](https://github.com/Junpgle/HFUT-QuestionBank/commit/c940f5393b718d6144e1dec49ebcd2c46d357bb4))
* **banks:** 新增《大国兵器》题库（200 题） ([4addd5b](https://github.com/Junpgle/HFUT-QuestionBank/commit/4addd5b4f47a1907aceead10a1198b8c253b288b))
* **content:** 补充大国兵器题库 AI 解析 ([f7801b2](https://github.com/Junpgle/HFUT-QuestionBank/commit/f7801b225dcf4ecb4afa65024aea39b7495a859b))


### Bug Fixes

* **content:** 校正大国兵器第179题解析 ([fea8cf1](https://github.com/Junpgle/HFUT-QuestionBank/commit/fea8cf1acfd4482da989f26c40c940f082a73b4b))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 起立

## [5.22.1](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.22.0...v5.22.1) (2026-12-01)


### Bug Fixes

* **docs:** 修正贡献者 ([15cbe12](https://github.com/Junpgle/HFUT-QuestionBank/commit/15cbe125a24c0bdc7997c3195e5103141ddb801e))

## [5.22.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.21.0...v5.22.0) (2026-12-01)


### Features

* **banks:** 新增《绘画里的中国：走进大师与经典》题库（206 题） ([430c8a3](https://github.com/Junpgle/HFUT-QuestionBank/commit/430c8a33889a5a3d6245bc262085216f60baba98))
* **banks:** 新增《绘画里的中国：走进大师与经典》题库（206 题） ([06be7d7](https://github.com/Junpgle/HFUT-QuestionBank/commit/06be7d77a1cd4f9d755b37f9ab858eb251d0cf6a))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 来财

## [5.21.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.20.0...v5.21.0) (2026-12-01)


### Features

* **banks:** 按题库更新时间排序并标注近期更新 ([4947bbd](https://github.com/Junpgle/HFUT-QuestionBank/commit/4947bbd10bc6afe60b7cc4de956d5fe5e3a2e7f4))
* **banks:** 新增《中华传统文化之戏曲瑰宝》题库（249 题） ([25f782b](https://github.com/Junpgle/HFUT-QuestionBank/commit/25f782bdc89c445a049701541aad947a96e51b0f))
* **banks:** 新增《中华传统文化之戏曲瑰宝》题库（249 题） ([d1c95aa](https://github.com/Junpgle/HFUT-QuestionBank/commit/d1c95aae9542479fae38bbd14b0db7baf5e9a52e))
* **banks:** 新增《中国名画与中华文化》题库（161 题） ([7eb9f7a](https://github.com/Junpgle/HFUT-QuestionBank/commit/7eb9f7a27e35f587f527bd78be5c7daf20558560))
* **banks:** 新增《中国名画与中华文化》题库（161 题） ([bfe1077](https://github.com/Junpgle/HFUT-QuestionBank/commit/bfe10772a8d2e7c17fdaa066e224600ad7959ce4))


### Bug Fixes

* **banks:** 修正微电影题库贡献者署名 ([76bff8e](https://github.com/Junpgle/HFUT-QuestionBank/commit/76bff8e614ba3510161160855d455179e90f12df))
* **banks:** 修正微电影题库贡献者署名 ([621adf2](https://github.com/Junpgle/HFUT-QuestionBank/commit/621adf2a1d1bd3126d8b486bb2ad3eb442b895d7))
* **banks:** 修正微电影题库贡献者署名 ([300da39](https://github.com/Junpgle/HFUT-QuestionBank/commit/300da399f4440024f3d132a2a29e9f91c8f95376))
* **banks:** 修正更新时间标签测试日期 ([3ce1b9d](https://github.com/Junpgle/HFUT-QuestionBank/commit/3ce1b9dc97cba3d9f5619d65190de8949a947f86))
* **banks:** 清理题库解析中的重复原平台说明 ([6a099bd](https://github.com/Junpgle/HFUT-QuestionBank/commit/6a099bd2c79dd82968c109cf5ef99bb150552b16))
* **banks:** 补充清院本临摹题的史料辨析 ([e14cef3](https://github.com/Junpgle/HFUT-QuestionBank/commit/e14cef336f578173db548f431332cfd6c9528e99))
* **banks:** 补全中国名画与中华文化题库AI解析 ([0d7dedf](https://github.com/Junpgle/HFUT-QuestionBank/commit/0d7dedf4cd4d9e69f43c55df0005f93669caf315))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 盛夏
- Chordilyyy

## [5.20.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.19.1...v5.20.0) (2026-12-01)


### Features

* **banks:** 新增《大学美育（同济大学版）》题库（172 题） ([a29f6e3](https://github.com/Junpgle/HFUT-QuestionBank/commit/a29f6e38f88e0ac12633cde779545d6620fc482e))
* **banks:** 新增《大学美育（同济大学版）》题库（172 题） ([2ab71fb](https://github.com/Junpgle/HFUT-QuestionBank/commit/2ab71fb365e032676657e3b70c99858f157dcc0c))
* **banks:** 新增《汉语综合能力实训》题库（219 题） ([4735e5f](https://github.com/Junpgle/HFUT-QuestionBank/commit/4735e5fdbfb6f24e4785c4c6c7b5ae902913cc20))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 六十元
- leisure

## [5.19.1](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.19.0...v5.19.1) (2026-12-01)


### Bug Fixes

* 修复移动端跨标签页题库交接 ([8d6db65](https://github.com/Junpgle/HFUT-QuestionBank/commit/8d6db652cd7f227a56cfd844dd87beb73fe5bf66))

## [5.19.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.18.0...v5.19.0) (2026-12-01)


### Features

* **banks:** 新增《地学景观探秘·审美·文化》社区题库（338题） ([d26001a](https://github.com/Junpgle/HFUT-QuestionBank/commit/d26001a6be17e2c7833ee9450a2614d24cc252a7))
* **banks:** 新增《地学景观探秘·审美·文化》社区题库（338题） ([7126bcb](https://github.com/Junpgle/HFUT-QuestionBank/commit/7126bcb407089ddfbcb7c61e73d0ce147a3bbab9))
* **banks:** 注册《地学景观探秘·审美·文化》社区题库 ([20de142](https://github.com/Junpgle/HFUT-QuestionBank/commit/20de14275e742b6536b1e92885edc98ece524a19))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- 皖岁爷

## [5.18.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.17.0...v5.18.0) (2026-12-01)


### Features

* **banks:** 新增《数字影视编导与制作》题库（495 题） ([92be8ab](https://github.com/Junpgle/HFUT-QuestionBank/commit/92be8ab1cde22e2c3486e15f7d55a7cef6fa45ce))
* **banks:** 新增《数字影视编导与制作》题库（495 题） ([206585c](https://github.com/Junpgle/HFUT-QuestionBank/commit/206585ce3981b84ad424735d770f5d06682b0807))
* **banks:** 新增《漫画艺术欣赏与创作》题库（344 题） ([bdce1d9](https://github.com/Junpgle/HFUT-QuestionBank/commit/bdce1d915b0cb97146112aaaf72bf204049268c7))
* **banks:** 新增《漫画艺术欣赏与创作》题库（344 题） ([6b0b59b](https://github.com/Junpgle/HFUT-QuestionBank/commit/6b0b59b438ab4eeb9bf7e2b1f6ca8165972ddb3e))
* **题库:** 补充形势与政策5同题解析及首批新题解析 ([31fd5a1](https://github.com/Junpgle/HFUT-QuestionBank/commit/31fd5a1d28d9a8b6ed0adda56531a47440daf9f3))
* **题库:** 补充形势与政策5第三批100题AI解析 ([25ab018](https://github.com/Junpgle/HFUT-QuestionBank/commit/25ab01839a1369671ba3513d6974c255cc96e5b1))
* **题库:** 补充形势与政策5第二批100题AI解析 ([3e3cf5e](https://github.com/Junpgle/HFUT-QuestionBank/commit/3e3cf5e7c9a21e52cac51e3cf02d5e9d29e9f1b6))
* **题库:** 补全抽象艺术学447题AI解析 ([68086f2](https://github.com/Junpgle/HFUT-QuestionBank/commit/68086f24ab61646d7b8a610e71cb6e7e5e1de0b7))
* **题库:** 补全漫画艺术欣赏与创作344题AI解析 ([913b101](https://github.com/Junpgle/HFUT-QuestionBank/commit/913b101a70d34baa0aa9ec5512d9345ca3916d7d))
* **题库:** 补齐形势与政策5最后99题AI解析 ([a844710](https://github.com/Junpgle/HFUT-QuestionBank/commit/a844710db4ec7ae93bb8654595a1a4c8aa0c8976))


### Bug Fixes

* **banks:** 修正数字影视编导与制作题库提供者署名 ([10e19e6](https://github.com/Junpgle/HFUT-QuestionBank/commit/10e19e6e9084d2205dfe8244f352ca04de083735))
* **banks:** 补充数字影视编导与制作单选题解析 ([22211a2](https://github.com/Junpgle/HFUT-QuestionBank/commit/22211a2c001d9159d92d28ff9fd7f15d5772d5c4))
* **banks:** 补充数字影视编导与制作多选题解析 ([da4e889](https://github.com/Junpgle/HFUT-QuestionBank/commit/da4e88918c95c4fc1f42a68722dcc1db27236598))
* **banks:** 补齐数字影视编导与制作判断题解析 ([9798ab4](https://github.com/Junpgle/HFUT-QuestionBank/commit/9798ab48663a2d4f981ea9ea53b2362631ff6ab9))
* **learning:** 按题型和实际学习速度估算剩余时间 ([61abb28](https://github.com/Junpgle/HFUT-QuestionBank/commit/61abb28fc050a7adc01d1733051cb7c506180e87))
* **投稿:** 完善触发重试、故障诊断和补偿提示 ([ecbc536](https://github.com/Junpgle/HFUT-QuestionBank/commit/ecbc5369af2ad5edb96056e2cd3561a4e89a03e5))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- suiwint
- 轻羽

## [5.17.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.16.0...v5.17.0) (2026-12-01)


### Features

* **banks:** 新增《形势与政策 5》题库（798 题） ([c518eb0](https://github.com/Junpgle/HFUT-QuestionBank/commit/c518eb07e47cca3e75488c27356137f459463142))
* **banks:** 新增《形势与政策 5》题库（798 题） ([0d83872](https://github.com/Junpgle/HFUT-QuestionBank/commit/0d83872ba21ed783cdebca2fbbd1d95eab2cac7d))
* **banks:** 新增《抽象艺术学》题库（447 题） ([40dec9f](https://github.com/Junpgle/HFUT-QuestionBank/commit/40dec9fc739ac74b3da30f741075104ae390be59))
* **banks:** 新增《抽象艺术学》题库（447 题） ([563fd70](https://github.com/Junpgle/HFUT-QuestionBank/commit/563fd70003d3a7b06bbc1198d42ad394ab78adf2))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- Junpgle
- newma

## [5.16.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.15.0...v5.16.0) (2026-11-30)


### Features

* **learning:** 统计每日有效学习时长并支持跨设备去重同步 ([3f87720](https://github.com/Junpgle/HFUT-QuestionBank/commit/3f877203eaac928d4428b01787d77d87ddd97a2e))
* **ui:** 首页展示当前应用版本号 ([3758760](https://github.com/Junpgle/HFUT-QuestionBank/commit/3758760fda6586a17842c3fd65de14db466362c2))


### Bug Fixes

* **ui:** 更新首页学习寄语，减少生硬鸡汤文案 ([494c2f5](https://github.com/Junpgle/HFUT-QuestionBank/commit/494c2f502f2227191e8c180ea990ae3833262ebf))

## [5.15.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.14.0...v5.15.0) (2026-11-30)


### Features

* **ui:** 完善搜索重排、学习结算与手势动效 ([2e544a9](https://github.com/Junpgle/HFUT-QuestionBank/commit/2e544a9b8c3e20d5e6857fbf74e24d95ba1fe772))
* **ui:** 完善解析收展和弹窗退出动效 ([eb49ecd](https://github.com/Junpgle/HFUT-QuestionBank/commit/eb49ecd6b3aeebca78d8eba1f025a0e6db1d82cc))
* **ui:** 统一学习页面动效与交互反馈 ([9ccfdaf](https://github.com/Junpgle/HFUT-QuestionBank/commit/9ccfdaf91a4e3c8559a77ed6cfca97a6a22e64c3))


### Bug Fixes

* **ui:** 修复切题滚动位置与重复结算风险 ([7d65fb5](https://github.com/Junpgle/HFUT-QuestionBank/commit/7d65fb50652406d72908acd9f86e5d14bb15809d))
* **ui:** 修复历史答题反馈与动效回归断言 ([9209547](https://github.com/Junpgle/HFUT-QuestionBank/commit/9209547172345aca7cf2410b6cae5b65288f2c46))
* **ui:** 修复连续操作与视口变化中的动效冲突 ([05f63b5](https://github.com/Junpgle/HFUT-QuestionBank/commit/05f63b5aba4b8fc562551532e1894c800bdf52ea))
* **ui:** 完善动效中断与键盘交互边界 ([bc57ae7](https://github.com/Junpgle/HFUT-QuestionBank/commit/bc57ae7c62d903a9fe914334ffe2007f9a15229e))
* **ui:** 防止残留手势与弹窗取消导致交互异常 ([0d7a37e](https://github.com/Junpgle/HFUT-QuestionBank/commit/0d7a37ee608c879999ebcd9af9a5a045c1db9375))

## [5.14.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.13.1...v5.14.0) (2026-11-30)


### Features

* **auth:** 支持用户名和邮箱登录 ([caf432b](https://github.com/Junpgle/HFUT-QuestionBank/commit/caf432b864a4b0fe1e692dd46bb33613057b2c0f))
* **ui:** 为左右手布局切换添加平滑位移动画 ([bade146](https://github.com/Junpgle/HFUT-QuestionBank/commit/bade146478a86ef49c2ba1a7db4d9eb7cc66948e))

## [5.13.1](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.13.0...v5.13.1) (2026-11-30)


### Bug Fixes

* **ci:** 修复题库增量后的题量校验与发版测试遗漏 ([a43e2fd](https://github.com/Junpgle/HFUT-QuestionBank/commit/a43e2fdb8ec2f8edabc2a75cad372cbe6bf9543f))

## [5.13.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.12.1...v5.13.0) (2026-11-30)


### Features

* **banks:** 增量补充走进汉字文化题目并完善题源标注 ([b97fc50](https://github.com/Junpgle/HFUT-QuestionBank/commit/b97fc508ab5402aef88792066f04eaa14d2d103d))

## [5.12.1](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.12.0...v5.12.1) (2026-11-30)


### Bug Fixes

* **import:** 接入 Qbank Collector 雨课堂采集 ([8391671](https://github.com/Junpgle/HFUT-QuestionBank/commit/8391671ed6353690201bc0170964514218216a30))

## [5.12.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.11.0...v5.12.0) (2026-11-30)


### Features

* **import:** 支持采集扩展直接导入自定义题库 ([ffd055d](https://github.com/Junpgle/HFUT-QuestionBank/commit/ffd055d6e995bc62b3311b62fcf5aaa39fe9824c))


### Bug Fixes

* **import:** 避免扩展导入完成后重复关闭弹窗 ([b0ba57a](https://github.com/Junpgle/HFUT-QuestionBank/commit/b0ba57acd8557752df1efd7b299dd6b3cf9106f4))

## [5.11.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.10.0...v5.11.0) (2026-11-30)


### Features

* **banks:** 审核社区题库投稿 ([a07c88e](https://github.com/Junpgle/HFUT-QuestionBank/commit/a07c88efebf73db41ed3e19ccb45d1e04f196fa1))
* **banks:** 支持已有题库增量投稿 ([c385715](https://github.com/Junpgle/HFUT-QuestionBank/commit/c38571507422b7adbffdacc19cc1973062f38e05))
* **banks:** 收录社区贡献题库 ([7380f70](https://github.com/Junpgle/HFUT-QuestionBank/commit/7380f70c1cd85df63339df98a3d8c159c7d21849))
* **contributions:** 改为投稿事件触发审核工作流 ([3d3eab7](https://github.com/Junpgle/HFUT-QuestionBank/commit/3d3eab7750a15a80044b920608985eb39e644fbe))
* **ui:** 重构贡献题库为自适应两步投稿弹窗 ([c9b04cb](https://github.com/Junpgle/HFUT-QuestionBank/commit/c9b04cb564854123e84bd7e509889fcfe35b8780))


### Bug Fixes

* **ui:** 统一全站移动端安全区与滚动视口 ([144cf45](https://github.com/Junpgle/HFUT-QuestionBank/commit/144cf4582e777513684365dc5097bf27b0a3108b))

### 社区贡献者

感谢以下贡献者为本次版本的题库建设提供支持：

- Junpgle

## [5.10.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.9.1...v5.10.0) (2026-11-30)


### Features

* **banks:** 接收学习通扩展临时投稿草稿 ([14c5dc8](https://github.com/Junpgle/HFUT-QuestionBank/commit/14c5dc8d36bd96f54deb1bed90f3c1c8d384d932))
* **banks:** 简化社区题库投稿与自动注册审核 ([0b3bbc6](https://github.com/Junpgle/HFUT-QuestionBank/commit/0b3bbc652a5abfd24f3acc18fac270c79bbc38b0))


### Bug Fixes

* **learning:** 更新弹窗打开时暂停智能学习快捷键 ([b00ef10](https://github.com/Junpgle/HFUT-QuestionBank/commit/b00ef104a28596257335766d63a7636a59e97d22))
* **ui:** 修复安卓系统导航栏主题色与课程主页安全区 ([928984e](https://github.com/Junpgle/HFUT-QuestionBank/commit/928984e865b3246c254ca44ccae7942326217f9c))
* **ui:** 提升全局更新弹窗层级并隔离转场名称 ([9ec0af9](https://github.com/Junpgle/HFUT-QuestionBank/commit/9ec0af9136abc8e3638ee68e91a81ac0ed97b152))
* **update:** 全局显示更新提示并定期检测版本 ([da106d0](https://github.com/Junpgle/HFUT-QuestionBank/commit/da106d08398720ebe582a6a61b90c6f1261c1687))
* **update:** 将版本检测间隔调整为六小时 ([10053e1](https://github.com/Junpgle/HFUT-QuestionBank/commit/10053e1116ed6ac8deddf9149938672d9e8e4146))

## [5.9.1](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.9.0...v5.9.1) (2026-11-30)


### Bug Fixes

* **ui:** 修复更新提示弹窗滚动及宽屏适配 ([aa14799](https://github.com/Junpgle/HFUT-QuestionBank/commit/aa14799e7095bec9e5bec88d8bf0c14be29f34a0))

## [5.9.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.8.0...v5.9.0) (2026-11-30)


### Features

* **banks:** 新增题库广场与个人题库管理 ([cf884d7](https://github.com/Junpgle/HFUT-QuestionBank/commit/cf884d714838c1f7093730ab4b589bfb66b14eca))
* **ui:** 为题库广场添加双向共享元素转场动画 ([6ff84cd](https://github.com/Junpgle/HFUT-QuestionBank/commit/6ff84cd921b7f31635879393e31e7219a85e6fed))
* **ui:** 收藏与掌握按钮按可用宽度自动折叠并短暂展开反馈 ([c140357](https://github.com/Junpgle/HFUT-QuestionBank/commit/c140357ceed2a5ba180c98e645e506f543942c93))


### Bug Fixes

* **auth:** 支持未认证账号安全找回并完善邮件发送重试 ([503fc03](https://github.com/Junpgle/HFUT-QuestionBank/commit/503fc0394afd08168d1183d6d7a53aa680083416))
* **auth:** 注册及密码修改统一二次确认与隐藏输入 ([4b6da4c](https://github.com/Junpgle/HFUT-QuestionBank/commit/4b6da4c3ea0d48fb41fb5ed25368f0ae6f5dfe8f))
* **banks:** 下架存在质量问题的2026春形势与政策题库 ([4a9b7e4](https://github.com/Junpgle/HFUT-QuestionBank/commit/4a9b7e42ad4007f00e4689aca92e7e195c5a558d))
* **banks:** 补充2026春形势与政策第1034至1119题解析并标注答案疑点 ([a8b1bec](https://github.com/Junpgle/HFUT-QuestionBank/commit/a8b1bec5955f41499937afe283d4289e50d223d1))
* **banks:** 补充2026春形势与政策第851至935题解析 ([f60a3eb](https://github.com/Junpgle/HFUT-QuestionBank/commit/f60a3eb62a009ed4adca82fb700f449d2feb1dae))
* **banks:** 补充2026春形势与政策第936至999题解析 ([66583dd](https://github.com/Junpgle/HFUT-QuestionBank/commit/66583dda036ce113163a9600431db5c6134d53f8))
* **banks:** 补充跨选及慕课题库标签 ([dfd83d0](https://github.com/Junpgle/HFUT-QuestionBank/commit/dfd83d050edac2ea5137b2e8596fefb6350f9ad6))
* **banks:** 补齐早期题库的AI解析标签 ([7b6bc64](https://github.com/Junpgle/HFUT-QuestionBank/commit/7b6bc640a9e1dce7cd6282d1e585273c52e39f0a))
* **pwa:** 解除桌面应用竖屏锁定以支持横竖屏切换 ([e3c73ce](https://github.com/Junpgle/HFUT-QuestionBank/commit/e3c73ce795ef1b299cc9dc99d7107105e651503e))
* **ui:** 修复苹果手机刷题页面刘海遮挡顶部按钮 ([c3d00e3](https://github.com/Junpgle/HFUT-QuestionBank/commit/c3d00e31fc7863aa0a7722dd52fef07b5e080d20))
* **ui:** 区分收藏与掌握按钮的切题动画状态 ([69be1ca](https://github.com/Junpgle/HFUT-QuestionBank/commit/69be1ca51a85411a79b0fa9d6a227e601b79567b))
* **ui:** 将刷题与背题的左右手切换融入翻题胶囊操作栏 ([29549a7](https://github.com/Junpgle/HFUT-QuestionBank/commit/29549a7ee6f93597396bf75856afb2c67c665bff))
* **ui:** 将题库广场融入首页课程卡片网格 ([d846050](https://github.com/Junpgle/HFUT-QuestionBank/commit/d8460502ff0fae7dbd921cc8cc91c6f62a85144a))
* **ui:** 统一宽屏刷题背题与智能学习的左右手切换样式 ([559a76e](https://github.com/Junpgle/HFUT-QuestionBank/commit/559a76e978d0a6af9af095b08bfbadad85515e91))
* **ui:** 统一题库广场标签筛选样式 ([f7c12f1](https://github.com/Junpgle/HFUT-QuestionBank/commit/f7c12f17731498297e3cab5468b2611be6625078))
* **ui:** 进入题库广场时重置滚动位置 ([3dd3efe](https://github.com/Junpgle/HFUT-QuestionBank/commit/3dd3efed5c12c7eeb77d86a1694267681905be73))
* **update:** 首页集中强制刷新并修复缓存清理竞态 ([6d560de](https://github.com/Junpgle/HFUT-QuestionBank/commit/6d560de3f87c619b74d25fdf68bcb0a2c7e1ba19))

## [5.8.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.7.0...v5.8.0) (2026-11-30)


### Features

* **banks:** 新增刷题小站四门课程题库 ([4094614](https://github.com/Junpgle/HFUT-QuestionBank/commit/40946145d6946c2273fd33a5120be6a1020ec027))
* **banks:** 新增宋崇导演教你拍摄微电影题库 ([2f92390](https://github.com/Junpgle/HFUT-QuestionBank/commit/2f92390864b96ceb21139711d301f7b565800ca5))
* **learning:** 根据实际错选优先推荐易混题 ([a21ea3f](https://github.com/Junpgle/HFUT-QuestionBank/commit/a21ea3ff91af5d6949d05fb70808a6c3c6008fbe))
* **learning:** 跨天累计错选记录并双向推荐易混题 ([c6b142f](https://github.com/Junpgle/HFUT-QuestionBank/commit/c6b142f18ccb63097512f7f4007caaee033be6e6))
* **question-bank:** support fill questions in academy Maogai parser ([f04be17](https://github.com/Junpgle/HFUT-QuestionBank/commit/f04be177e1f06e0b674e583f99e3fa6f24b955c4))
* **ui:** 支持移动宽屏答题左右手布局切换 ([4ddfc14](https://github.com/Junpgle/HFUT-QuestionBank/commit/4ddfc145690b0e1f4d577d71d234d31041eaa613))


### Bug Fixes

* **banks:** innovation 解析勘误（1题） ([eec94ea](https://github.com/Junpgle/HFUT-QuestionBank/commit/eec94eac36802ec800fa306116b5deb33f8a68da))
* **banks:** review innovation explanation corrections ([1e1fcdf](https://github.com/Junpgle/HFUT-QuestionBank/commit/1e1fcdf2792ffe90c1dc0394d63860651ee09016))
* **banks:** 补充2026春形势与政策前160题解析 ([8f58713](https://github.com/Junpgle/HFUT-QuestionBank/commit/8f587134648150ec63592b99d2e56077f9eb04be))
* **banks:** 补充2026春形势与政策第161至248题解析 ([82289e6](https://github.com/Junpgle/HFUT-QuestionBank/commit/82289e600d96dc4a6bf76b1330aea6c8839fcbff))
* **banks:** 补充2026春形势与政策第250至382题解析 ([9b9338e](https://github.com/Junpgle/HFUT-QuestionBank/commit/9b9338ecca644769b7b6c8826ddfbcc8a09171e7))
* **banks:** 补充2026春形势与政策第383至502题解析 ([68419d9](https://github.com/Junpgle/HFUT-QuestionBank/commit/68419d93098461d135db879ad0ca6c8a2c4129e5))
* **banks:** 补充2026春形势与政策第503至613题解析 ([54a920d](https://github.com/Junpgle/HFUT-QuestionBank/commit/54a920d3c80f6164aed796d06b1a01e5f699c430))
* **banks:** 补充2026春形势与政策第614至678题解析 ([19ed3bf](https://github.com/Junpgle/HFUT-QuestionBank/commit/19ed3bf0ede2b2d7b5e7fa0a0f964cbf1ca2c023))
* **banks:** 补充2026春形势与政策第679至765题解析 ([d46a2c3](https://github.com/Junpgle/HFUT-QuestionBank/commit/d46a2c3bacf038ff65adeef8be9b1d6d3e0ea435))
* **banks:** 补充2026春形势与政策第766至850题解析 ([bbe514e](https://github.com/Junpgle/HFUT-QuestionBank/commit/bbe514e3c690a13c8a46104445126a524dcbb213))
* **banks:** 补充就业指导前200题解析 ([4175d6f](https://github.com/Junpgle/HFUT-QuestionBank/commit/4175d6f610dde83bcf52ffa85d70a4b0a13dacc9))
* **banks:** 补充就业指导第201至400题解析 ([02a4173](https://github.com/Junpgle/HFUT-QuestionBank/commit/02a41738137b430b82e5a35e417a281d21397a05))
* **banks:** 补充就业指导第401至600题解析 ([29f04bb](https://github.com/Junpgle/HFUT-QuestionBank/commit/29f04bbb1cc25039d03179e07e3a10a5f73af94c))
* **banks:** 补全就业指导剩余224题解析 ([f4857fb](https://github.com/Junpgle/HFUT-QuestionBank/commit/f4857fbeaf2d00da8a05607bd2caa2144daa5883))
* **banks:** 补全社会学与中国社会题库解析 ([9e985b1](https://github.com/Junpgle/HFUT-QuestionBank/commit/9e985b14f296f08c20a35cfd90284441d2ced972))
* **banks:** 补全走进汉字文化题库解析 ([2b861fa](https://github.com/Junpgle/HFUT-QuestionBank/commit/2b861fa99d9689a792683d9ece0863dd182cc289))
* **corrections:** default to account nickname and support explicit anonymous submission ([09581bc](https://github.com/Junpgle/HFUT-QuestionBank/commit/09581bc61c6fae5e1a853527168769b0387688ff))
* **question-bank:** correct 48 judgment answers and restore 22 fill questions ([b28280b](https://github.com/Junpgle/HFUT-QuestionBank/commit/b28280b8a82b86f0defb63f998ea6fe8997d172e))
* **question-bank:** flag conflicting and malformed Maogai questions ([9a0b026](https://github.com/Junpgle/HFUT-QuestionBank/commit/9a0b026bab49c7d699fcf7d97313efc3ba8ae3ee))
* **question-bank:** review ethics and law explanations ([cd75987](https://github.com/Junpgle/HFUT-QuestionBank/commit/cd759874b01d152c4cfab9e3db903b94863a9197))
* **question-bank:** review ethnic community explanations ([8c05afe](https://github.com/Junpgle/HFUT-QuestionBank/commit/8c05afee2a90a5a1043d59f86a74eb01caf4a349))
* **question-bank:** review Mao Zedong thought explanations ([6813d50](https://github.com/Junpgle/HFUT-QuestionBank/commit/6813d508d87925cc04330a4b291822f825c27fe1))
* **question-bank:** review Marxism principle explanations ([b3d5895](https://github.com/Junpgle/HFUT-QuestionBank/commit/b3d589550ebce3bd7e691d612329a8806a8fc359))
* **question-bank:** review modern Chinese history explanations ([fea7e9b](https://github.com/Junpgle/HFUT-QuestionBank/commit/fea7e9b2b727c188b87390151f56908b1db5a725))
* **question-bank:** review Xi Jinping thought explanations ([34ba291](https://github.com/Junpgle/HFUT-QuestionBank/commit/34ba2918b44fcaa6f904feb4fc9d59f91423bc8d))
* **question-bank:** verify current affairs explanations against sources ([1c7b1ea](https://github.com/Junpgle/HFUT-QuestionBank/commit/1c7b1ea5ea39790269e3b2a50a976bfcf81c387f))
* **search:** 修复智能学习模式选项搜索及结果展示 ([c7c8bf2](https://github.com/Junpgle/HFUT-QuestionBank/commit/c7c8bf2a2afe9c4cf096da582185c097e1f48d42))
* **ui:** 防止移动端切换应用及全屏变化后误触答题按钮 ([42ab760](https://github.com/Junpgle/HFUT-QuestionBank/commit/42ab7605aab1bba9f02678ae6241829178e91b87))

### 社区贡献者

感谢以下贡献者为本次版本收录的社区题库提供支持：

- 条小条（《宋崇导演教你拍摄微电影》）

### 题库来源作者

本版本所涉及的上游题库来源作者（不代表其参与 Qbank 后续代码或解析维护）：

- gforoosge

## [5.7.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.6.0...v5.7.0) (2026-11-30)


### Features

* **banks:** add first batch of labeled AI explanations across eight course banks ([15b8e46](https://github.com/Junpgle/HFUT-QuestionBank/commit/15b8e46db126fe8a3b25a9cdb46f307ffe6818e9))
* **banks:** add reviewed question corrections with optional public attribution ([df9b079](https://github.com/Junpgle/HFUT-QuestionBank/commit/df9b0796c46227fd7928e4c3ffd538a90fdadd2f))
* **banks:** expand labeled AI explanations in eight course banks ([4b8eeeb](https://github.com/Junpgle/HFUT-QuestionBank/commit/4b8eeeb38aabb0ee6c088c73deed0896857c3e0a))


### Bug Fixes

* **banks:** validate correction workflow in CI and harden public review ([53ab183](https://github.com/Junpgle/HFUT-QuestionBank/commit/53ab1835ba661e9d69232f8afc21ff789b163ecc))

## [5.6.0](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.5.1...v5.6.0) (2026-11-29)


### Features

* **preview:** connect trusted PR previews to production API ([b988593](https://github.com/Junpgle/HFUT-QuestionBank/commit/b9885934459d0dd8cc9ad2c5b759be248e9d3529))

## [5.5.1](https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.5.0...v5.5.1) (2026-11-29)


### Bug Fixes

* **ci:** validate version imports and serialize PR preview publishing ([b5b66fd](https://github.com/Junpgle/HFUT-QuestionBank/commit/b5b66fdc3f287d2f223343b541c2006110ae6c35))

### 题库来源作者

本版本所涉及的上游题库来源作者（不代表其参与 Qbank 后续代码或解析维护）：

- SaltGardenia

## Changelog

从 v5.5.0 起，后续前端版本由 Release Please 管理。既有版本历史见 [历史更新日志](../docs/changelog.md)。
