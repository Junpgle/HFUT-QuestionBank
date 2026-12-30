# Qbank 贡献指南

感谢你为 Qbank 贡献课程题库、勘误、解析或代码。无论是否会编程，都可以参与。

[在线使用](https://qbank.junpgle.dev/) · [提交 Issue](https://github.com/Junpgle/HFUT-QuestionBank/issues/new) · [导入格式与 Schema](docs/import-schema.md)

> [!NOTE]
> 开发新功能、调整界面或修复前端问题时，请修改 [`hfut-quiz_cf/`](hfut-quiz_cf/)（旧版前端 `hfut-quiz/` 已移除）。

## 快速投稿（网站或 GitHub）

**GitHub 用户：** 打开 [Issue 模板选择页](https://github.com/Junpgle/HFUT-QuestionBank/issues/new/choose)，选择「贡献新题库」或「补充已有题库」，上传 Qbank JSON 或仅含一份 JSON 的 ZIP，填写来源及授权。机器人自动校验、生成新题库或社区题库增量的审核 PR；旧内置题库仍须人工合并。无需 Fork 或编程。Issue、附件、讨论及 GitHub 用户名均公开；题库署名可自定义（最多 24 个字符），留空则在题库中显示为“匿名用户”，不会隐藏 Issue 页面的 GitHub 身份。

登录网站，打开题库广场 → 贡献题库，填写课程名称、来源与分享授权，选择已导入的自定义题库或上传 Qbank JSON，检查预览后提交。Excel / Word 可先导入本地再一键贡献。也可在首页自定义题库卡片点击上传图标直接进入投稿。可选择匿名署名，在账号与数据查看进度、撤回待处理投稿；无需 GitHub 账号或编程。维护者审核机器人 PR 后才发布。

新社区题库使用共享注册表和通用加载器，旧题库保持原 ID。维护说明见 [社区题库投稿](docs/bank-contributions.md)。也可通过 GitHub Issue / PR 投稿，带图或超大题库请联系维护者。

## 1. 选择贡献方式

| 我想做什么 | 推荐方式 |
| --- | --- |
| 分享一门新课程的题库 | 整理 JSON、Excel 或 Word，通过 Issue 投稿，不要求编程 |
| 给已有课程补充题目 | 提交增量题目及对应章节，通过 Issue 或 PR |
| 更正题目、答案、解析 | 提交包含原题与依据的 Issue / PR |
| 补充功能、修复 Bug | Fork 后创建分支并提交 PR |
| 仅供自己复习 | 在网站导入自定义题库，无需向项目提交 |

题库投稿不等于立即发布；维护者审核题目、来源与技术适配后，才会将其纳入内置题库。

## 2. 新增题库（无需编程）

### 准备资料

- 优先提交一门课程的完整题库，也接受注明覆盖范围的章节题库、学生自测或历年复习题。
- 提供课程全称、适用学校/校区（如有）、学期或教材版本、题目来源、章节范围及题量。
- 请确认题目及答案来源可靠，保留原有选项顺序、标准答案及已有解析。不能确定答案的题目单独列出，不要猜测。
- 仅提交自己有权公开分享的内容。删除姓名、学号、账号、成绩等个人信息；不要提交未公开试卷、受限制的考试材料、账号凭证、课程密钥或未经授权的内容。
- 如来自第三方项目，注明作者、原始链接、内容许可及修改内容。不能因题目在网页上可见，就认为允许公开再分发。

### 整理为推荐格式

优先使用 [Qbank JSON Schema](docs/schemas/question-bank.schema.json)，也接受 [Excel / Word 格式](docs/import-schema.md)。可下载 [五种题型的完整 JSON 示例](docs/examples/question-bank.json)。

```json
{
  "questions": [
    {
      "type": "single",
      "question": "TCP 建立连接需要经过几次握手？",
      "options": ["两次握手", "三次握手", "四次握手", "一次握手"],
      "answer": "B",
      "explanation": "TCP 通过三次握手建立连接。",
      "category": "传输层",
      "memoryKeywords": ["TCP", "三次握手"]
    }
  ]
}
```

| 题型 | type | 推荐答案写法 |
| --- | --- | --- |
| 单选 | single | `"B"` |
| 多选 | multiple | `"AC"` |
| 判断 | judgment | `true` 或 `false` |
| 填空 | fill | `"TCP"` 或 `"填空1：TCP；填空2：UDP"` |
| 简答 | big | `"完整参考答案"` |

选择题需要连续、非空的选项，数字下标从 0 开始；填空的等价答案用 / 或 | 分隔。解析和记忆关键词可选，已有解析请保留，没有解析不必编造。详细规则及兼容限制见[导入规范](docs/import-schema.md)。

### 学习平台个人自测

如题目来自已授权使用和分享的个人学习资料，可使用配套项目 [Qbank Collector 题库采集助手](https://github.com/Junpgle/Qbank-Collector)，支持学习通和雨课堂已完成的个人自测结果回顾页。扩展只整理当前页面已显示的内容，不绕过平台权限；采集后请核对原卷题量、题干、选项和答案，尤其留意标记为待人工核对的填空题。

仅供个人复习时，选择扩展的「导入自定义题库」，可直接交接到 Qbank 预览并保存为本地个人题库，不会公开。准备共享时，选择「公开投稿至 Qbank」，仍需登录、填写来源及分享授权、核对题目并主动提交审核。也可选择「导出 Qbank JSON」后手动上传；不要将扩展内部备份 JSON 或答题记录当作投稿文件。

### 预览与投稿

先在 [Qbank](https://qbank.junpgle.dev/) 首页进入「上传自定义题库」，选中文件并点击「预览解析」，核对题量、章节、题型、答案。预览只显示前十题，建议本地导入后额外抽查其他章节和题型。

通过 [新建 Issue](https://github.com/Junpgle/HFUT-QuestionBank/issues/new/choose) 选择专用表单投稿。自动处理仅接受公开 GitHub JSON / 单 JSON ZIP 附件；下面的完整模板也可用于需人工处理的特殊材料。如果材料不能公开，请不要附在公开 Issue 中。

```markdown
标题：[题库投稿] 课程名称

- 课程全称：
- 适用学校/校区（如有）：
- 学期 / 教材版本：
- 来源与原始链接：
- 作者 / 整理者（可选署名）：
- 允许公开共享的依据或内容许可：
- 题目总数及题型分布：
- 覆盖章节：
- 是否含标准答案与解析：
- 是否已在 Qbank 导入并抽查：
- 已知疑问、缺失内容或重复题：
- 附件 / 下载链接：
```

## 3. 补充现有题库与勘误

先查看[已有题库清单](docs/question-banks.md)，不要为同一来源的同一课程重复建立科目。不同教材、学校或学期存在明显考试口径差异时，请标注版本，交由维护者决定是否独立建库。

补充题目请提供增量文件，指出目标科目及章节。比较题干、选项文本和正确答案，注意选项顺序不同但内容相同的重复题；同题干不同选项或标准答案冲突时应单独复核，不能简单覆盖。

### 重复题处理规范

- 已确认的重复题不物理删除、不隐藏：题库与各分卷保留全部题目展示，保持原始题量（如创新创业题库 1568 题、OLD-99 经典题库 976 题）。不得通过删题处理重复。
- 仅在题干、选项、题型与答案均确认等价后，才可建立 `duplicateOf`/`groupKey` 等价组；选项不同、题型不同、题干存在实质差异或答案冲突的题目不得自动归并，应先单独复核。
- 等价组共享一份答题状态：组内任一题作答后，其他题的已答、对错、掌握度、错题、收藏与连击状态自动同步；进度与统计按等价组去重。解析、笔记、评论与纠错仍按各自题号独立保存。
- 选项顺序或文字存在差异的等价组应按选项语义映射结果，不得直接复用选项下标。
- 确需下架或迁移题目时先与维护者确认兼容方案，并保留旧题号映射、兼容历史记录与云同步数据。

内置题库的答案、解析、答案及解析、题干及选项勘误均可直接在网站答题结果中提交，自动生成待人工审核的 PR，可选公开昵称署名。详见 [题库勘误流程](docs/question-corrections.md)。涉及增删或重新排列选项、修改题型或图片的复杂勘误仍建议通过 Issue 提交，包含课程、题目 ID（如能获取）、完整题干、当前答案、建议答案、教材/课件页码或可核查的依据。修正解析时应解释正确答案和易混点，区分教材观点与个人推断。AI 生成内容须人工核查，不把生成结果视为可靠来源。

## 4. 开发者：接入新的内置科目

此节面向愿意修改项目代码的贡献者。普通投稿者只需完成第 2 节。当前内置科目并非将 JSON 放到目录就能自动注册，需要同时接入前端与后端。

| 文件 | 需要检查的内容 |
| --- | --- |
| [hfut-quiz_cf/public/](hfut-quiz_cf/public/) | 新题库文件、来源及许可声明 |
| [quizConfig.js](hfut-quiz_cf/src/config/quizConfig.js) | 科目唯一 ID、全称、简称、类别、章节 ID、题量、数据文件 |
| [App.jsx](hfut-quiz_cf/src/App.jsx) | 加载、强制刷新、缓存与首页题量；新增通用加载分支或复用适合的现有分支 |
| [customParser.js](hfut-quiz_cf/src/utils/customParser.js) / [maogaiParser.js](hfut-quiz_cf/src/maogaiParser.js) | 依据原始数据选用或编写适配器；自定义导入的临时 ID 不能直接用作内置题目 ID |
| [culturalRelics.js](hfut-quiz_cf/src/utils/culturalRelics.js) / [smartAcademyBanks.js](hfut-quiz_cf/src/utils/smartAcademyBanks.js) | 可参考现有题库适配、稳定 ID 与关键词生成 |
| [questionId.js](hfut-quiz_cf/src/utils/questionId.js) | 题目 ID 到科目 ID 的映射，用于进度统计和恢复 |
| [learning-sync.js](hfut-backend/src/learning-sync.js) | 科目白名单和题目 ID 前缀校验 |
| [index.js](hfut-backend/src/index.js) | 全站易错榜按科目过滤，并检查新增科目不会混入其他课程 |
| [docs/question-banks.md](docs/question-banks.md) / [README.md](README.md) | 更新题量、章节、数据文件、来源和课程总数 |

智慧马院来源适配器只适用于其原始格式（`id`、`chapter`、`question`、`type` 等），与自定义导入 Schema 不完全相同；不要为无关课程沿用智慧马院的前缀或来源标注。

### 数据契约与兼容性

- 科目 ID 应全局唯一，建议使用稳定的小写英文 slug；每题具有全站唯一且稳定的 ID，例如 `NET-Q1`。提前检查已有前缀，后端和前端保持一致。
- 内部题库为按章节 ID 分组的对象，每题包含 `id`、`type`、`question`、`options`、`rawAnswer`、`explanation`、`category`、`lectureId`。选择题正确答案为零起始索引数组；判断题固定选项「正确」「错误」，对应 [0]、[1]；填空及简答的完整答案保存在 `options[0]`，对应 `rawAnswer: [0]`。
- 复用 [withMemoryKeywords](hfut-quiz_cf/src/utils/deriveMemoryKeywords.js) 生成或校验记忆关键词；答案揭晓之前不得显示可能泄露答案的高亮。
- 不得改变已经发布的题目 ID 与章节 ID 所指向的内容。对按数组位置生成 ID 的旧题库，只在末尾追加，避免重排或中间删除；需要下架或迁移题目时先与维护者确认兼容方案。
- 修改已发布题库时，需要同时检查题库 URL revision、本地缓存版本和旧缓存迁移策略，避免用户一直看到旧题库或丢失历史记录。新增科目需保证其普通进度、智能学习、收藏、错题和排行榜独立。
- 题量以实际可练习题数为准，未提供解析可保留「暂无解析」。不要虚构章节、题源或内容许可。

## 5. 本地开发与测试

推荐 Node.js 22，与现有 CI 一致。Fork 本仓库，从最新 main 创建功能分支。

```bash
git clone https://github.com/<你的 GitHub 用户名>/HFUT-QuestionBank.git
cd HFUT-QuestionBank
git switch -c feat/add-question-bank
cd hfut-quiz_cf
npm ci
npm run dev
```

本地调试、构建及数据库迁移详见[开发与部署](docs/development.md)。不要对生产 D1 或线上 Worker 执行贡献者测试操作。

题库或前端改动至少运行：

```bash
# 在 hfut-quiz_cf/ 下执行
node --test src/utils/culturalRelics.test.js src/utils/deriveMemoryKeywords.test.js src/utils/questionSearch.test.js
node --test src/learning/scheduler.test.js src/learning/backup.test.js src/learning/sync.test.js src/learning/attempt.test.js
npm run build
```

涉及内置科目云同步或后端时，从仓库根目录执行：

```bash
node --test hfut-backend/src/learning-sync.test.mjs hfut-backend/src/progress-merge.test.mjs hfut-backend/src/attempt-stats.test.mjs hfut-backend/src/site-metrics.test.mjs
node --check hfut-backend/src/index.js
node --check hfut-backend/src/learning-sync.js
```

完整检查与 Playwright 浏览器测试见 [Smart learning checks](.github/workflows/smart-learning.yml)。新增题库应补充解析器测试，校验实际题量、ID 唯一性、答案下标、类型、章节、来源及科目隔离；必要时添加浏览器回归测试。

## 6. 提交 Pull Request

使用简明的提交标题，例如：

- `feat(banks): 新增计算机网络题库`
- `fix(banks): 修正传输层题目答案`
- `docs: 完善题库导入示例`

维护者和 Agent 同样从最新 main 创建分支，不直接推送 main；CI 通过后默认采用 Squash merge。一次 PR 聚焦一个主题，不夹带无关重构、构建产物、依赖或版本号改动。PR 描述写明科目、改动题数、数据来源及授权情况、已知问题、测试结果；UI 改动附截图。由维护者审查、合并并决定版本发布。

### 提交前检查

- [ ] 题库可解析，题量、章节、题型与答案经抽查。
- [ ] 无重复 ID、越界选项或无依据答案；存疑题已标明。
- [ ] 保留历史题目 ID，更新科目映射、缓存及统计（如涉及）。
- [ ] 来源、许可、必要的署名和隐私处理完整。
- [ ] README / docs 中的题库信息同步更新。
- [ ] 相关测试与构建通过，未执行的检查在 PR 中说明。
- [ ] 无真实账号密码、API Key、Token、私人资料或未经授权材料。

## 7. 贡献与使用边界

项目面向非商业学习交流。提交资料前确认拥有必要的公开分享及授权权利，遵守来源许可；不同来源的许可分别保留，不以项目声明替代第三方授权。仓库目前未统一声明适用于全部代码的开源许可，涉及新增许可或重新授权的贡献请先与维护者沟通。

欢迎每一份经过认真核对的题库、解析与勘误。
