# 刷题小站题库迁移来源

上游题库仓库均声明 CC0-1.0；许可仅覆盖上游有权授权的内容。原始数据来自学习通自测或 Excel 导入，非学校官方认可题库。2026-11-30 走进汉字文化新增的 4 题来自用户提供的超星学习通练习页，未声明开放许可，不继承上游 CC0-1.0。原始题目答案未经逐题核验，保留源答案，勘误可按现有流程提交。

| Qbank 科目 | 上游仓库 | 文件 | 原始 blob SHA | 整理者/题源 |
| --- | --- | --- | --- | --- |
| cql-xingce-2026-spring | banks-hfut | src/hgdmyxs/xsyzc2026.json | d6bf72140df37d6ea901e0154605406307dbf181 | 学习通 |
| cql-hanzi | banks-hfut | src/走进汉字文化.json | 6f7ce3815a7dc014b082cf077e4159f62c85acd2 | [gforoosge](https://github.com/gforoosge) / 学习通自测 |
| cql-career | banks-universe | src/就业指导题库.json | 270575c951a969c5d2ab9f5100c45c2559673c23 | Excel 导入 / 就业指导题库.xls |
| cql-sociology | banks-universe | src/社会学与中国社会.json | fa6a29dac5556786dd0ae76e951b7b8fd36a01db | [gforoosge](https://github.com/gforoosge) / 学习通自测 |

上游仓库：[banks-hfut](https://github.com/course-quiz-lab/banks-hfut)、[banks-universe](https://github.com/course-quiz-lab/banks-universe)。迁移保留原始顺序和题目编号，判断题布尔答案转换为正确/错误下标；未提供章节的题库统一为全部题目。保留 42 条上游解析，不用答案复述冒充解析。社会学与中国社会 223 题、走进汉字文化 250 题已补充 AI 解析；其中 34 题标记待复核，保留源答案。就业指导全部 824 题已补充 AI 解析，其中 44 题标记待复核。形势与政策（2026春）因源答案及题型质量问题下架，原始迁移数据与补充解析保留于 [归档文件](../archive/question-banks/cql-xingce-2026-spring.json)，停止补充及自动勘误。


## 增量补充来源

| Qbank 科目 | 来源 | 文件 | 处理说明 |
| --- | --- | --- | --- |
| cql-hanzi | 用户提供的超星学习通课程自测页 | `reVersionPaperMarkContentNew.html`（2026-11-30） | 原页 403 条记录；按题干去重并与现有 250 题比对后新增 4 题（1 道普通单选、3 道图片题）。3 道图片题保留原图链接并标记待复核；第 113 题答案由同卷重复记录交叉核对。该来源未声明开放许可。 |


### 2026-12-02 超星自测交叉核对

用户提供两份超星学习通自测结果页，共 835 条记录（单选 403、多选 156、判断 276），仅用于核对现有《走进汉字文化》题库，不作为新增题目来源，也不据此声明开放转载许可。原有 250 道上游题目与原始数据保持一致；发现 28 组同题答案冲突，均保留当前题库答案并在解析中标注；修复 CQL-HANZI-99 的无效选项。完整记录见[《走进汉字文化》题库核对记录](cql-hanzi-audit-2026-12-02.md)。


### 2026-12-02 答案争议题处理补充

依据用户提供的学习通原始页面导出（835 条记录），识别 28 组同题答案分歧，涉及 29 条《走进汉字文化》题库记录。每道争议题的解析均列出重复题号及页面标注答案；题目设置 `masteryEligible: false`，不参与掌握度统计。智能学习对这类题采用自评。完整清单见[审计记录](cql-hanzi-audit-2026-12-02.md)。
