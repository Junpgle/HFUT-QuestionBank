import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { stagger } from 'animejs';
import {
    ArrowRight, BarChart3, BookOpen, Brain, Calendar, CheckCircle, ChevronRight,
    Clock, GitBranch, Layers, RotateCcw, Search, ShieldCheck, Sparkles, Users, X,
} from 'lucide-react';
import { GithubIcon } from './components/ui/GithubIcon.jsx';
import { AppShell } from './components/layout/AppShell';
import { buttonClasses, cn, SEGMENT_TRACK, segmentedItem } from './components/ui/styles.js';
import { SPRING_GENTLE, SPRING_POP, SPRING_SNAPPY, runAnime, runAnimeTimeline, triggerCelebrateBurst, triggerMicroPop, useAnimeBarReveal } from './utils/animeMotion.js';

const CARD = 'min-w-0 rounded-card border border-slate-200/90 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900';

const ICON_TONES = {
    blue: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/20',
    indigo: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/20',
    sky: 'bg-sky-50 text-sky-600 ring-1 ring-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/20',
    emerald: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/20',
    amber: 'bg-amber-50 text-amber-600 ring-1 ring-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/20',
    slate: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

const sections = [
    { id: 'features', label: '核心功能' },
    { id: 'recent-updates', label: '近期上线' },
    { id: 'product', label: '体验演示' },
    { id: 'all-features', label: '全部功能' },
    { id: 'reviews', label: '开始使用' },
];

const RECENT_HIGHLIGHT_FROM = '2026-12-18';
const RECENT_INITIAL_DAYS = 4;

const recentUpdates = [
    {
        date: '2026-12-20',
        label: '最新',
        items: [
            ['关键词专题筛选与一键学习', '智能学习支持按关键词筛选专题、常用预设高亮与一键专题学习/突击。'],
            ['答题键盘快捷键补全', '新增 0/Q 多选全选、H 填空提示、S 收藏、M 标记已掌握，并优化提示卡片样式。'],
        ],
    },
    {
        date: '2026-12-19',
        items: [
            ['站内公开反馈与回复同步', '顶栏直达反馈，自动附带页面路径、创建 GitHub Issue 并实时同步维护者回复。'],
            ['本题历史记录与统一操作卡片', '答题页可查看单题历史作答记录，统一刷题操作卡片样式。'],
            ['资源加载模块进度与弱网提示', '实时展示应用资源加载模块详情、进度与弱网环境提示。'],
        ],
    },
    {
        date: '2026-12-18',
        items: [
            ['历史错题保留与专项筛选重练', '答对后仍保留历史错题，支持新练习按历史错题筛选刷题或背题。'],
            ['全站与个人本地易错榜', '易错榜支持切换全站统计与个人本地高频错题。'],
            ['题目对比文本差异高亮与内嵌搜索', '易混题对比自动高亮题干与选项差异，并优化弹窗内嵌搜索。'],
            ['私有题库加密勘误、更新预检与人工对照迁移', '新增创建者收件箱、变更明细预检与广场 AI 解析标签。'],
            ['答题卡本次用时与准确率统计', '续学自动继承累计用时，并支持看答案与静置暂停逻辑。'],
            ['全站无级自定义字体大小与共享元素过渡动画', '顶栏支持 50%–150% 字号调节，统一页面、弹窗与抽屉视图过渡。'],
        ],
    },
    {
        date: '2026-12-17',
        items: [
            ['首页匿名今日独立访客统计', '展示今日独立访客数，采用匿名统计并同步隐私说明。'],
        ],
    },
    {
        date: '2026-12-16',
        items: [
            ['多选题一键全选/取消全选', '多选题作答时支持一键全选或取消全选所有选项。'],
        ],
    },
    {
        date: '2026-12-13',
        items: [
            ['私有题库 54 小时离线优先访问', '本机加密离线授权秒开，后台静默续期且不影响当前练习。'],
            ['智能学习错题/收藏筛选与熟题降权', '支持按错题或收藏范围筛选学习，并自动降低熟题复习权重。'],
            ['普通练习相似题分组', '公开与私有题库普通练习均支持相似题分组学习。'],
        ],
    },
    {
        date: '2026-12-10',
        items: [
            ['多选题型组合筛选与自定义每次练习题量', '公开与私有题库均支持自由组合题型并自定义本次练习题量。'],
            ['首页剪贴板邀请码自动识别解锁', '进入首页自动识别剪贴板中的私有题库邀请码并提示解锁。'],
            ['动态全局公告', '支持从云端动态读取并渲染 Markdown 格式全局公告。'],
        ],
    },
    {
        date: '2026-12-09',
        items: [
            ['背题模式与智能学习相似题集中学习', '背题与智能学习支持将相似题集中编组复习。'],
            ['私有题库邀请码智能分享口令', '生成便于转发的邀请码分享口令，支持自动识别兑换。'],
            ['微信与支付宝自愿赞助入口', '提供自愿赞助通道，支持开源项目持续维护。'],
        ],
    },
    {
        date: '2026-12-07',
        items: [
            ['私有题库内部易错榜', '支持查看已解锁私有题库内部的统计高频错题。'],
            ['题库速览虚拟列表与私有题库防复制保护', '提升大题库速览流畅度，并为私有题库速览增加防复制保护。'],
            ['Qbank 6.0 全站应用外壳与 PWA 安装引导', '重构全站导航与常驻学习工作区，新增全站 PWA 安装引导入口。'],
        ],
    },
];

const features = [
    {
        icon: Layers,
        tone: 'indigo',
        title: '题库广场',
        description: '发现公开题库，导入自己的学习资料，也可投稿或通过邀请码解锁私有题库。',
        tags: ['社区题库', '自定义导入', '邀请码解锁'],
    },
    {
        icon: BookOpen,
        tone: 'blue',
        title: '多模式练习',
        description: '顺序刷题、背题、错题攻坚，在不同备考阶段选择合适的练习方式。',
        tags: ['刷题 / 背题', '历史错题重练', '自定义题量'],
    },
    {
        icon: Search,
        tone: 'sky',
        title: '快速检索',
        description: '按关键词查找题目，结合章节、题型筛选与易错易混题，集中复习相关知识。',
        tags: ['关键词专题', '差异高亮对比', '相似题分组'],
    },
    {
        icon: BarChart3,
        tone: 'emerald',
        title: '学习数据',
        description: '回顾学习进度、掌握情况与学习时长，了解自己已经完成了什么。',
        tags: ['掌握度分布', '用时与准确率', '全站 / 个人易错榜'],
    },
    {
        icon: ShieldCheck,
        tone: 'slate',
        title: '本地优先',
        description: '学习记录可保存在当前设备，登录后按需使用云同步，跨设备继续学习。',
        tags: ['离线可用', '私有库 54h 离线', 'JSON 备份', '按需云同步'],
    },
];

const featureCatalog = [
    { icon: Brain, tone: 'blue', title: '智能记忆与考试计划', items: [['考试日期与目标保持率', '设置考试时间、复习范围、目标保持率和考前预留时间。'], ['每日学习任务', '自动安排新题、到期复习与每日学习量。'], ['首次学习与主动回忆', '先学习答案，再进行独立回忆检测与重新巩固。'], ['间隔复习', '基于 FSRS 记忆模型与短时学习策略安排后续复习。'], ['无限突击', '考前集中强化，沿用智能学习的答题界面。'], ['关键词专题学习', '按关键词筛选专题题目，支持常用预设高亮与一键开启专题学习或突击。', '2026-12-20'], ['错题/收藏筛选与熟题降权', '智能学习支持按错题或收藏范围筛选，并自动降低熟题复习权重。', '2026-12-13'], ['考试范围排除', '按题型或单题跳过、恢复，自动调整学习计划。'], ['记忆热力图与预测', '查看章节稳定率、跨天回忆情况与考试日保持率预测。'], ['学习草稿与备份', '恢复未提交的答题草稿，支持智能学习记录 JSON 备份与合并。']] },
    { icon: BookOpen, tone: 'indigo', title: '练习与掌握管理', items: [['刷题与背题', '按章节、学习状态等筛选，支持顺序或乱序练习。'], ['多选题型组合与自定义题量', '公开与私有题库均支持多题型自由组合筛选与自定义每次练习题量。', '2026-12-10'], ['五种题型', '单选、多选、判断、填空与简答。'], ['多选题一键全选', '多选题支持一键全选或取消全选所有选项。', '2026-12-16'], ['填空提示与容错', '支持多空、等价答案匹配及逐字提示。'], ['错题攻坚', '自动归集答错的题目，开展专项练习。'], ['历史错题保留与重练', '历史错题答对后仍保留记录，新练习支持按历史错题筛选刷题或背题。', '2026-12-18'], ['本题历史记录', '答题页查看当前题目的历史作答记录，统一刷题操作卡片样式。', '2026-12-19'], ['本次用时与准确率统计', '答题卡侧栏实时展示用时与准确率，续学继承累计用时并支持静置暂停。', '2026-12-18'], ['题目收藏', '普通练习与智能学习共用收藏，可集中复习。'], ['自动与手动掌握', '设置连续答对次数阈值，也可手动管理掌握状态。'], ['继续上次学习', '保存练习位置和进度，随时接着学。'], ['题库速览', '连续阅读整库，支持答案揭晓、解析开关、题号跳转、阅读位置恢复、虚拟列表及私有题库防复制保护。', '2026-12-07']] },
    { icon: Search, tone: 'sky', title: '知识检索与辅助理解', items: [['全文搜索', '关键词检索，结合章节、题型和学习状态筛选。'], ['易混题推荐与对比', '利用本地相似度发现易混题，支持文本差异高亮与对比弹窗内嵌搜索。', '2026-12-18'], ['相似题聚合', '覆盖题库速览、背题、智能学习与普通练习的相似题分组集中学习，不丢失未归组题目。', '2026-12-13'], ['记忆关键词高亮', '答案揭晓后突出题干、答案与解析中的关键内容。'], ['AI 辅助解析', '查看已有题目解析，帮助理解原题答案。'], ['个人备注', '记录易错点、口诀与理解，仅保存在本机。'], ['离线划词翻译', '英语国家社会与文化题库提供离线词典与划词翻译。']] },
    { icon: Layers, tone: 'blue', title: '开放题库与导入', items: [['题库广场', '发现内置、社区与公开展示的私有题库，按分类或标签浏览。'], ['我的题库', '从广场添加需要学习的题库，管理首页课程。'], ['自定义导入', '离线解析 Excel、Word、JSON 文件，预览后确认导入。'], ['AI 出题', '配置自定义 OpenAI 兼容接口生成题目。'], ['Qbank Collector', '配套浏览器扩展，导入学习通、雨课堂已完成的个人自测资料。'], ['题库投稿', '提交整理的题库供审核，保留贡献者署名。'], ['自定义题库管理', '在本机管理自定义课程，支持学习、搜索及易混题推荐。']] },
    { icon: ShieldCheck, tone: 'emerald', title: '私有题库与授权', items: [['创建与管理私有题库', '将自定义题库转为私有题库，管理描述和分享权限。'], ['邀请码解锁', '通过有效邀请码获取完整题库访问权限。'], ['动态与静态邀请码', '支持单次使用的动态码，以及可重复使用的静态码；可管理和撤销邀请码。'], ['邀请码智能分享与剪贴板识别', '支持生成邀请码分享口令，首页自动识别剪贴板邀请码一键解锁。', '2026-12-10'], ['固定随机免费试用', '创建者启用试用后，可体验固定抽取的题目，解锁后衔接学习。'], ['54 小时离线优先访问', '已解锁私有题库支持本机 54 小时加密离线授权，离线秒开并后台静默续期。', '2026-12-13'], ['加密勘误与创建者收件箱', '私有题库支持加密提交勘误反馈，创建者可在收件箱集中查看处理。', '2026-12-18'], ['更新预检与人工对照迁移', '私有题库更新时提供变更明细预检、人工对照迁移进度及广场 AI 解析标签。', '2026-12-18'], ['完整学习体验', '解锁后可使用速览、搜索、练习、智能学习及续学。'], ['加密与隔离', '私有题库采用加密会话读取和独立 Worker 处理，不提供普通整库导出。']] },
    { icon: Users, tone: 'indigo', title: '社区共建与反馈', items: [['站内公开反馈与回复同步', '顶栏快捷提交反馈并自动附带页面路径、创建 GitHub Issue，站内实时同步维护者回复。', '2026-12-19'], ['题目勘误', '对原题答案或内容提出修正建议。'], ['勘误采纳通知', '勘误获采纳时可收到提醒，查看个人贡献。'], ['贡献者与来源署名', '查看社区题库贡献者、上游作者及原始来源。'], ['历史贡献管理', '查看历史评论和解析；公开评论与贡献解析已停止新增。'], ['考前题库更新提醒', '重要题库修订及考前核对学习通的提醒。'], ['自愿赞助支持', '提供微信与支付宝自愿赞助入口，支持开源项目持续维护。', '2026-12-09']] },
    { icon: BarChart3, tone: 'emerald', title: '学习数据与统计', items: [['科目学习概览', '查看刷题量、掌握度、错题、收藏及学习进度。'], ['每日学习时长', '记录有效学习时长，回顾每日学习情况。'], ['数据报表', '集中查看学习记录及有学习数据的课程。'], ['全站与个人易错榜', '内置题库支持切换全站与个人本地高频错题，私有题库支持库内易错榜。', '2026-12-18'], ['站点统计', '展示今日独立访客、累计浏览量与注册人数，支持缓存兜底。', '2026-12-17']] },
    { icon: ShieldCheck, tone: 'sky', title: '账号、同步与数据权利', items: [['邮箱验证与密码找回', '注册邮箱验证，通过绑定邮箱重置密码。'], ['仅本地或云同步', '登录后可选择本地学习或授权云同步。'], ['自动与手动同步', '同步支持的题库进度、错题、收藏、智能学习及学习时长。'], ['数据导入导出', '支持本地学习记录备份及符合条件的题库导出。'], ['云端备份与恢复', '启用云同步后可手动备份或合并恢复进度。'], ['个人数据与隐私设置', '管理同步授权、统计贡献、下载个人数据及删除账号。']] },
    { icon: Clock, tone: 'amber', title: '多设备与交互体验', items: [['响应式布局', '适配电脑、平板及手机的页面与答题布局。'], ['键盘快捷键', '支持 1–8 / A–H 选择、0/Q 多选全选、H 填空提示、S 收藏、M 标记已掌握、Space/F 显答、Enter 提交与翻题返回。', '2026-12-20'], ['全站无级自定义字号', '顶栏外观菜单支持 50%–150% 字号无级滑块调节、±5% 微调与跨标签页同步。', '2026-12-18'], ['共享元素视图过渡动画', '统一页面、弹窗与抽屉的视图过渡动画，常驻学习工作区无重载切换。', '2026-12-18'], ['移动端快捷答题卡', '手机底部快速选择答案，方便单手操作。'], ['浅色、深色与跟随系统', '按偏好切换外观。'], ['全屏模式', '减少界面干扰，专注阅读或练习。'], ['PWA 与离线缓存', '支持全站 PWA 安装引导入口、安装到设备及使用已缓存的本地学习资源。', '2026-12-07']] },
    { icon: GitBranch, tone: 'slate', title: '更新与系统保障', items: [['资源加载进度与弱网提示', '展示应用资源加载模块详情、实时进度与弱网环境提示。', '2026-12-19'], ['动态全局公告', '支持云端动态发布 Markdown 格式全局公告与考前提醒。', '2026-12-10'], ['版本更新提示', '检查新版本并提醒更新。'], ['强制升级', '重新获取应用资源及内置题库，保留学习记录。'], ['安全启动与恢复', '应用资源加载异常时提供恢复入口。'], ['资源状态与自动保护', '公开后端监控快照，按资源风险自动分级保护。'], ['开源与使用文档', '查看源码、使用指南、导入规范与贡献说明。']] },
];

const demoQuestions = [
    {
        type: '单选题',
        prompt: '下面哪种方式更符合主动回忆的学习方法？',
        options: [
            '只反复阅读已经熟悉的知识',
            '先尝试回忆，再查看答案与反馈',
            '把所有复习都留到考前一天',
        ],
        correctIndex: 1,
        explanation: '主动回忆强调在看答案前先从记忆中提取知识，再利用反馈修正遗漏与错误。',
    },
    {
        type: '判断题',
        prompt: '在智能学习中，连续答对且提取轻松的题目，下次复习间隔会自动拉长。',
        options: ['正确，把时间留给尚未掌握的题目', '错误，所有题目每天都要重新刷一遍'],
        correctIndex: 0,
        explanation: '基于 FSRS 间隔复习模型，系统会根据每次回忆表现动态安排后续间隔，避免重复做已经稳固的题。',
    },
    {
        type: '单选题',
        prompt: '遇到题干高度相似、容易选混的题目时，哪种复习方式更有效？',
        options: [
            '跳过不做，等考试时凭印象猜',
            '利用易混题对比并排核对差异与解析',
            '只背诵第一题的选项字母',
        ],
        correctIndex: 1,
        explanation: 'Qbank 支持本地相似度检测与相似题聚合，把易混题放在一起对比关键词和解析，更容易形成区分记忆。',
    },
];

const weeklyCadence = [
    { day: '一', count: 18, height: '42%' },
    { day: '二', count: 26, height: '60%' },
    { day: '三', count: 22, height: '50%' },
    { day: '四', count: 34, height: '78%' },
    { day: '五', count: 30, height: '68%' },
    { day: '六', count: 40, height: '92%' },
    { day: '日', count: 24, height: '56%', today: true },
];

const chapterMastery = [
    { name: '第一章 · 基础概念', pct: 86 },
    { name: '第二章 · 核心方法', pct: 64 },
    { name: '第三章 · 综合应用', pct: 48 },
];

function SectionHeader({ eyebrow, title, description, headingId }) {
    return (
        <div className="min-w-0">
            {eyebrow && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden="true" />
                    {eyebrow}
                </p>
            )}
            <h2 id={headingId} className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-50">
                {title}
            </h2>
            {description && (
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
            )}
        </div>
    );
}

function StudyPreview() {
    const [tab, setTab] = useState('plan');
    const previewBodyRef = useRef(null);
    const planBarsRef = useAnimeBarReveal([tab], { selector: '[data-anime-bar-x]', axis: 'x', duration: 560, staggerMs: 48, enabled: tab === 'plan' });
    const statsBarsYRef = useAnimeBarReveal([tab], { selector: '[data-anime-bar-y]', axis: 'y', duration: 540, staggerMs: 36, enabled: tab === 'stats' });
    const statsBarsXRef = useAnimeBarReveal([tab], { selector: '[data-anime-bar-x]', axis: 'x', duration: 560, staggerMs: 48, enabled: tab === 'stats' });
    const firstRenderRef = useRef(true);

    useLayoutEffect(() => {
        if (firstRenderRef.current) {
            firstRenderRef.current = false;
            return undefined;
        }
        if (!previewBodyRef.current) return undefined;
        return runAnime(previewBodyRef.current, { opacity: [0.3, 1], translateY: [14, 0], scale: [0.98, 1], ease: SPRING_SNAPPY() });
    }, [tab]);

    return (
        <div data-anime-hero-preview className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-pop ring-1 ring-slate-950/[0.03] dark:border-slate-700/80 dark:bg-slate-900/95 dark:ring-white/[0.04]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                        <Brain size={16} aria-hidden="true" />
                    </span>
                    <span>智能学习</span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.6875rem] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">界面示意</span>
                </div>
                <div className={SEGMENT_TRACK} role="tablist" aria-label="界面预览切换">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'plan'}
                        onClick={() => setTab('plan')}
                        className={segmentedItem(tab === 'plan', '!min-h-7 !px-2.5 !text-xs')}
                    >
                        今日计划
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'stats'}
                        onClick={() => setTab('stats')}
                        className={segmentedItem(tab === 'stats', '!min-h-7 !px-2.5 !text-xs')}
                    >
                        记忆概览
                    </button>
                </div>
            </div>

            {tab === 'plan' ? (
                <div ref={el => { previewBodyRef.current = el; planBarsRef.current = el; }} className="space-y-3.5 p-4 sm:p-5">
                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">今日学习计划</span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100/80 px-2 py-0.5 text-[0.6875rem] font-semibold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                                <Clock size={12} aria-hidden="true" /> 目标保持率 90%
                            </span>
                        </div>
                        <div className="mt-3 flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2">
                                <strong className="text-3xl font-bold tracking-tight tabular-nums text-slate-950 dark:text-slate-50">24</strong>
                                <span className="text-sm text-slate-500 dark:text-slate-400">/ 40 题</span>
                            </div>
                            <span className="text-xs font-semibold tabular-nums text-blue-600 dark:text-blue-400">已完成 60%</span>
                        </div>
                        <div
                            aria-label="示例学习进度 60%"
                            className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
                        >
                            <div data-anime-bar-x className="h-full w-[24%] bg-blue-600 dark:bg-blue-400" />
                            <div data-anime-bar-x className="h-full w-[36%] bg-indigo-500 dark:bg-sky-400" />
                        </div>
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden="true" />
                                <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">16</span> 道新题
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-indigo-500 dark:bg-sky-400" aria-hidden="true" />
                                <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">24</span> 道复习题
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                        <div className="rounded-xl border border-slate-200/90 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/70">
                            <p className="text-xs text-slate-500 dark:text-slate-400">学习阶段</p>
                            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">主动回忆</p>
                        </div>
                        <div className="rounded-xl border border-slate-200/90 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/70">
                            <p className="text-xs text-slate-500 dark:text-slate-400">复习模型</p>
                            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">FSRS 间隔复习</p>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/90 p-3 dark:border-blue-900/60 dark:bg-blue-950/40">
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-blue-900 dark:text-blue-200">把精力留给还没掌握的题</p>
                            <p className="mt-0.5 text-xs leading-5 text-blue-700 dark:text-blue-300">根据记忆稳定度自动排期后续复习</p>
                        </div>
                        <ChevronRight size={20} className="shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    </div>
                </div>
            ) : (
                <div ref={el => { previewBodyRef.current = el; statsBarsYRef.current = el; statsBarsXRef.current = el; }} className="space-y-3.5 p-4 sm:p-5">
                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">近 7 日复习节奏（示例）</span>
                            <span className="tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">考试日预测 92%</span>
                        </div>
                        <div className="mt-4 grid h-24 grid-cols-7 items-end gap-2" aria-label="近七日复习题量柱状示意">
                            {weeklyCadence.map(item => (
                                <div key={item.day} className="flex h-full flex-col items-center justify-end gap-1.5">
                                    <div className="flex w-full flex-1 items-end justify-center">
                                        <div
                                            data-anime-bar-y
                                            title={`周${item.day}：${item.count} 题`}
                                            style={{ height: item.height }}
                                            className={cn(
                                                'w-full max-w-[1.5rem] rounded-t-md transition-colors',
                                                item.today
                                                    ? 'bg-blue-600 dark:bg-blue-400'
                                                    : 'bg-blue-200 dark:bg-blue-500/35'
                                            )}
                                        />
                                    </div>
                                    <span className={cn('text-[0.6875rem]', item.today ? 'font-bold text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500')}>
                                        {item.day}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2.5 rounded-xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">章节记忆稳定率</p>
                        {chapterMastery.map(ch => (
                            <div key={ch.name} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="truncate text-slate-600 dark:text-slate-300">{ch.name}</span>
                                    <span className="tabular-nums font-semibold text-slate-800 dark:text-slate-100">{ch.pct}%</span>
                                </div>
                                <div aria-label={`${ch.name} ${ch.pct}%`} className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                    <div data-anime-bar-x style={{ width: `${ch.pct}%` }} className="h-full rounded-full bg-blue-600 dark:bg-blue-400" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function PracticeDemo() {
    const [questionIdx, setQuestionIdx] = useState(0);
    const [selected, setSelected] = useState(null);
    const optionsRef = useRef(null);
    const explanationRef = useRef(null);

    const current = demoQuestions[questionIdx];
    const answered = selected !== null;
    const isCorrect = answered && selected === current.correctIndex;

    useEffect(() => {
        if (!optionsRef.current) return undefined;
        const buttons = optionsRef.current.querySelectorAll('button');
        if (!buttons.length) return undefined;
        return runAnime(buttons, { opacity: [0, 1], translateY: [12, 0], duration: 280, delay: stagger(36), ease: 'outQuart' });
    }, [questionIdx]);

    useEffect(() => {
        if (!answered) return undefined;
        const cleanups = [];
        if (isCorrect && optionsRef.current) {
            const btn = optionsRef.current.querySelectorAll('button')[current.correctIndex];
            if (btn) {
                cleanups.push(triggerMicroPop(btn, { scale: [0.95, 1], ease: SPRING_POP() }));
                cleanups.push(triggerCelebrateBurst(btn.querySelector('svg') || btn, { count: 8, radius: 34 }));
            }
        }
        if (explanationRef.current) {
            cleanups.push(runAnime(explanationRef.current, { opacity: [0, 1], translateY: [14, 0], scale: [0.97, 1], ease: SPRING_SNAPPY() }));
        }
        return () => { for (const fn of cleanups) fn(); };
    }, [answered, isCorrect, current.correctIndex]);

    const selectQuestion = nextIdx => {
        setQuestionIdx(nextIdx);
        setSelected(null);
    };

    const nextQuestion = () => {
        selectQuestion((questionIdx + 1) % demoQuestions.length);
    };

    return (
        <div className={CARD + ' overflow-hidden'}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/20">
                        {current.type} · 体验示例
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    {demoQuestions.map((item, idx) => (
                        <button
                            key={item.prompt}
                            type="button"
                            onClick={() => selectQuestion(idx)}
                            aria-label={`切换到第 ${idx + 1} 题`}
                            aria-current={idx === questionIdx ? 'step' : undefined}
                            className={cn(
                                'qb-press h-7 min-w-7 rounded-lg px-2 text-xs font-semibold tabular-nums transition-colors',
                                idx === questionIdx
                                    ? 'bg-blue-600 text-white dark:bg-blue-500'
                                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800'
                            )}
                        >
                            {idx + 1}
                        </button>
                    ))}
                </div>
            </div>

            <div className="p-4 sm:p-6">
                <h3 className="text-lg font-bold leading-7 text-slate-950 dark:text-slate-50">{current.prompt}</h3>
                <div ref={optionsRef} className="mt-4 grid gap-2.5" role="group" aria-label="选择答案">
                    {current.options.map((option, index) => {
                        const correct = answered && index === current.correctIndex;
                        const wrong = answered && selected === index && index !== current.correctIndex;
                        const tone = correct
                            ? 'border-emerald-500 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                            : wrong
                                ? 'border-rose-400 bg-rose-50/90 text-rose-900 dark:border-rose-500/70 dark:bg-rose-950/40 dark:text-rose-200'
                                : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200';
                        const badgeTone = correct
                            ? 'bg-emerald-600 text-white dark:bg-emerald-500'
                            : wrong
                                ? 'bg-rose-600 text-white dark:bg-rose-500'
                                : 'bg-slate-900/[.06] text-slate-700 dark:bg-white/10 dark:text-slate-200';

                        return (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={selected === index}
                                onClick={() => setSelected(index)}
                                className={cn(
                                    'qb-press flex min-h-12 w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm leading-6 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60',
                                    tone,
                                    !answered && 'hover:border-blue-400 hover:bg-blue-50/80 dark:hover:border-blue-500/60 dark:hover:bg-blue-950/30'
                                )}
                            >
                                <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors', badgeTone)}>
                                    {String.fromCharCode(65 + index)}
                                </span>
                                <span className="min-w-0 flex-1">{option}</span>
                                {correct && <CheckCircle size={17} className="shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="正确答案" />}
                            </button>
                        );
                    })}
                </div>

                {answered && (
                    <div ref={explanationRef} aria-live="polite" className="mt-4">
                        <div className={cn(
                            'rounded-xl border p-4 text-sm leading-6',
                            isCorrect
                                ? 'border-emerald-200/80 bg-emerald-50/60 text-slate-700 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-slate-200'
                                : 'border-rose-200/80 bg-rose-50/60 text-slate-700 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-slate-200'
                        )}>
                            <p className={cn('font-bold', isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}>
                                {isCorrect ? '回答正确' : `正确答案：${String.fromCharCode(65 + current.correctIndex)}`}
                            </p>
                            <p className="mt-1">{current.explanation}</p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSelected(null)}
                                    className={buttonClasses('ghost', 'sm')}
                                >
                                    <RotateCcw aria-hidden="true" />
                                    重做本题
                                </button>
                                <button
                                    type="button"
                                    onClick={nextQuestion}
                                    className={buttonClasses('tinted', 'sm')}
                                >
                                    下一道示例
                                    <ArrowRight aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function FeatureCard({ icon: Icon, tone = 'blue', title, description, tags = [], className = '', horizontal = false }) {
    return (
        <article className={cn(CARD, 'p-5', horizontal ? 'flex flex-col justify-between gap-4 sm:flex-row sm:items-center' : 'flex flex-col justify-between gap-4', className)}>
            <div className={cn('min-w-0', horizontal ? 'flex items-start gap-4' : 'space-y-3')}>
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', ICON_TONES[tone] || ICON_TONES.blue)}>
                    <Icon size={20} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-950 dark:text-slate-50">{title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p>
                </div>
            </div>
            {tags.length > 0 && (
                <div className={cn('flex flex-wrap gap-1.5', horizontal && 'shrink-0 sm:max-w-xs sm:justify-end')}>
                    {tags.map(tag => (
                        <span
                            key={tag}
                            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                            {tag}
                        </span>
                    ))}
                </div>
            )}
        </article>
    );
}

function RecentUpdates() {
    const [expanded, setExpanded] = useState(false);
    const visibleUpdates = expanded ? recentUpdates : recentUpdates.slice(0, RECENT_INITIAL_DAYS);
    const hiddenCount = Math.max(0, recentUpdates.length - RECENT_INITIAL_DAYS);

    return (
        <section id="recent-updates" className="qbank-reveal scroll-mt-24 space-y-5" aria-labelledby="recent-updates-heading">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <SectionHeader
                    eyebrow="更新动态"
                    headingId="recent-updates-heading"
                    title="近期上线的新功能"
                />
                <a
                    href="#/about"
                    className={buttonClasses('secondary', 'sm', 'shrink-0 self-start sm:self-auto')}
                >
                    完整更新日志
                    <ArrowRight aria-hidden="true" />
                </a>
            </div>

            <ol className="grid gap-3.5 md:grid-cols-2">
                {visibleUpdates.map((group, index) => {
                    const isLatest = index === 0;
                    const isSingleTrailing = visibleUpdates.length % 2 === 1 && index === visibleUpdates.length - 1;
                    return (
                        <li
                            key={group.date}
                            className={cn(
                                CARD,
                                'flex flex-col gap-3.5 p-4 sm:p-5',
                                isLatest && 'border-blue-200/90 bg-gradient-to-b from-blue-50/45 to-white dark:border-blue-900/60 dark:from-blue-950/25 dark:to-slate-900',
                                isSingleTrailing && 'md:col-span-2'
                            )}
                        >
                            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800/80">
                                <span className={cn(
                                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums',
                                    isLatest
                                        ? 'bg-blue-600 text-white dark:bg-blue-500'
                                        : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700'
                                )}>
                                    <Calendar size={13} aria-hidden="true" />
                                    <time dateTime={group.date}>{group.date}</time>
                                    {group.label && (
                                        <span className="ml-0.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[0.6875rem] font-semibold">
                                            {group.label}
                                        </span>
                                    )}
                                </span>
                            </div>

                            <ul className={cn('space-y-2.5', isSingleTrailing && group.items.length > 1 && 'md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-2.5 md:space-y-0')}>
                                {group.items.map(([title, description]) => (
                                    <li key={title} className="flex items-start gap-2.5">
                                        <CheckCircle
                                            size={15}
                                            className={cn(
                                                'mt-0.5 shrink-0',
                                                isLatest ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                                            )}
                                            aria-hidden="true"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</p>
                                            <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </li>
                    );
                })}
            </ol>

            {hiddenCount > 0 && (
                <div className="flex justify-center">
                    <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setExpanded(prev => !prev)}
                        className={buttonClasses('secondary', 'sm')}
                    >
                        {expanded ? '收起更早记录' : '展开更早记录'}
                    </button>
                </div>
            )}
        </section>
    );
}

function FeatureCatalog() {
    const [query, setQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('全部');

    const keyword = query.trim().toLocaleLowerCase();
    const total = featureCatalog.reduce((sum, group) => sum + group.items.length, 0);
    const datedTotal = featureCatalog.reduce(
        (sum, group) => sum + group.items.filter(([, , launchedAt]) => Boolean(launchedAt)).length,
        0
    );

    const visibleGroups = featureCatalog
        .filter(group => activeCategory === '全部' || activeCategory === '近期上新' || group.title === activeCategory)
        .map(group => ({
            ...group,
            items: group.items.filter(([name, description, launchedAt]) => {
                if (activeCategory === '近期上新' && !launchedAt) return false;
                if (!keyword) return true;
                return (group.title + ' ' + name + ' ' + description + ' ' + (launchedAt || '')).toLocaleLowerCase().includes(keyword);
            }),
        }))
        .filter(group => group.items.length);

    const count = visibleGroups.reduce((sum, group) => sum + group.items.length, 0);

    return (
        <section id="all-features" className="qbank-reveal scroll-mt-24 space-y-5" aria-labelledby="all-features-heading">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <SectionHeader
                    eyebrow="能力清单"
                    headingId="all-features-heading"
                    title="探索全部功能"
                    description={`${featureCatalog.length} 大类 · ${total} 项功能`}
                />
                <div className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-card focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20 lg:w-80 dark:border-slate-700 dark:bg-slate-900">
                    <Search size={17} className="shrink-0 text-slate-400" aria-hidden="true" />
                    <input
                        type="search"
                        aria-label="搜索全部功能"
                        placeholder="搜索功能，例如：错题、同步"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        className="h-11 w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="清空功能搜索"
                            className="qb-press inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                            <X size={15} aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="按分类筛选功能">
                <button
                    type="button"
                    aria-pressed={activeCategory === '全部'}
                    onClick={() => setActiveCategory('全部')}
                    className={cn(
                        'qb-press inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors',
                        activeCategory === '全部'
                            ? 'bg-blue-600 text-white dark:bg-blue-500'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    )}
                >
                    全部 <span className={cn('tabular-nums', activeCategory === '全部' ? 'text-blue-100' : 'text-slate-400')}>{total}</span>
                </button>
                <button
                    type="button"
                    aria-pressed={activeCategory === '近期上新'}
                    onClick={() => setActiveCategory(activeCategory === '近期上新' ? '全部' : '近期上新')}
                    className={cn(
                        'qb-press inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors',
                        activeCategory === '近期上新'
                            ? 'bg-blue-600 text-white dark:bg-blue-500'
                            : 'border border-blue-200/80 bg-blue-50/70 text-blue-700 hover:bg-blue-100/70 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25'
                    )}
                >
                    <Sparkles size={12} aria-hidden="true" />
                    近期上新 <span className={cn('tabular-nums', activeCategory === '近期上新' ? 'text-blue-100' : 'text-blue-500 dark:text-blue-300')}>{datedTotal}</span>
                </button>
                {featureCatalog.map(group => {
                    const active = activeCategory === group.title;
                    return (
                        <button
                            key={group.title}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setActiveCategory(active ? '全部' : group.title)}
                            className={cn(
                                'qb-press inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors',
                                active
                                    ? 'bg-blue-600 text-white dark:bg-blue-500'
                                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                            )}
                        >
                            {group.title}
                            <span className={cn('tabular-nums', active ? 'text-blue-100' : 'text-slate-400')}>{group.items.length}</span>
                        </button>
                    );
                })}
            </div>

            {(keyword || activeCategory !== '全部') && (
                <p role="status" className="text-sm text-slate-500 dark:text-slate-400">
                    当前显示 {count} 项功能
                </p>
            )}

            {visibleGroups.length ? (
                <div className="grid gap-3.5 md:grid-cols-2">
                    {visibleGroups.map(({ icon: Icon, tone, title, items }, index) => {
                        const spanFull = visibleGroups.length === 1 || (visibleGroups.length % 2 === 1 && index === visibleGroups.length - 1);
                        const useTwoColItems = spanFull && items.length > 1;
                        return (
                            <article key={title} className={cn(CARD, 'flex flex-col p-4 sm:p-5', spanFull && 'md:col-span-2')}>
                                <div className="flex items-center gap-3">
                                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', ICON_TONES[tone] || ICON_TONES.blue)}>
                                        <Icon size={20} aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="text-base font-bold text-slate-950 dark:text-slate-50">{title}</h3>
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{items.length} 项功能</p>
                                    </div>
                                </div>
                                <ul
                                    className={cn(
                                        'mt-3.5 divide-y divide-slate-100 dark:divide-slate-800/80',
                                        useTwoColItems && 'md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-3 md:divide-y-0 md:border-t md:border-slate-100 md:pt-3.5 md:dark:border-slate-800/80'
                                    )}
                                >
                                    {items.map(([name, description, launchedAt]) => {
                                        const isRecent = launchedAt && launchedAt >= RECENT_HIGHLIGHT_FROM;
                                        return (
                                            <li
                                                key={name}
                                                className={cn(
                                                    'flex items-start gap-2.5 py-2.5 first:pt-1 last:pb-0',
                                                    useTwoColItems && 'md:py-0 md:first:pt-0'
                                                )}
                                            >
                                                <CheckCircle size={15} className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{name}</p>
                                                        {launchedAt && (
                                                            <time
                                                                dateTime={launchedAt}
                                                                title={`${launchedAt} 上线`}
                                                                className={cn(
                                                                    'inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[0.6875rem] font-medium tabular-nums',
                                                                    isRecent
                                                                        ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/20'
                                                                        : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                                                                )}
                                                            >
                                                                {launchedAt}
                                                            </time>
                                                        )}
                                                    </div>
                                                    <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className={CARD + ' px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400'}>
                    没有匹配的功能，请尝试其他关键词。{' '}
                    <button
                        type="button"
                        onClick={() => { setQuery(''); setActiveCategory('全部'); }}
                        className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                        重置筛选
                    </button>
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white/80 p-3.5 text-xs leading-5 text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                <p className="min-w-0">部分功能受题库类型、登录状态、同步授权及后端服务状态限制；自定义题库与跳过设置仅保存在本机。</p>
                <a
                    href="https://github.com/Junpgle/HFUT-QuestionBank/blob/main/docs/usage.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                    完整使用指南<ArrowRight size={14} aria-hidden="true" />
                </a>
            </div>
        </section>
    );
}

export default function LandingPage() {
    const [account] = useState(() => {
        try {
            const loggedIn = Boolean(localStorage.getItem('auth_token'));
            const user = JSON.parse(localStorage.getItem('user_info') || 'null');
            return { loggedIn, name: loggedIn ? user?.username : null };
        } catch { return { loggedIn: false, name: null }; }
    });

    const totalCapabilities = featureCatalog.reduce((sum, group) => sum + group.items.length, 0);
    const heroRef = useRef(null);

    useLayoutEffect(() => {
        const root = heroRef.current;
        if (!root) return undefined;
        const steps = [...root.querySelectorAll('[data-anime-hero]')];
        const preview = root.querySelector('[data-anime-hero-preview]');
        const targets = [...steps, preview].filter(Boolean);
        return runAnimeTimeline(tl => {
            if (steps.length) {
                tl.add(steps, {
                    opacity: [0, 1],
                    translateY: [26, 0],
                    scale: [0.97, 1],
                    delay: stagger(65),
                    ease: SPRING_GENTLE(),
                }, 0);
            }
            if (preview) {
                tl.add(preview, {
                    opacity: [0, 1],
                    translateY: [28, 0],
                    scale: [0.95, 1],
                    ease: SPRING_GENTLE(),
                }, 140);
            }
        }, targets);
    }, []);

    const scrollTo = id => document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
    });

    const heroHighlights = [
        { label: '间隔记忆', value: 'FSRS 模型' },
        { label: '支持题型', value: '5 种题型' },
        { label: '数据存储', value: '本地优先 · 云同步' },
        { label: '功能能力', value: `${featureCatalog.length} 类 ${totalCapabilities} 项` },
    ];

    const startPaths = [
        { step: '01', icon: Layers, title: '发现题库', text: '浏览题库广场，选择感兴趣的课程或导入自己的资料。', href: '#/square', action: '打开题库广场', variant: 'secondary' },
        { step: '02', icon: Brain, title: '开始学习', text: '打开题库，按自己的进度练习或制定智能学习计划。', href: '#/', action: '进入题库', variant: 'primary', featured: true },
        { step: '03', icon: Users, title: account.loggedIn ? '管理账号' : '创建账号', text: '按需开启云同步，方便在不同设备之间继续学习。', href: account.loggedIn ? '#/account' : '#/register', action: account.loggedIn ? '查看账号' : '立即注册', variant: 'secondary' },
    ];

    return (
        <AppShell>
            <main className="flex-1">
                <section className="app-container pt-5 sm:pt-9" aria-labelledby="intro-heading">
                    <div ref={heroRef} className="intro-hero-surface relative isolate overflow-hidden rounded-[1.75rem] border border-blue-200/70 p-5 shadow-card ring-1 ring-inset ring-white/80 sm:p-8 lg:p-10 dark:border-slate-800 dark:ring-white/[0.05]">
                        <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-10">
                            <div className="min-w-0">
                                <div data-anime-hero className="flex flex-wrap items-center gap-3">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.9rem] bg-blue-600 text-white shadow-[0_8px_20px_rgb(37_99_235/0.28)] sm:h-14 sm:w-14">
                                        <BookOpen size={26} aria-hidden="true" />
                                    </span>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-xl font-bold tracking-tight text-slate-950 dark:text-slate-50">Qbank</p>
                                            <span className="inline-flex items-center gap-1 rounded-full border border-blue-200/80 bg-blue-50/90 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300">
                                                <Sparkles size={11} aria-hidden="true" /> 开源免费
                                            </span>
                                        </div>
                                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">为合工大同学打造的开源学习工具</p>
                                    </div>
                                </div>

                                <h1 id="intro-heading" data-anime-hero className="mt-6 text-balance text-[2.15rem] font-bold leading-[1.16] tracking-tight text-slate-950 sm:text-5xl xl:text-6xl dark:text-slate-50">
                                    复习有计划，<br className="hidden sm:block" />
                                    <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-sky-300">
                                        学习有进度。
                                    </span>
                                </h1>

                                <p data-anime-hero className="mt-4 max-w-xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
                                    找题库、刷题、背题、智能复习。无论是日常学习还是考前准备，都可以按自己的节奏来。
                                </p>

                                <div data-anime-hero className="mt-6 flex flex-wrap gap-2.5 sm:gap-3">
                                    <a href="#/" className={buttonClasses('primary', 'lg', '!px-5 sm:!px-6')}>
                                        {account.loggedIn ? '进入题库' : '开始学习'}<ArrowRight aria-hidden="true" />
                                    </a>
                                    <a href={account.loggedIn ? '#/account' : '#/register'} className={buttonClasses('secondary', 'lg', '!px-5 sm:!px-6')}>
                                        {account.loggedIn ? '我的账号' : '注册账号'}
                                    </a>
                                    <a href="#/square" className={buttonClasses('tinted', 'lg', '!px-4 sm:!px-5')}>
                                        逛逛广场
                                    </a>
                                </div>

                                <dl data-anime-hero className="mt-6 grid grid-cols-2 gap-2.5 border-t border-slate-200/80 pt-5 sm:grid-cols-4 dark:border-slate-800/80">
                                    {heroHighlights.map(item => (
                                        <div key={item.label} className="min-w-0">
                                            <dt className="text-[0.6875rem] font-medium text-slate-500 dark:text-slate-400">{item.label}</dt>
                                            <dd className="mt-0.5 truncate text-sm font-bold text-slate-900 dark:text-slate-100">{item.value}</dd>
                                        </div>
                                    ))}
                                </dl>

                                <p className="mt-4 break-words text-xs leading-6 text-slate-500 dark:text-slate-400">
                                    {account.name ? `欢迎回来，${account.name}。 ` : ''}个人非官方项目，与学校无隶属关系。
                                </p>
                            </div>

                            <StudyPreview />
                        </div>
                    </div>

                    <nav aria-label="页面章节" className="mt-3.5 inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-slate-200/80 bg-white/85 p-1.5 shadow-card dark:border-slate-800 dark:bg-slate-900/80">
                        {sections.map(section => (
                            <button
                                key={section.id}
                                type="button"
                                onClick={() => scrollTo(section.id)}
                                className={buttonClasses('ghost', 'sm', '!rounded-xl !px-3')}
                            >
                                {section.label}
                                <ChevronRight size={14} className="opacity-60" aria-hidden="true" />
                            </button>
                        ))}
                    </nav>
                </section>

                <div className="app-container flex flex-col gap-12 pb-12 pt-8 sm:gap-16 sm:pt-12">
                    <section id="features" className="qbank-reveal scroll-mt-24 space-y-5" aria-labelledby="features-heading">
                        <SectionHeader
                            eyebrow="核心能力"
                            headingId="features-heading"
                            title="一套工具，串起整个复习过程"
                        />

                        <div className="qbank-reveal qbank-reveal-stagger grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                            <article className="intro-bento-hero flex min-w-0 flex-col justify-between gap-6 rounded-card border border-blue-200/90 p-5 shadow-card sm:col-span-2 sm:p-6 lg:col-span-1 lg:row-span-2 dark:border-blue-900/60">
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-[0_6px_16px_rgb(37_99_235/0.25)]">
                                            <Brain size={24} aria-hidden="true" />
                                        </span>
                                        <span className="rounded-full bg-blue-100/90 px-2.5 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                                            FSRS 记忆引擎
                                        </span>
                                    </div>
                                    <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">智能记忆学习</h3>
                                    <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                        设置考试日期，制定每日计划。学习新题、主动回忆、间隔复习，考前还可以进行无限突击。
                                    </p>
                                </div>

                                <ol className="relative space-y-2.5 before:absolute before:bottom-5 before:left-[1.5625rem] before:top-5 before:w-px before:bg-blue-200 dark:before:bg-blue-800/70">
                                    {['设定目标与考试日期', '学习新题与主动回忆', '复习到期题目'].map((step, index) => (
                                        <li
                                            key={step}
                                            className="relative flex items-center gap-3 rounded-xl border border-blue-100/90 bg-white/85 p-3 text-sm font-medium text-slate-700 dark:border-blue-900/60 dark:bg-slate-900/75 dark:text-slate-200"
                                        >
                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white dark:bg-blue-500">
                                                {index + 1}
                                            </span>
                                            <span>{step}</span>
                                        </li>
                                    ))}
                                </ol>
                            </article>

                            {features.slice(0, 4).map(feature => (
                                <FeatureCard key={feature.title} {...feature} />
                            ))}

                            <FeatureCard
                                {...features[4]}
                                horizontal
                                className="sm:col-span-2 lg:col-span-3"
                            />
                        </div>
                    </section>

                    <RecentUpdates />

                    <section id="product" className="qbank-reveal scroll-mt-24" aria-labelledby="product-heading">
                        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-10">
                            <div className="min-w-0">
                                <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/15 dark:text-blue-300">
                                    <BookOpen size={14} aria-hidden="true" /> 试一试
                                </span>
                                <h2 id="product-heading" className="mt-3 text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-3xl dark:text-slate-50">
                                    专注于每一道题
                                </h2>
                                <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base dark:text-slate-300">
                                    不需要登录，也不需要离开介绍页。试答右侧或下方的示例题，体验作答与解析反馈。
                                </p>
                                <div className="mt-5 grid gap-2.5">
                                    {['单选、多选、判断、填空与简答题型', '支持键盘快捷键与移动端快捷答题卡', '查看解析、记录错题，随时继续上次学习'].map(item => (
                                        <p key={item} className="flex items-start gap-2.5 text-sm leading-6 text-slate-700 dark:text-slate-200">
                                            <CheckCircle size={16} className="mt-1 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                            <span>{item}</span>
                                        </p>
                                    ))}
                                </div>
                            </div>
                            <PracticeDemo />
                        </div>
                    </section>

                    <FeatureCatalog />

                    <section id="reviews" className="qbank-reveal scroll-mt-24 space-y-5" aria-labelledby="start-heading">
                        <SectionHeader
                            eyebrow="快速起步"
                            headingId="start-heading"
                            title="从这里开始"
                        />
                        <div className="qbank-reveal qbank-reveal-stagger grid gap-3.5 md:grid-cols-3">
                            {startPaths.map(({ step, icon: Icon, title, text, href, action, variant, featured }) => (
                                <article
                                    key={title}
                                    className={cn(
                                        CARD,
                                        'flex flex-col gap-4 p-5 sm:p-6',
                                        featured && 'border-blue-200 bg-gradient-to-b from-blue-50/50 to-white dark:border-blue-900/70 dark:from-blue-950/30 dark:to-slate-900'
                                    )}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={cn(
                                            'flex h-11 w-11 items-center justify-center rounded-xl',
                                            featured ? 'bg-blue-600 text-white' : ICON_TONES.blue
                                        )}>
                                            <Icon size={22} aria-hidden="true" />
                                        </span>
                                        <span className="text-xs font-bold tracking-wider tabular-nums text-slate-400 dark:text-slate-500">
                                            STEP {step}
                                        </span>
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-slate-950 dark:text-slate-50">{title}</h3>
                                        <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">{text}</p>
                                    </div>
                                    <a href={href} className={buttonClasses(variant, 'md', 'w-full')}>
                                        {action}<ArrowRight aria-hidden="true" />
                                    </a>
                                </article>
                            ))}
                        </div>
                    </section>

                    <section
                        className="qbank-reveal intro-cta-banner flex flex-col gap-5 rounded-card border border-slate-200/90 p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-7 dark:border-slate-800"
                        aria-labelledby="open-source-heading"
                    >
                        <div className="flex min-w-0 items-start gap-4">
                            <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white sm:flex dark:bg-slate-800">
                                <GithubIcon size={22} aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <h2 id="open-source-heading" className="text-lg font-bold text-slate-950 sm:text-xl dark:text-slate-50">
                                    由同学共建的开源项目
                                </h2>
                                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                                    了解项目、题库来源、贡献者及服务运行状态，或参与改进。
                                </p>
                            </div>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2.5">
                            <a href="#/about" className={buttonClasses('secondary', 'md')}>
                                关于 Qbank<ChevronRight aria-hidden="true" />
                            </a>
                            <a
                                href="https://github.com/Junpgle/HFUT-QuestionBank"
                                target="_blank"
                                rel="noopener noreferrer"
                                className={buttonClasses('secondary', 'md')}
                            >
                                <GithubIcon aria-hidden="true" />GitHub
                            </a>
                        </div>
                    </section>
                </div>
            </main>
        </AppShell>
    );
}
