# 内置题库与来源

[返回项目首页](../README.md) · [文档目录](README.md) · [贡献新题库](../CONTRIBUTING.md)

## 我的题库与题库广场

首页仅显示有学习记录或主动添加的内置题库，以及原有自定义题库。移出内置题库只隐藏卡片，不删除答题、收藏或掌握记录；再次添加恢复展示。显式添加与移除按账号保存在当前浏览器，已有云同步学习记录仍可用于自动展示。广场支持名称、分类、来源及 AI 解析标签搜索；来源标签在 `quizConfig.js` 的 `tags` 中维护，AI 解析标签由 Vite 构建根据原题库的 AI 标记自动生成；早期已补充但未使用统一标记的创新创业、英语国家社会与文化、文物精品与中华文明由 `quizConfig.js` 显式声明。该标签表示题库包含 AI 辅助解析，不单独保证全量覆盖或逐题审核。新增内置题库默认进入广场。

## 内置题库

当前主前端题库文件位于 [`hfut-quiz_cf/public/`](../hfut-quiz_cf/public/)，新增科目按源题库现有章节整理，不补造缺失章节。

| 科目 | 题量 / 章节 | 数据文件 |
| --- | --- | --- |
| 创新创业 | 1568 题 · 第一讲至第七讲 + 经典旧题库 | [innovation.json](../hfut-quiz_cf/public/innovation.json) |
| 毛泽东思想和中国特色社会主义理论体系概论 | 1084 题 · 导论及第一至八章 | [maogai_full.json](../hfut-quiz_cf/public/maogai_full.json) |
| 合工大智慧马院-毛概 | 619 题 · 综合题库 | [hgdmy-maogai.json](../hfut-quiz_cf/public/hgdmy-maogai.json) |
| 合工大智慧马院-思想道德与法治 | 630 题 · 按章节 | [hgdmy-sizheng.json](../hfut-quiz_cf/public/hgdmy-sizheng.json) |
| 合工大智慧马院-马克思主义基本原理 | 621 题 · 按章节 | [hgdmy-mayuan.json](../hfut-quiz_cf/public/hgdmy-mayuan.json) |
| 合工大智慧马院-中国近现代史纲要 | 540 题 · 按章节（去除37道重复题） | [hgdmy-jingang.json](../hfut-quiz_cf/public/hgdmy-jingang.json) |
| 合工大智慧马院-习近平新时代中国特色社会主义思想概论 | 577 题 · 按章节（含127道新增题） | [hgdmy-xigai.json](../hfut-quiz_cf/public/hgdmy-xigai.json) |
| 合工大智慧马院-形势与政策 | 450 题 · 2026 秋季专题 | [hgdmy-xingce.json](../hfut-quiz_cf/public/hgdmy-xingce.json) |
| 合工大智慧马院-中华民族共同体概论 | 279 题 · 按现有讲次 | [hgdmy-gongtongti.json](../hfut-quiz_cf/public/hgdmy-gongtongti.json) |
| 英语国家社会与文化 | 169 题 · 作业一至三 | [english-culture.json](../hfut-quiz_cf/public/english-culture.json) |
| 文物精品与中华文明 | 255 条记录（含1组重复题）· 全部附解析 | [cultural-relics.json](../hfut-quiz_cf/public/cultural-relics.json) |

| 走进汉字文化 | 228 题 · 教师 12/4 16:36 修正版 | [cql-hanzi.json](../hfut-quiz_cf/public/cql-hanzi.json) |
| 就业指导 | 824 题 · 综合题库 | [cql-career.json](../hfut-quiz_cf/public/cql-career.json) |
| 社会学与中国社会（清华大学） | 223 题 · 综合题库 | [cql-sociology.json](../hfut-quiz_cf/public/cql-sociology.json) |

| 宋崇导演教你拍摄微电影 | 364 题 · 综合题库 | [microfilm.json](../hfut-quiz_cf/public/microfilm.json) |

### 社区投稿题库

以下列表由 `hfut-quiz_cf/src/config/community-banks.json` 自动生成。题库 PR 合并到 `main` 后，GitHub Actions 会同步更新本表及项目首页。

<!-- QBANK_COMMUNITY_BANKS:START -->
**共 20 套已审核收录的社区题库。**

| 题库 | 分类 | 题量 | 来源 | 贡献者 |
| --- | --- | ---: | --- | --- |
| [思想道德与法治](../hfut-quiz_cf/public/community-255440ba8b6249f6b30c9bd1c885b5bc.json) | 思想政治 | 988 题 | 学习通题库 · 思想道德与法治 2024自测 | Junpgle |
| [形势与政策 5](../hfut-quiz_cf/public/community-e4bcc98ec80a40379c52b4620faa08df.json) | 公共课程 | 798 题 | 学习通自测 · 形势与政策 · 2026秋 | Junpgle |
| [抽象艺术学](../hfut-quiz_cf/public/community-77c180942b2e45c29e217715a133685e.json) | 公共课程 | 447 题 | 学习通自测 · 抽象艺术学 | newma |
| [数字影视编导与制作](../hfut-quiz_cf/public/community-155b151edb752fe7c9824a8ee154d89b.json) | 公共课程 | 495 题 | 学习通 | suiwint |
| [漫画艺术欣赏与创作](../hfut-quiz_cf/public/community-7b3b964324dc482994d854e41bba094d.json) | 公共课程 | 344 题 | 学习通慕课 | 轻羽 |
| [地学景观探秘·审美·文化](../hfut-quiz_cf/public/community-987df2f3acbf3f0aa306c396847533ec.json) | 公共课程 | 338 题 | 学习通自测 | 皖岁爷 |
| [汉语综合能力实训](../hfut-quiz_cf/public/community-b34ff4c767024c56841825ef53046ac6.json) | 公共课程 | 219 题 | 自测 | 六十元 |
| [大学美育（同济大学版）](../hfut-quiz_cf/public/community-98bb8896f4f400b0f2858590e97f6140.json) | 公共课程 | 172 题 | 自测 | leisure |
| [宋崇导演教你拍摄微电影](../hfut-quiz_cf/public/community-4e8b6d2c1f7a49b3a5d0e6c8f2a1b7d9.json) | 公共课程 | 364 题 | 学习通·学生自测 | 条小条 |
| [中华传统文化之戏曲瑰宝](../hfut-quiz_cf/public/community-8b26474390b446aaeaa89abade301fd5.json) | 公共课程 | 249 题 | 自测 | Chordilyyy |
| [中国名画与中华文化](../hfut-quiz_cf/public/community-22a7eb221e8f0efa341a26f7b996065e.json) | 公共课程 | 161 题 | 自测 | Chordilyyy |
| [绘画里的中国：走进大师与经典](../hfut-quiz_cf/public/community-fe2099edcb0e7fe97b9b60070e4c5c9a.json) | 公共课程 | 206 题 | 自测 | 来财 |
| [大国兵器](../hfut-quiz_cf/public/community-8b2e132409d98872a5680b9104e7d99d.json) | 公共课程 | 200 题 | 自测 | 起立 |
| [书法鉴赏](../hfut-quiz_cf/public/community-907b817b0d9e9aa903ed79d8006624b0.json) | 公共课程 | 305 题 | 自测 | 加勒比水稻 |
| [舌尖上的植物学](../hfut-quiz_cf/public/community-538f00090bbd1b1402e034d8f5ed0121.json) | 公共课程 | 429 题 | 学习通自测 · 舌尖上的植物学 | SaltGardenia |
| [新中国史](../hfut-quiz_cf/public/community-716b885920a24ff7bbb9957255ab83fb.json) | 专业课程 | 689 题 | 学习通自测 | 明知 |
| [红色旅游与文化传承](../hfut-quiz_cf/public/community-b4277e8542be5cef850cc9cf939a28d5.json) | 公共课程 | 327 题 | 自测 | W |
| [名侦探柯南与科学探秘](../hfut-quiz_cf/public/community-18ce976f4ac4c74170852a4dacab6550.json) | 公共课程 | 247 题 | 自测 | 早点睡觉 |
| [中国道路的经济解释](../hfut-quiz_cf/public/community-561b4326195c4886864216cb2961efb9.json) | 公共课程 | 337 题 | 学习通 2026秋 | kreouu |
| [新青年·习党史](../hfut-quiz_cf/public/community-1ea90bc7b399b8f3c2a348a680e6feba.json) | 专业课程 | 332 题 | 自测 | 桃 |
<!-- QBANK_COMMUNITY_BANKS:END -->
### 宋崇导演教你拍摄微电影：来源与整理说明

来源：学习通·学生自测；贡献者：条小条。题库由 Junpgle 整理、维护并于 2026-11-30 收录，采用当日导出的 JSON。原卷 365 题，其中第 17 与第 84 题题干、选项、答案相同，导出时去重为 364 题（单选 167、多选 52、判断 129、填空 10、简答 6）。保留导出顺序及标准答案，未逐题对照课程课件核验；原导出未提供解析，现已补充全部 364 道题的 AI 解析，并统一标注「【解析由AI生成】」；存疑答案保留并注明。不虚构章节，统一归为「全部题目」。ID 使用 `MICROFILM-` 加导出序号，不代表原始试卷题号，后续新增应使用未占用 ID。来源内容的公开转载许可未独立核实，不声明第三方授权或学校官方认证。

### 刷题小站题库来源

2026-12-02 使用用户提供的两份超星自测结果页（835 条记录）对《走进汉字文化》进行交叉核对：未新增题目；发现 28 组同题答案冲突并在对应解析中保留原答案及来源提示，另修复 1 道选项污染。详见[核对记录](cql-hanzi-audit-2026-12-02.md)。


2026-12-02，[lurunfan](https://github.com/lurunfan) 提供章节整理题库（277 题）与去年自测（435 条记录），经 PR #90 合并去重后，《走进汉字文化》共 262 题、34 道争议题。详见[核对记录](cql-hanzi-audit-2026-12-02.md)。

当前三份在架题库共 1275 题。基础题目来自 [course-quiz-lab/banks-hfut](https://github.com/course-quiz-lab/banks-hfut) 和 [course-quiz-lab/banks-universe](https://github.com/course-quiz-lab/banks-universe)，其中《走进汉字文化》《社会学与中国社会》的上游作者署名为 [gforoosge](https://github.com/gforoosge)；《就业指导》为 Excel 导入资料，不归属该账号。上游声明采用 CC0-1.0（[许可文本](../hfut-quiz_cf/public/cql-source-LICENSE.md)），仅适用于上游有权授权的内容；走进汉字文化现已改用老师最终修正版（未声明开放许可，不继承上游 CC0-1.0）。保留来源、作者、题干、选项及原答案，未划分章节的题库归为全部题目。已为社会学与中国社会 223 题、走进汉字文化现有 228 题均附解析或教师答案说明，另为就业指导全部 824 题补充 AI 解析（其中 44 题明确标记待复核）。答案尚未逐题对照课件复核。题目 ID 采用 `CQL-科目-序号`，新增题目追加编号，不重排已有题目。原始文件及 blob SHA 见[来源记录](course-quiz-source.md)。

### 已下架题库

形势与政策（2026春，1651题）因大量原答案存疑及部分填空题误转判断题，于2026-11-30下架，停止官方练习、解析补充与自动勘误。源数据完整归档至 [`archive/question-banks/`](../archive/question-banks/)，不再随前端发布；历史学习记录及题目 ID 保留。复核原始课件、修正题型和答案后方可重新上架。2026秋季形势与政策题库不受影响。

### 智慧马院题库来源与内容许可

新增六门智慧马院课程来自 [SaltGardenia/HFUT-CS-Online 的学习通学生自测题库](https://github.com/SaltGardenia/HFUT-CS-Online/tree/4928fa6a0c2eb95a40123cb068c05fdc897bb33f/src/content/quizbank/banks)，来源作者与项目维护者署名为 [SaltGardenia](https://github.com/SaltGardenia)，题源标注为「学习通·学生自测」。该部分内容遵循 [CC BY-NC-SA 4.0](../hfut-quiz_cf/public/hgdmy-source-LICENSE.md)，仅供非商业学习交流；转换为 Qbank 题型、章节、ID 格式并在本地生成关键词。原始 2932 题中，近代史纲要 Q428 曾因选项缺失暂不进入练习；本次最新学习通导出补齐选项并核对答案后恢复练习。原始解析为空的题目分批补充 AI 辅助解析，统一标注「【解析由AI生成】」；未补全的仍显示「暂无解析」。保留题源及标准答案，补充解析未逐题核对课程原文。详见 [AI 解析补全进度](ai-explanation-progress.md)。形势与政策题库为来源项目所整理的 2026 秋季内容。

文物精品与中华文明为内置题库，题目 ID 使用 `RELICS-` 前缀，参与常规云同步和学习报告。当前共 255 条记录，其中有 1 组仅括号样式不同的重复题；题干、选项、课程标准答案与原始导出一致，补充解析中的课程口径和争议说明保留。2026-12-05 对照新导出后追加多选题「古琴还有哪些别称」，未覆盖已有答案或重排旧题。题库统一归为「全部题目」，不虚构章节。为保持历史学习记录，未来新增题目请追加，不要重排现有题目。

## 开发者与声明

- 主要开发者：[Junpgle](https://github.com/Junpgle)
- 上游题库来源贡献者及署名范围：[CONTRIBUTORS.md](../CONTRIBUTORS.md)
- 本项目仅供学习交流使用，请勿用于商业用途。
- 六门新增智慧马院题库整理来源：[SaltGardenia/HFUT-CS-Online](https://github.com/SaltGardenia/HFUT-CS-Online) 及其贡献者，题源为学习通·学生自测；相关内容按 [CC BY-NC-SA 4.0](../hfut-quiz_cf/public/hgdmy-source-LICENSE.md) 使用，详见[来源声明](../hfut-quiz_cf/public/hgdmy-source-NOTICE.md)。该许可仅覆盖上游有权授权的内容。

创新创业题库已迁移至 JSON：保留原始 ID、题型、题干、选项及答案，补充原空白解析，并保留原始工作簿作为校验依据。新增解析依据原题与标准答案编写，未逐题对照课件；存在疑问的答案标为待复核，不擅自变更。


2026-12-04：加勒比水稻与 [gforoosge](https://github.com/gforoosge) 共同提供教师最终修正版，234 条记录归并为 228 题；旧版核对记录仅供历史参考。归并 6 个旧题号，28 道不再收录的旧题不进入当前题库。具体变更见 [修订映射](../hfut-quiz_cf/src/utils/hanziRevision.js)。
