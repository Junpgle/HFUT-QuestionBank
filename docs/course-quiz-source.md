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
