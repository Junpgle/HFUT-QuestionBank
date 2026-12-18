# Qbank · 合工大综合刷题系统

面向合肥工业大学课程的在线刷题与智能记忆学习工具，也支持自行导入题库。电脑和手机浏览器均可使用，无需安装客户端。

**[在线使用](https://qbank.junpgle.me/) · [题库导入教程](https://docs.qq.com/aio/DRkJyT2V2aWZFbWpX) · [完整使用指南](docs/usage.md) · [自动更新日志](hfut-quiz_cf/CHANGELOG.md) · [历史更新日志](docs/changelog.md)**

> [!WARNING]
> **旧版前端 `hfut-quiz/` 已废弃**，仅保留供历史查阅。开发新功能、调整界面或修复前端问题时，请修改 [`hfut-quiz_cf/`](hfut-quiz_cf/)。

## 核心功能

- **智能学习**：设置考试日期，自动规划每日学习量，穿插回忆检测、重新巩固与跨天间隔复习；支持记忆热力图和考前保持率预测。
- **刷题与背题**：支持单选、多选、判断、填空、简答，按章节、错题、收藏和掌握状态筛选；可跳过不考的题型或单题。
- **易混题与关键词**：答后高亮记忆关键词，智能推荐并对比同科目易混题，无需 AI 接口。
- **自定义题库**：离线导入 Excel、Word、JSON，也可配置 AI 接口生成题目；支持智能学习、关键词高亮和易混题推荐。
- **学习统计与同步**：内置题库支持全站易错榜及登录后跨设备进度同步；个人备注仅本地保存，公开评论与贡献解析已停止。
- **学习体验**：移动端适配、深色模式、全屏、PWA 离线缓存、键盘快捷键；英语国家社会与文化支持离线划词翻译。

游客可使用本地学习功能。自定义题库与跳过设置目前仅保存在本机，不参与云同步。

## 自定义题库导入

第一次导入题库，建议先阅读[《Qbank 题库导入指南》](https://docs.qq.com/aio/DRkJyT2V2aWZFbWpX)，按照图文步骤准备文件并完成导入。Qbank 支持 JSON、Excel（`.xlsx` / `.xls`）和 Word（`.docx` / `.doc`），文件在浏览器本地解析，自定义题库保存在当前设备。

- **操作流程：** [腾讯文档图文教程](https://docs.qq.com/aio/DRkJyT2V2aWZFbWpX)，适合第一次导入时跟着步骤操作。
- **格式规范：** [题库导入格式与 JSON Schema](docs/import-schema.md)，说明字段、答案编码、题型及 Excel / Word 的兼容规则。
- **示例文件：** [五种题型 JSON 示例](docs/examples/question-bank.json)，可下载后按需修改。

导入时先点击「预览解析」，重点核对题量、章节、题干、选项和答案。文件成功解析不代表题目内容一定正确，确认无误后再正式导入。

**学习平台题库导入：** 配套浏览器扩展 [Qbank Collector 题库采集助手](https://github.com/Junpgle/Qbank-Collector) 支持学习通和雨课堂已完成的个人自测结果回顾页。检查题量、题目与答案后，可直接导入个人自定义题库，无需下载 JSON；也可生成公开投稿草稿，仍需登录、确认分享授权、核对并主动提交审核。

## 题库答案与解析原则

**以原题库答案为准，服务于实际考试复习。** 题库的首要用途是帮助用户准备对应课程和试卷的考试，不是由系统或 AI 擅自重判试卷。

- **原始答案优先：** 录入、导入、整理题库或补充解析时，必须保留题目来源给出的原始答案（包括选项、多选组合和判断结果）。
- **禁止擅自改答案：** 即使原答案与常识、教材、权威资料或现行规范不一致，也不得自行修改。发现疑似错误时，仍保留原答案；常规 AI 解析不承担纠错任务。
- **解析围绕原答案：** AI 解析只解释题库原答案及其对应的考试记忆要点，不得为了让解析符合外部资料而偷偷替换答案。AI 生成的解析须明确标注。
- **默认不添加额外辨析：** 常规解析只围绕原题和原答案，不主动加入现行规范、知识争议、错别字提示、题面勘误或“建议核对原卷”等额外内容。只有用户明确要求核查、纠错或知识辨析时，才另行分开展示，并明确原答案仍是考试记忆依据。
- **不确定时不猜改：** 如果题干、选项或来源信息不足以解释原答案，应标注待核对并保留原答案，不得凭 AI 推测更改。
- **修改必须有明确授权：** 只有在用户或题库管理员明确要求核对、修正答案时，才允许修改；修改时应记录原答案、修改后答案和依据，不能静默覆盖。

**记忆原则：考试考什么，就按原题库答案记什么；知识辨析仅在用户明确要求时另行提供，原始考试答案不能被 AI 擅自改写。**

## 内置课程

<!-- QBANK_BUILTIN_BANKS:START -->
**14 套内置课程题库，其中智慧马院题库 7 套。**

| 普通课程 | 智慧马院 |
| --- | --- |
| [走进汉字文化（228 题）](hfut-quiz_cf/public/cql-hanzi.json) | [马院毛概（1059 题）](hfut-quiz_cf/public/hgdmy-maogai.json) |
| [就业指导（824 题）](hfut-quiz_cf/public/cql-career.json) | [马院思修（630 题）](hfut-quiz_cf/public/hgdmy-sizheng.json) |
| [社会学与中国社会（223 题）](hfut-quiz_cf/public/cql-sociology.json) | [马院马原（621 题）](hfut-quiz_cf/public/hgdmy-mayuan.json) |
| [创新创业（1568 题）](hfut-quiz_cf/public/innovation.json) | [马院近代史纲要（577 题）](hfut-quiz_cf/public/hgdmy-jingang.json) |
| [毛概（1084 题）](hfut-quiz_cf/public/maogai_full.json) | [马院习概（577 题）](hfut-quiz_cf/public/hgdmy-xigai.json) |
| [文物精品（255 题）](hfut-quiz_cf/public/cultural-relics.json) | [马院形势与政策（450 题）](hfut-quiz_cf/public/hgdmy-xingce.json) |
| [英美文化（169 题）](hfut-quiz_cf/public/english-culture.json) | [马院共同体概论（253 题）](hfut-quiz_cf/public/hgdmy-gongtongti.json) |
<!-- QBANK_BUILTIN_BANKS:END -->
### 社区投稿题库

以下列表由社区题库注册表自动生成。新题库经审核合并到 `main` 后，会自动同步到此处。

<!-- QBANK_COMMUNITY_BANKS:START -->
**共 20 套已审核收录的社区题库。**

| 题库 | 分类 | 题量 | 来源 | 贡献者 |
| --- | --- | ---: | --- | --- |
| [思想道德与法治](hfut-quiz_cf/public/community-255440ba8b6249f6b30c9bd1c885b5bc.json) | 思想政治 | 988 题 | 学习通题库 · 思想道德与法治 2024自测 | Junpgle |
| [形势与政策 5](hfut-quiz_cf/public/community-e4bcc98ec80a40379c52b4620faa08df.json) | 公共课程 | 798 题 | 学习通自测 · 形势与政策 · 2026秋 | Junpgle |
| [抽象艺术学](hfut-quiz_cf/public/community-77c180942b2e45c29e217715a133685e.json) | 公共课程 | 447 题 | 学习通自测 · 抽象艺术学 | newma |
| [数字影视编导与制作](hfut-quiz_cf/public/community-155b151edb752fe7c9824a8ee154d89b.json) | 公共课程 | 495 题 | 学习通 | suiwint |
| [漫画艺术欣赏与创作](hfut-quiz_cf/public/community-7b3b964324dc482994d854e41bba094d.json) | 公共课程 | 344 题 | 学习通慕课 | 轻羽 |
| [地学景观探秘·审美·文化](hfut-quiz_cf/public/community-987df2f3acbf3f0aa306c396847533ec.json) | 公共课程 | 338 题 | 学习通自测 | 皖岁爷 |
| [汉语综合能力实训](hfut-quiz_cf/public/community-b34ff4c767024c56841825ef53046ac6.json) | 公共课程 | 219 题 | 自测 | 六十元 |
| [大学美育（同济大学版）](hfut-quiz_cf/public/community-98bb8896f4f400b0f2858590e97f6140.json) | 公共课程 | 172 题 | 自测 | leisure |
| [宋崇导演教你拍摄微电影](hfut-quiz_cf/public/community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9.json) | 公共课程 | 364 题 | 学习通·学生自测 | 条小条 |
| [中华传统文化之戏曲瑰宝](hfut-quiz_cf/public/community-8b26474390b446aaeaa89abade301fd5.json) | 公共课程 | 249 题 | 自测 | Chordilyyy |
| [中国名画与中华文化](hfut-quiz_cf/public/community-22a7eb221e8f0efa341a26f7b996065e.json) | 公共课程 | 161 题 | 自测 | Chordilyyy |
| [绘画里的中国：走进大师与经典](hfut-quiz_cf/public/community-fe2099edcb0e7fe97b9b60070e4c5c9a.json) | 公共课程 | 206 题 | 自测 | 来财 |
| [大国兵器](hfut-quiz_cf/public/community-8b2e132409d98872a5680b9104e7d99d.json) | 公共课程 | 200 题 | 自测 | 起立 |
| [书法鉴赏](hfut-quiz_cf/public/community-907b817b0d9e9aa903ed79d8006624b0.json) | 公共课程 | 305 题 | 自测 | 加勒比水稻 |
| [舌尖上的植物学](hfut-quiz_cf/public/community-538f00090bbd1b1402e034d8f5ed0121.json) | 公共课程 | 429 题 | 学习通自测 · 舌尖上的植物学 | SaltGardenia |
| [新中国史](hfut-quiz_cf/public/community-716b885920a24ff7bbb9957255ab83fb.json) | 专业课程 | 689 题 | 学习通自测 | 明知 |
| [红色旅游与文化传承](hfut-quiz_cf/public/community-b4277e8542be5cef850cc9cf939a28d5.json) | 公共课程 | 327 题 | 自测 | W |
| [名侦探柯南与科学探秘](hfut-quiz_cf/public/community-18ce976f4ac4c74170852a4dacab6550.json) | 公共课程 | 247 题 | 自测 | 早点睡觉 |
| [中国道路的经济解释](hfut-quiz_cf/public/community-561b4326195c4886864216cb2961efb9.json) | 公共课程 | 337 题 | 学习通 2026秋 | kreouu |
| [新青年·习党史](hfut-quiz_cf/public/community-1ea90bc7b399b8f3c2a348a680e6feba.json) | 专业课程 | 332 题 | 自测 | 桃 |
<!-- QBANK_COMMUNITY_BANKS:END -->

[完整题库清单、数据文件及来源说明](docs/question-banks.md)

## 界面预览

![科目选择首页](docs/images/home-subjects.png)

| 智能学习 | 易混题对比 |
| --- | --- |
| ![智能学习答题](docs/images/smart-learning-quiz.png) | ![题目对比](docs/images/question-compare.png) |
| **记忆分析** | **刷题答题** |
| ![记忆热力图](docs/images/memory-heatmap.png) | ![刷题答题](docs/images/quiz-practice.png) |

[查看全部界面截图](docs/screenshots.md)

## 本地开发

前端：React 19 + Vite 7 + Tailwind CSS；后端：Cloudflare Workers + Hono + D1。

```bash
git clone https://github.com/Junpgle/HFUT-QuestionBank.git
cd HFUT-QuestionBank/hfut-quiz_cf
npm install
npm run dev
```

## 项目文档

| 文档 | 内容 |
| --- | --- |
| [使用指南](docs/usage.md) | 学习模式、导入题库、快捷键及账号操作 |
| [题库导入格式与 Schema](docs/import-schema.md) | JSON Schema、五种题型示例、Excel / Word 格式 |
| [题库与来源](docs/question-banks.md) | 课程、题量、数据与许可 |
| [开发与部署](docs/development.md) | 项目结构、构建、数据库迁移 |
| [同步与后端机制](docs/architecture.md) | 智能学习调度、云同步、统计及扩展 API |
| [更新日志](docs/changelog.md) | 版本历史 |
| [贡献指南](CONTRIBUTING.md) | 投稿题库、题目勘误、功能开发 |

## 题库来源贡献者

Qbank 保留第三方题库的原始来源与作者署名。以下为上游题库内容贡献者，不代表其参与 Qbank 应用代码、后续 AI 解析或维护工作：

- [newma-wcis](https://github.com/newma-wcis)：《抽象艺术学》（题库公开署名为 `newma`）。
- [gforoosge](https://github.com/gforoosge)：刷题小站来源的《走进汉字文化》《社会学与中国社会》。
- [lurunfan](https://github.com/lurunfan)：《走进汉字文化》章节整理题库及去年自测资料提供者（PR #90 增量合并与争议答案核对）。
- [SaltGardenia](https://github.com/SaltGardenia)：HFUT-CS-Online 来源的六门智慧马院题库。

完整贡献范围、上游链接及署名边界见 [CONTRIBUTORS.md](CONTRIBUTORS.md)。

## 致谢与声明

主要开发者：[Junpgle](https://github.com/Junpgle)。项目仅供非商业学习交流。

新增六门智慧马院题库整理自 [SaltGardenia/HFUT-CS-Online](https://github.com/SaltGardenia/HFUT-CS-Online) 及其贡献者，题源为学习通·学生自测，相关内容遵循 [CC BY-NC-SA 4.0](hfut-quiz_cf/public/hgdmy-source-LICENSE.md)，详见[来源声明](hfut-quiz_cf/public/hgdmy-source-NOTICE.md)。

如果 Qbank 对你的复习有帮助，欢迎 Star！也欢迎在[题库广场](https://qbank.junpgle.me/)直接投稿题库，也可通过 [GitHub Issue 快速投稿](https://github.com/Junpgle/HFUT-QuestionBank/issues/new/choose)，或参考[贡献指南](CONTRIBUTING.md)纠正题目，让更多同学受益。

隐私与账号：[隐私政策](https://qbank.junpgle.me/#/privacy) · [服务条款](https://qbank.junpgle.me/#/terms) · [账号与数据](https://qbank.junpgle.me/#/account)。
