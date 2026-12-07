import { useState } from 'react';
import {
    ArrowRight, BarChart3, BookOpen, Brain, CheckCircle, ChevronRight,
    Clock, Github, Layers, Search, ShieldCheck, Users,
} from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { NavBar } from './components/layout/NavBar.jsx';
import { buttonClasses } from './components/ui/styles.js';

const CARD = 'min-w-0 rounded-card border border-slate-200/90 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900';
const sections = [
    { id: 'features', label: '核心功能' },
    { id: 'product', label: '体验演示' },
    { id: 'reviews', label: '开始使用' },
];
const features = [
    { icon: Layers, title: '题库广场', description: '发现公开题库，导入自己的学习资料，也可投稿或通过邀请码解锁私有题库。' },
    { icon: BookOpen, title: '多模式练习', description: '顺序刷题、背题、错题攻坚，在不同备考阶段选择合适的练习方式。' },
    { icon: Search, title: '快速检索', description: '按关键词查找题目，结合章节、题型筛选与易错易混题，集中复习相关知识。' },
    { icon: BarChart3, title: '学习数据', description: '回顾学习进度、掌握情况与学习时长，了解自己已经完成了什么。' },
    { icon: ShieldCheck, title: '本地优先', description: '学习记录可保存在当前设备，登录后按需使用云同步，跨设备继续学习。' },
];

const demoOptions = [
    '只反复阅读已经熟悉的知识',
    '先尝试回忆，再查看答案与反馈',
    '把所有复习都留到考前一天',
];

function StudyPreview() {
    return (
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-pop dark:border-slate-700 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                    <Brain size={18} className="text-blue-600 dark:text-blue-400" aria-hidden="true" /> 智能学习
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">界面示意</span>
            </div>
            <div className="space-y-4 p-4 sm:p-5">
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">今日学习计划</span>
                        <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><Clock size={13} aria-hidden="true" /> 示例</span>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <strong className="text-3xl font-bold tracking-tight tabular-nums text-slate-950 dark:text-slate-50">24</strong>
                        <span className="text-sm text-slate-500 dark:text-slate-400">/ 40 题</span>
                    </div>
                    <div aria-label="示例学习进度 60%" className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full w-[60%] rounded-full bg-blue-600 dark:bg-blue-400" /></div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400"><span><span className="font-semibold text-blue-600 dark:text-blue-400">16</span> 道新题</span><span><span className="font-semibold text-blue-600 dark:text-blue-400">24</span> 道复习题</span></div>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"><p className="text-xs text-slate-500 dark:text-slate-400">学习阶段</p><p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">主动回忆</p></div>
                    <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"><p className="text-xs text-slate-500 dark:text-slate-400">复习安排</p><p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">间隔复习</p></div>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3 dark:border-blue-900/60 dark:bg-blue-950/40">
                    <div className="min-w-0"><p className="text-sm font-bold text-blue-900 dark:text-blue-200">把精力留给还没掌握的题</p><p className="mt-1 text-xs leading-5 text-blue-700 dark:text-blue-300">根据学习情况安排后续复习</p></div>
                    <ChevronRight size={20} className="shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                </div>
            </div>
        </div>
    );
}

function PracticeDemo() {
    const [selected, setSelected] = useState(null);
    return (
        <div className={CARD + ' p-4 sm:p-6'}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">单选题 · 体验示例</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">不计入学习记录</span>
            </div>
            <h3 className="mt-4 text-lg font-bold leading-7 text-slate-950 dark:text-slate-50">下面哪种方式更符合主动回忆的学习方法？</h3>
            <div className="mt-4 grid gap-2" role="group" aria-label="选择答案">
                {demoOptions.map((option, index) => {
                    const answered = selected !== null;
                    const correct = answered && index === 1;
                    const wrong = answered && selected === index && index !== 1;
                    const tone = correct ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-200' : wrong ? 'border-rose-400 bg-rose-50 text-rose-800 dark:border-rose-600 dark:bg-rose-950/40 dark:text-rose-200' : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200';
                    return (
                        <button key={option} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)} className={'qb-press flex min-h-12 w-full items-center gap-3 rounded-xl border p-3 text-left text-sm leading-6 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 ' + tone + (!answered ? ' hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30' : '')}>
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900/[.06] text-xs font-bold dark:bg-white/10">{String.fromCharCode(65 + index)}</span>
                            <span className="min-w-0 flex-1">{option}</span>
                            {correct && <CheckCircle size={17} className="shrink-0" aria-label="正确答案" />}
                        </button>
                    );
                })}
            </div>
            <div aria-live="polite" className="mt-4">
                {selected !== null ? (
                    <div className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                        <p className={'font-bold ' + (selected === 1 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}>{selected === 1 ? '回答正确' : '正确答案：B'}</p>
                        <p className="mt-1">主动回忆强调在看答案前先从记忆中提取知识，再利用反馈修正遗漏与错误。</p>
                        <button type="button" onClick={() => setSelected(null)} className="mt-2 min-h-10 rounded-lg px-2 font-semibold text-blue-700 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-300 dark:hover:bg-blue-950/50">重新体验</button>
                    </div>
                ) : <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">选择一个答案，即可查看正误反馈和解析。</p>}
            </div>
        </div>
    );
}

function FeatureCard({ icon: Icon, title, description, className = '' }) {
    return (
        <article className={CARD + ' flex flex-col gap-3 p-4 sm:p-5 ' + className}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Icon size={21} aria-hidden="true" /></span>
            <div><h3 className="text-base font-bold text-slate-950 dark:text-slate-50">{title}</h3><p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p></div>
        </article>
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
    const scrollTo = id => document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
    });

    return (
        <AppShell nav={<NavBar />}>
            <main className="flex-1">
                <section className="app-container pt-5 sm:pt-9" aria-labelledby="intro-heading">
                    <div className="app-rise relative isolate overflow-hidden rounded-[1.75rem] border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-5 shadow-card sm:p-8 lg:p-10 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/60">
                        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-36 -z-10 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-500/15" />
                        <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-10">
                            <div className="min-w-0">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.9rem] bg-blue-600 text-white shadow-[0_8px_20px_rgb(37_99_235/0.26)] sm:h-14 sm:w-14"><BookOpen size={26} aria-hidden="true" /></span>
                                    <div><p className="text-xl font-bold tracking-tight text-slate-950 dark:text-slate-50">Qbank</p><p className="text-xs font-medium text-slate-500 dark:text-slate-400">为合工大同学打造的开源学习工具</p></div>
                                </div>
                                <h1 id="intro-heading" className="mt-6 text-[2.15rem] font-bold leading-[1.16] tracking-tight text-slate-950 sm:text-5xl xl:text-6xl dark:text-slate-50">复习有计划，<br className="hidden sm:block" /><span className="text-blue-600 dark:text-blue-400">学习有进度。</span></h1>
                                <p className="mt-4 max-w-xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">找题库、刷题、背题、智能复习。无论是日常学习还是考前准备，都可以按自己的节奏来。</p>
                                <div className="mt-6 flex flex-wrap gap-2 sm:gap-3">
                                    <a href="#/" className={buttonClasses('primary', 'lg', '!px-4 sm:!px-6')}>{account.loggedIn ? '进入题库' : '开始学习'}<ArrowRight aria-hidden="true" /></a>
                                    <a href={account.loggedIn ? '#/account' : '#/register'} className={buttonClasses('secondary', 'lg', '!px-4 sm:!px-6')}>{account.loggedIn ? '我的账号' : '注册账号'}</a>
                                </div>
                                <p className="mt-4 break-words text-xs leading-6 text-slate-500 dark:text-slate-400">{account.name ? '欢迎回来，' + account.name + '。' : '无需安装 App，可直接通过浏览器使用。'} 个人非官方项目，与学校无隶属关系。</p>
                            </div>
                            <StudyPreview />
                        </div>
                    </div>
                    <nav aria-label="页面章节" className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
                        {sections.map(section => <button key={section.id} type="button" onClick={() => scrollTo(section.id)} className={buttonClasses('ghost', 'md', '!px-3')}>{section.label}<ChevronRight size={15} aria-hidden="true" /></button>)}
                    </nav>
                </section>

                <div className="app-container flex flex-col gap-10 pb-10 pt-8 sm:gap-14 sm:pt-10">
                    <section id="features" className="qbank-reveal scroll-mt-24 space-y-4" aria-labelledby="features-heading">
                        <div><h2 id="features-heading" className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-50">一套工具，串起整个复习过程</h2><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">从找到学习资料，到巩固知识、回顾进度。</p></div>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            <article className="flex min-w-0 flex-col justify-between gap-5 rounded-card border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-5 shadow-card sm:col-span-2 sm:p-6 lg:col-span-1 lg:row-span-3 dark:border-blue-900/60 dark:from-blue-950/50 dark:to-slate-900">
                                <div><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white"><Brain size={24} aria-hidden="true" /></span><h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">智能记忆学习</h3><p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">设置考试日期，制定每日计划。学习新题、主动回忆、间隔复习，考前还可以进行无限突击。</p></div>
                                <div className="grid gap-2">{['设定目标与考试日期', '学习新题与主动回忆', '复习到期题目'].map((step, index) => <div key={step} className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-white/80 p-3 text-sm font-medium text-slate-700 dark:border-blue-900/60 dark:bg-slate-900/60 dark:text-slate-200"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">{index + 1}</span>{step}</div>)}</div>
                            </article>
                            {features.map((feature, index) => <FeatureCard key={feature.title} {...feature} className={index === features.length - 1 ? 'sm:col-span-2' : ''} />)}
                        </div>
                    </section>

                    <section id="product" className="qbank-reveal scroll-mt-24" aria-labelledby="product-heading">
                        <div className="grid items-center gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10">
                            <div className="min-w-0">
                                <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"><BookOpen size={15} aria-hidden="true" /> 试一试</span>
                                <h2 id="product-heading" className="mt-3 text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-3xl dark:text-slate-50">专注于每一道题</h2>
                                <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base dark:text-slate-300">不需要登录，也不需要离开介绍页。试答右侧或下方的示例题，体验作答与解析反馈。</p>
                                <div className="mt-4 grid gap-2.5">{['单选、多选、判断等题型', '支持键盘快捷键与移动端快捷答题', '查看解析、记录错题，继续上次学习'].map(item => <p key={item} className="flex items-start gap-2 text-sm leading-6 text-slate-700 dark:text-slate-200"><CheckCircle size={16} className="mt-1 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />{item}</p>)}</div>
                            </div>
                            <PracticeDemo />
                        </div>
                    </section>

                    <section id="reviews" className="qbank-reveal scroll-mt-24 space-y-4" aria-labelledby="start-heading">
                        <div><h2 id="start-heading" className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-50">从这里开始</h2><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">选择适合你的方式，不必一次完成所有设置。</p></div>
                        <div className="grid gap-3 md:grid-cols-3">
                            {[
                                { icon: Layers, title: '发现题库', text: '浏览题库广场，选择感兴趣的课程。', href: '#/?view=bank-square', action: '打开题库广场' },
                                { icon: Brain, title: '开始学习', text: '打开题库，按自己的进度练习或制定智能学习计划。', href: '#/', action: '进入题库' },
                                { icon: Users, title: account.loggedIn ? '管理账号' : '创建账号', text: '按需开启云同步，方便在不同设备之间继续学习。', href: account.loggedIn ? '#/account' : '#/register', action: account.loggedIn ? '查看账号' : '立即注册' },
                            ].map(({ icon: Icon, title, text, href, action }) => <article key={title} className={CARD + ' flex flex-col gap-3 p-5'}><Icon size={24} className="text-blue-600 dark:text-blue-400" aria-hidden="true" /><h3 className="font-bold text-slate-950 dark:text-slate-50">{title}</h3><p className="flex-1 text-sm leading-6 text-slate-600 dark:text-slate-400">{text}</p><a href={href} className={buttonClasses('secondary', 'md', 'w-full')} >{action}<ArrowRight aria-hidden="true" /></a></article>)}
                        </div>
                    </section>

                    <section className="qbank-reveal flex flex-col gap-4 rounded-card border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-800 dark:bg-slate-900" aria-labelledby="open-source-heading">
                        <div className="min-w-0"><h2 id="open-source-heading" className="text-lg font-bold text-slate-950 dark:text-slate-50">由同学共建的开源项目</h2><p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">了解项目、题库来源、贡献者及服务运行状态，或参与改进。</p></div>
                        <div className="flex flex-wrap gap-2"><a href="#/about" className={buttonClasses('secondary', 'md')}>关于 Qbank<ChevronRight aria-hidden="true" /></a><a href="https://github.com/Junpgle/HFUT-QuestionBank" target="_blank" rel="noopener noreferrer" className={buttonClasses('secondary', 'md')}><Github aria-hidden="true" />GitHub</a></div>
                    </section>
                </div>
            </main>
        </AppShell>
    );
}
