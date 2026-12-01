# AI 解析补全进度

新增解析统一以 `【解析由AI生成】` 开头。依据题干、选项和课程答案撰写；未逐条核验教材、课件及实时政策原文。保留原解析、题目顺序、答案和其他字段。毛概判断题按实际解析器 A=错误、B=正确处理；仅在题型、题干、标准答案及选择题选项集合相同且已有解析无冲突时复用。全部补齐、校验后才更新缓存版本。

| 题库 | 总题数 | 累计 AI 解析 | 待补全 |
|---|---:|---:|---:|
| hgdmy-gongtongti | 253 | 253 | 0 |
| hgdmy-jingang | 528 | 528 | 0 |
| hgdmy-mayuan | 621 | 621 | 0 |
| hgdmy-sizheng | 630 | 630 | 0 |
| hgdmy-xigai | 450 | 450 | 0 |
| hgdmy-xingce | 450 | 450 | 0 |
| maogai_full | 1084 | 1084 | 0 |
| hgdmy-maogai | 581 | 577 | 0 |

说明：`hgdmy-maogai` 原有 73 道解析，其中 69 道带 AI 标记、4 道为原始未标记解析，均已保留。本次新增 508 道 AI 解析，581 道均有解析。部分原始判断题答案与常见教材表述冲突，或存在未填写的空格；本次在相关解析中注明，未改动原题及答案。表中累计 AI 解析不包含这 4 道原始未标记解析。

普通毛概最后一批新增985道，其中316道按相同题型、题干、答案和选项集合复用；121道同题判断逐条核对当前题库实际判定与知识点后适配（不沿用其他题库的原答案冲突提示）；其余548道逐题撰写。对原题存疑处注明复核建议。所有原字段和既有解析保持不变。

最终核验：八个题库共 4597 道，全部具有解析，其中 4593 道带 AI 标记，4 道保留原有未标记解析。本批整合前核对 main 中原有题目字段及解析均不被覆盖。前端构建按题库文件和 package.json 内容生成缓存指纹，无需手动递增缓存常量；正式站是否更新以实际构建部署结果为准。


## 刷题小站新增题库（2026-11-30）

| 题库 | 总题数 | 原解析 | AI 补充 | 待补充 | 明确标记待复核 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 社会学与中国社会 | 223 | 0 | 223 | 0 | 14 |
| 走进汉字文化 | 254 | 0 | 254 | 0 | 23 |
| 就业指导 | 824 | 0 | 824 | 0 | 44 |
| 在架合计 | 1301 | 0 | 1301 | 0 | 81 |

形势与政策（2026春）已下架，不计入在架进度。归档时共 1651 题，AI 标记解析 1045 题，原有未标记解析 42 题，暂无解析 564 题；停止继续补充。下方该课程的补充记录仅供历史追溯。

新增解析统一标注【解析由AI生成】；保留原题及标准答案。疑似错答、残缺题面和课程特定口径在解析中注明，尚未逐题对照原课件复核。走进汉字文化本次增量新增 4 题，3 道图片题已补充解析并标记待复核；其图片地址沿用原始学习通页面，需在实际题目页确认加载情况。

就业指导第201—400题涉及旧版就业报到证制度，已在相关解析注明2023年政策变化，参考[教育部五部门衔接通知](https://www.moe.gov.cn/jyb_xxgk/moe_1777/moe_1779/202310/t20231020_1086568.html)及[劳动合同法](https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/bgt/art/2023/art_0abfdd261c03417b949df19d869add8d.html)。其余课程特定口径尚未全面对照课件。

就业指导第401—600题重点注明重复选项、术语混淆及旧课程的分类与统计口径；保留原始选项、答案及题号。

就业指导第601—824题完成，824题全部有 AI 解析。劳动争议处理、试用期、报到证及档案转递参考[劳动争议调解仲裁法](https://chinajob.mohrss.gov.cn/h5/c/2022-07-15/356212.shtml)、[劳动合同法](https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/bgt/art/2023/art_0abfdd261c03417b949df19d869add8d.html)、[教育部毕业去向登记通知](https://www.moe.gov.cn/srcsite/A15/s3265/202306/t20230621_1065229.html)和[档案转递通知](https://chinajob.mohrss.gov.cn/c/2023-06-19/380486.shtml)。旧版校园流程、具体优惠及课程原文仍需复核。

形势与政策（2026春）第1—160题参考[十五五规划建议](https://www.nppa.gov.cn/xxfb/tt/202510/t20251029_936986.html)、[六个坚持解读](https://www.ndrc.gov.cn/xwdt/ztzl/NEW_srxxgcjjpjjsx/yjcg/zw/202512/t20251202_1402134.html)、[WIPO 2025全球创新指数](https://www.wipo.int/pressroom/en/articles/2025/article_0009.html)、[数字中国建设整体布局规划](https://www.miit.gov.cn/xwdt/szyw/art/2023/art_9f1f9340a9dc4b0c9123541be9f7b951.html)、[2025年8月国新办发布会](https://www.digitalchina.gov.cn/2025/xwzx/qwfb/202508/t20250815_5062117.htm)、[数字中国发展报告（2025年）](https://www.digitalchina.gov.cn/2026/xwzx/szkx/202606/t20260609_5331926.htm)及[2025年12月数字中国报道](https://www.cac.gov.cn/2025-12/17/c_1767700566045456.htm)。原始填空误转判断题、残缺选项、统计口径冲突均在相关解析注明，未改原题或原答案；未能逐项确认所有课程案例数字。

形势与政策（2026春）第161—248题补全，参考[国家统计局2025年统计公报](https://www.stats.gov.cn/sj/zxfb/202602/t20260228_1962662.html)、[国家医保局2025年统计公报](https://www.nhsa.gov.cn/art/2026/7/16/art_7_21451.html)、[文物保护法](https://zwgk.mct.gov.cn/zfxxgkml/zcfg/fl/202503/t20250311_958788.html)、[海南封关政策](https://app.www.gov.cn/govdata/gov/202511/19/540241/article.html)、[跨境服务贸易负面清单](https://www.mofcom.gov.cn/zcfb/zgdwjjmywg/art/2024/art_a70c31f84c384b658252604e96563e8c.html)、[2025年服务贸易数据](https://www.mofcom.gov.cn/syxwfb/art/2026/art_7d8d9f93478046b59c08b1639900849d.html)及[中欧人文交流倡议](https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/moe_1485/202406/t20240622_1137179.html)。保留源答案，具体课程案例、统计口径仍有待核对。

形势与政策（2026春）第250—382题补充100条 AI 解析，跳过原有解析。参考[IMF 2025年10月世界经济展望](https://www.imf.org/en/publications/weo/issues/2025/10/14/world-economic-outlook-october-2025)、[WTO 2025年11月G20贸易监测](https://www.wto.org/english/news_e/news25_e/tmg20_13nov25_196_e.htm)、[美国2026年1月7日退出国际组织公告](https://www.whitehouse.gov/fact-sheets/2026/01/fact-sheet-president-donald-j-trump-withdraws-the-united-states-from-international-organizations-that-are-contrary-to-the-interests-of-the-united-states/)、[中美元首釜山会晤公告](https://www.mfa.gov.cn/wjdt_674879/wsrc_674883/202510/t20251029_11743077.shtml)、[设立台湾光复纪念日决定](https://www.gwytb.gov.cn/m/headline/202510/t20251024_12730264.htm)、[中方关于联大2758号决议的立场文件](https://www.fmprc.gov.cn/web/gjhdq_676201/gjhdqzz_681964/lhg_681966/zywj_681978/202509/t20250930_11721834.shtml)、[年度汉字评选报道](https://www.icsd.tsinghua.edu.cn/info/xwzx/2218)及[2026年台湾预算案报道](https://www.cna.com.tw/news/aipl/202508210103.aspx)。课程观点、政治立场与可核实事实分开说明，部分统计与引语未获原始出处；残缺题型与疑似错答已注明，未改题面及标准答案。

形势与政策（2026春）第383—502题补充120条AI解析。参考[台胞证证件费政策](https://www.nia.gov.cn/n741440/n741547/c1730864/content.html)、[2025年移民管理工作数据](https://www.nia.gov.cn/n741435/n1194535/n1762482/index.html)、[教育评价改革总体方案](https://www.moe.gov.cn/jyb_xxgk/moe_1777/moe_1778/202010/t20201013_494381.html)、[二十届三中全会决定说明](https://www.cac.gov.cn/2024-08/15/c_1725405901936505.htm)、[钢铁超低排放改造数据](https://www.mee.gov.cn/xxgk2018/xxgk/xxgk13/202511/t20251117_1134011.html)、[双碳目标宣示](https://www.ndrc.gov.cn/fggz/202409/t20240923_1393135.html)、[第六批传统村落统计](https://app.www.gov.cn/govdata/gov/202303/22/498181/article.html)、[渐进式延迟退休决定](https://www.beijing.gov.cn/zhengce/zhengcefagui/qtwj/202501/t20250102_3979012.html)、[新能源汽车购置税公告](https://fgk.chinatax.gov.cn/zcfgk/c102416/c5207352/content.html)。第484题原答案与官方公告不符且无正确选项；其他残缺题型和存疑统计亦已注明。未改原始字段。

形势与政策（2026春）第503—613题补充110条AI解析，跳过已有解析。参考[新一代人工智能发展规划](https://app.www.gov.cn/govdata/gov/201707/20/408540/article.html)、[国家卫健委2023年6月15日发布会](https://www.nhc.gov.cn/xcs/c100122/202306/6d6b8d11f766448bb58668f197817af6.shtml)、[体育法](https://www.sport.gov.cn/n20001280/n20745751/c24405459/content.html)、[工信部6GHz频率划分](https://www.miit.gov.cn/jgsj/wgj/gzdt/art/2023/art_92c8962a03a44a37becc2963cb3c8df9.html)、[2025年固定资产投资数据](https://www.stats.gov.cn/sj/zxfb/202601/t20260119_1962326.html)、[奇异罗平龙研究](https://ivpp.cas.cn/xwdt/kyjz/202301/t20230106_6596352.html)、[量子纠错突破](https://www.cas.cn/kj/202303/t20230323_4881506.shtml)、[LAMOST DR10数据](https://www.cas.cn/cm/202304/t20230404_4883017.shtml)。旧统计口径及无法独立核实的数据已说明，第593、596题原答案仍需结合课件复核，未改题面及标准答案。

## 宋崇导演教你拍摄微电影（2026-11-30）

| 题库 | 总题数 | 原解析 | AI 补充 | 待补充 |
| --- | ---: | ---: | ---: | ---: |
| microfilm | 364 | 0 | 364 | 0 |

167 道单选、52 道多选、10 道填空、129 道判断、6 道简答全部逐题补充，统一标注【解析由AI生成】。与补充前版本逐项比较，除 explanation 外的全部字段、题目顺序及 364 个唯一 ID 均未改变。疑似错答、表述绝对化、课程统计和分类口径在解析中注明，尚未逐题对照原始课程视频或课件。特写历史参考[加州大学出版社电影研究教材](https://content.ucpress.edu/chapters/10054001.ch01.pdf)，连续性剪辑参考[俄克拉荷马州立大学开放教材](https://open.library.okstate.edu/introfilmtv/part/editing/)。题库内容变更由前端构建生成缓存指纹，正式站是否更新以部署结果为准。

## 社区贡献题库（2026-12-01）

| 题库 | 总题数 | 原解析 | AI 补充 | 待补充 | 标记待复核 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 抽象艺术学 | 447 | 0 | 447 | 0 | 30 |

《抽象艺术学》来源为社区提交的学习通自测题库。已为 179 道单选、63 道多选、38 道填空、159 道判断和 8 道简答全部补充解析，统一以「【解析由AI生成】」开头；保留原题顺序、ID、题干、选项、标准答案及其他字段。对题干含混、术语疑似转录错误或标准答案可能有误的 30 题，在解析中另加「【待复核】」提示，未擅自修改原答案。解析依据题干、选项和投稿答案撰写，尚未逐题对照课程课件或原始学习通页面核验。投稿登记的许可信息为“无说明”，不据此推定第三方内容已获得开放转载授权。

### 形势与政策 5（2026 秋季）

| 题库 | 总题数 | 原解析 | AI 补充 | 待补充 | 标记待复核 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 形势与政策 5 | 798 | 0 | 798 | 0 | 29 |

496 道单选、202 道多选、100 道判断。399 道在现有智慧马院秋季题库中按规范化题干、题型、选项及其顺序、答案内容一致且解析无冲突的条件复用；其余 399 道按本题题面逐项撰写。全部以「【解析由AI生成】」标注；29 道解析含明确的「【待复核】」标记，另有部分解析使用文字说明口径、引文及统计时点的不确定性。保留所有题干、选项、答案、ID、顺序及其他字段，已对提交前后 JSON 逐题进行非解析字段一致性、唯一 ID、答案下标范围及覆盖率检查。未逐题对照课程课件，复用内容也不等于独立核验过原文。

主要参考：[2026 年政府工作报告](https://www.moe.gov.cn/jyb_xwfb/xw_zt/moe_357/2026/2026_zt03/baogao/202603/t20260314_1430876.html)、[服务业扩能提质意见](https://www.mee.gov.cn/zcwj/gwywj/202604/t20260422_1149897.shtml)、[生态环境法典施行通知](https://www.mee.gov.cn/xxgk2018/xxgk/xxgk03/202604/t20260408_1148465.html)、[全国数据资源调查报告发布](https://www.nda.gov.cn/sjj/swdt/xwfb/0429/20260429164803571173880_pc.html)、[全球治理白皮书](https://www.mfa.gov.cn/web/gjhdq_676201/gjhdqzz_681964/zgzyjz_148206/zywj_688970/202606/t20260617_11947249.shtml)、[2026 世界人工智能大会主旨讲话](https://www.mfa.gov.cn/web/ziliao_674904/zyjh_674906/202607/t20260717_11984704.shtml)、[2026 上半年 GDP 核算解读](https://www.stats.gov.cn/xxgk/jd/sjjd2020/202607/t20260716_1964139.html)。课程答案与一般知识或官方材料有出入时，在解析中注明疑点，不直接改动原答案。模型榜单、调查数据、部分引文与课程特定统计仍须复核。

### 漫画艺术欣赏与创作（社区投稿）

| 题库 | 总题数 | 原解析 | AI 补充 | 待补充 | 标记待复核 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 漫画艺术欣赏与创作 | 344 | 0 | 344 | 0 | 60 |

共158道单选、43道多选、8道填空、132道判断、3道简答。按题面和原答案撰写解释，重复题采用相同知识点解释，保留全部题目及顺序；已检查非解析字段一致性、ID 唯一性及答案下标。统一标注「【解析由AI生成】」。60道标注待复核，包括重复出现的疑似错题、史实年代、译名、相对排名和课程特定口径。未擅自修改答案；没有取得完整原课件，不代表全部史实均已独立核验。明确疑似错题包括《大力水手》作者（原答案莫迪洛，史密森尼学会资料为 E. C. Segar）、50年代作品分类存在多个不符项、漫画构思技巧判断与本库其他题冲突等。

选取史实参考：[史密森尼学会的大力水手创作史](https://www.si.edu/object/notebook-king-features-licensing-material%3Anmah_2043440)、[手冢治虫官网铁臂阿童木](https://tezukaosamu.net/en/anime/30.html)、[上海党史网第一届全国漫画展资料](https://www.ccphistory.org.cn/shds/shhm/content/c3096be3-0e73-4a0d-8957-f3cf50e29dcc.html)、[台北市立图书馆台湾漫画史](https://tpml.gov.taipei/News_Content.aspx?n=482FBB0141EF790B&s=26790957D575C6E2&sms=DCFA4B26DCC046E1)。
