import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
    Brain, Rocket, Zap, BarChart3, ShieldCheck, Users,
    ChevronRight, Star, CheckCircle, ArrowRight,
    Github, AlertTriangle, Layers, BookOpen, Clock, Search
} from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { NavBar } from './components/layout/NavBar.jsx';
import { SiteFooter } from './components/layout/SiteFooter';
import { Button } from './components/ui/Button.jsx';

const GITHUB_URL = 'https://github.com/Junpgle/HFUT---Innovation-and-Entrepreneurship-Question-Bank';
const SECTIONS = [
    { value: 'features', label: '核心功能' },
    { value: 'product', label: '产品展示' },
    { value: 'reviews', label: '用户评价' },
];

const Circle = () => <div className="h-5 w-5 rounded-full border border-slate-200 bg-white dark:border-slate-600 dark:bg-slate-800" />;

const LandingPage = () => {
    const [userName] = useState(() => {
        try {
            const raw = localStorage.getItem('user_info');
            if (raw) {
                const obj = JSON.parse(raw);
                if (obj && obj.username) return obj.username;
            }
        } catch (e) {
            console.warn('load current user failed', e);
        }
        return null;
    });

    // 左侧章节边栏：滚动时高亮当前章节，指示条随之平移。
    const [activeSection, setActiveSection] = useState(SECTIONS[0].value);
    const railRef = useRef(null);
    useEffect(() => {
        const viewport = document.getElementById('root');
        if (!viewport) return undefined;
        let frame = 0;
        const update = () => {
            frame = 0;
            const line = viewport.getBoundingClientRect().top + 120;
            let current = SECTIONS[0].value;
            for (const section of SECTIONS) {
                const el = document.getElementById(section.value);
                if (el && el.getBoundingClientRect().top <= line) current = section.value;
            }
            setActiveSection(current);
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        viewport.addEventListener('scroll', schedule, { passive: true });
        return () => { cancelAnimationFrame(frame); viewport.removeEventListener('scroll', schedule); };
    }, []);
    // 指示条位置作为 CSS 变量写到轨道上，避免高亮变化时多渲染一轮。
    useLayoutEffect(() => {
        const rail = railRef.current;
        const item = rail && rail.querySelector('[data-active="true"]');
        if (!rail || !item) return;
        rail.style.setProperty('--rail-top', `${item.offsetTop + 12}px`);
        rail.style.setProperty('--rail-height', `${Math.max(0, item.offsetHeight - 24)}px`);
    }, [activeSection]);

    const goApp = () => { window.location.hash = '#/'; };
    const goRegister = () => { window.location.hash = '#/register'; };
    const scrollToSection = (id) => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <AppShell nav={<NavBar />} footer={false}>
            <main className="relative flex-1">
                {/* 左侧章节边栏：固定在内容左边界外侧，不随页面滚动；窗口放不下时隐藏。 */}
                <nav
                    aria-label="页面章节"
                    className="fixed hidden w-[7rem] 2xl:block"
                    style={{ left: 'calc(50% - min(50% - 7rem, 40rem) - 1.5rem - 7rem)', top: '50%', transform: 'translateY(-50%)' }}
                >
                    <div>
                        <div className="ml-auto w-24">
                            <div ref={railRef} className="relative flex flex-col border-l border-slate-200 dark:border-slate-800">
                                <span
                                    aria-hidden="true"
                                    className="absolute -left-px w-0.5 rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-400"
                                    style={{ top: 'var(--rail-top, 12px)', height: 'var(--rail-height, 20px)' }}
                                />
                                {SECTIONS.map(section => (
                                    <button
                                        key={section.value}
                                        type="button"
                                        data-active={activeSection === section.value}
                                        aria-current={activeSection === section.value ? 'true' : undefined}
                                        onClick={() => scrollToSection(section.value)}
                                        className={'qb-press -ml-px flex min-h-11 items-center rounded-r-lg py-2 pl-4 pr-2 text-left text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 ' + (activeSection === section.value ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100')}
                                    >
                                        {section.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </nav>

                {/* 大屏时左右各留出侧栏宽度，内容仍与其它页面同宽居中。 */}
                <div className="2xl:px-[7rem]">
                <div className="app-container flex flex-wrap items-center justify-end gap-3 pb-2 pt-4">
                    <div className="flex items-center gap-2">
                        {userName ? (
                            <>
                                <span className="hidden items-center rounded-xl bg-slate-900/[.06] px-3 py-2 text-sm font-semibold text-slate-700 md:inline-flex dark:bg-white/10 dark:text-slate-200">Hi, {userName}</span>
                                <Button variant="primary" onClick={goApp}>进入题库</Button>
                            </>
                        ) : (
                            <>
                                <Button variant="primary" onClick={goRegister}>立即注册<ArrowRight size={16} aria-hidden="true" /></Button>
                            </>
                        )}
                    </div>
                </div>

                {/* --- Hero --- */}
                <section className="app-container pb-14 pt-8 sm:pb-20 sm:pt-12">
                        <div className="grid items-center gap-12 lg:grid-cols-2">
                        <div className="app-rise max-w-xl space-y-6">
                            <span style={{ '--i': 0 }} className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
                                <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400" />
                                Cloudflare 极速驱动
                            </span>
                            <h1 style={{ '--i': 1 }} className="text-[2.5rem] font-bold leading-[1.12] tracking-[-0.02em] text-slate-950 sm:text-6xl md:text-7xl dark:text-slate-50">
                                掌握创新思维 <br />
                                <span className="text-blue-600 dark:text-blue-400">开启高分之旅</span>
                            </h1>
                            <p style={{ '--i': 2 }} className="max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                                专为工大学子打造的智能刷题系统。基于边缘计算技术，秒级响应，大数据分析与自动错题收录，让你的复习效率提升 300%。
                            </p>
                            <div style={{ '--i': 3 }}>
                                <Button variant="primary" size="lg" onClick={goApp}>
                                    <Rocket size={20} aria-hidden="true" /> 开始免费练习
                                </Button>
                            </div>
                            <div style={{ '--i': 4 }} className="flex items-center gap-4 text-sm font-medium text-slate-600 dark:text-slate-400">
                                <div className="flex -space-x-2">
                                    {[1, 2, 3, 4].map(i => (
                                        <div key={i} className="h-9 w-9 overflow-hidden rounded-full border-2 border-white bg-slate-200 dark:border-slate-800">
                                            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i}`} alt="" />
                                        </div>
                                    ))}
                                </div>
                                <p>加入 <span className="font-bold text-slate-950 dark:text-slate-50">HFUT CXCY Pro</span> 学习社区</p>
                            </div>
                        </div>

                        {/* 右侧：模拟答题界面 */}
                        <div className="relative hidden lg:block">
                            <div aria-hidden="true" className="absolute inset-4 rounded-[2.5rem] bg-blue-500/15 blur-3xl dark:bg-blue-500/10" />
                            <div className="relative rounded-[2rem] border border-slate-200/80 bg-white/70 p-6 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/70">
                                <div className="mb-6 flex items-center justify-between opacity-80">
                                    <div className="flex gap-2">
                                        <div className="h-3 w-3 rounded-full bg-rose-400" />
                                        <div className="h-3 w-3 rounded-full bg-amber-400" />
                                        <div className="h-3 w-3 rounded-full bg-emerald-400" />
                                    </div>
                                    <div className="h-2 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
                                </div>
                                <div className="mb-4 rounded-card border border-slate-100 bg-white p-8 shadow-card dark:border-slate-800 dark:bg-slate-950/60">
                                    <div className="mb-4 flex items-center gap-2">
                                        <span className="rounded bg-blue-100 px-2 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">单选题</span>
                                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">创新思维与方法</span>
                                    </div>
                                    <div className="mb-2 h-4 w-3/4 rounded bg-slate-800 dark:bg-slate-200" />
                                    <div className="mb-6 h-4 w-1/2 rounded bg-slate-800 dark:bg-slate-200" />
                                    <div className="space-y-3">
                                        {[1, 2, 3].map(i => (
                                            <div key={i} className="flex h-12 items-center gap-3 rounded-xl border-2 border-slate-100 px-4 opacity-70 dark:border-slate-800">
                                                <Circle />
                                                <div className="h-2 w-1/3 rounded-full bg-slate-200 dark:bg-slate-700" />
                                            </div>
                                        ))}
                                        <div className="relative flex h-12 items-center gap-3 overflow-hidden rounded-xl border-2 border-blue-500 bg-blue-50 px-4 dark:border-blue-400 dark:bg-blue-950/50">
                                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">✓</div>
                                            <div className="h-2 w-2/3 rounded-full bg-blue-900/10 dark:bg-blue-300/20" />
                                            <div className="absolute right-0 top-0 h-full w-20 bg-gradient-to-l from-blue-100 to-transparent dark:from-blue-500/20" />
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between px-2">
                                    <div className="flex gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><BarChart3 size={18} /></div>
                                        <div>
                                            <div className="mb-1 h-3 w-8 rounded bg-slate-200 dark:bg-slate-700" />
                                            <div className="h-2 w-12 rounded bg-slate-100 dark:bg-slate-800" />
                                        </div>
                                    </div>
                                    <span className="rounded-xl bg-slate-900 px-6 py-2 text-xs font-bold text-white dark:bg-slate-100 dark:text-slate-900">下一题</span>
                                </div>
                            </div>
                            {/* 悬浮卡片：错题本 */}
                            <div className="absolute -left-12 bottom-20 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-pop dark:border-slate-700 dark:bg-slate-900">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                                    <AlertTriangle size={20} aria-hidden="true" />
                                </div>
                                <div>
                                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">自动收录</div>
                                    <div className="text-lg font-bold text-slate-900 dark:text-slate-100">12 题</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* --- 核心功能 --- */}
                <section id="features" className="app-container scroll-mt-24 pb-20">
                    <div className="qbank-reveal mx-auto mb-12 max-w-3xl text-center">
                        <span className="text-sm font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Powerful Features</span>
                        <h2 className="mb-6 mt-3 text-3xl font-bold tracking-[-0.01em] text-slate-950 sm:text-4xl dark:text-slate-50">
                            不仅仅是题库，<br />更是你的私人助教
                        </h2>
                        <p className="text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                            告别盲目刷题，迎来智能备考新时代。HFUT CXCY Pro 深度融合了“学、练、测、评”的学习闭环，像一位 24 小时待命的 AI 助教。
                            它不仅提供海量题库，更通过智能分析你的每一次点击，精准识别知识盲区，量身定制最高效的提分路径。
                        </p>
                    </div>
                    <div className="qbank-reveal-stagger qbank-reveal grid gap-4 md:grid-cols-3 md:gap-5">
                        <FeatureCard icon={Layers} color="blue" title="多模式智能练习" desc="灵活应对不同备考阶段。开启“刷题模式”进行实战演练，模拟真实考试环境；切换“背题模式”快速浏览核心考点与解析，实现短时间内的知识高密度输入。" />
                        <FeatureCard icon={BookOpen} color="rose" title="自动错题收录" desc="所有的错误都是通往满分的阶梯。系统会自动捕捉你的每一次答错记录，生成个性化“错题本”。你可以随时对薄弱环节进行专项突击，确保不二过，稳步提升正确率。" />
                        <FeatureCard icon={Search} color="emerald" title="全局题目搜索" desc="遇到不懂的概念？无需翻阅厚重的教材。内置强大的全文搜索引擎，支持题目、选项、解析的模糊匹配。输入关键词，毫秒级直达知识源头，让知识盲区无所遁形。" />
                        <FeatureCard icon={Zap} color="amber" title="边缘计算加速" desc="基于 Cloudflare 边缘网络，0 秒启动，无广告干扰，极简交互设计。无论是在食堂排队还是课间休息，随时拿出手机刷几道。利用好每一分钟。" />
                        <FeatureCard icon={ShieldCheck} color="blue" title="云端实时同步" desc="采用 D1 分布式数据库，确保学习进度在电脑、平板和手机间无缝流转。在宿舍用电脑刷题，出门用手机复习，数据永不丢失，体验如影随形。" />
                        <FeatureCard icon={Users} color="violet" title="个人学习备注" desc="在题目下方记录易错点、理解和记忆口诀，备注仅保存在当前浏览器中，不会公开发布。" />
                    </div>
                </section>

                {/* --- 产品展示 --- */}
                <section id="product" className="app-container scroll-mt-24 space-y-20 pb-20">
                    <div className="qbank-reveal grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
                        <div className="relative order-2 lg:order-1">
                            <div aria-hidden="true" className="absolute inset-8 rounded-full bg-blue-400/15 blur-3xl dark:bg-blue-500/10" />
                            <div className="relative rounded-[2.5rem] border border-slate-200/80 bg-white p-6 shadow-pop dark:border-slate-700/80 dark:bg-slate-900">
                                <div className="mb-8 flex items-center justify-between">
                                    <div className="flex flex-col gap-1">
                                        <div className="h-2 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
                                        <div className="h-4 w-32 rounded-lg bg-slate-800 dark:bg-slate-200" />
                                    </div>
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Brain size={20} /></div>
                                </div>
                                <div className="space-y-4">
                                    <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/60 dark:bg-blue-950/40">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">A</div>
                                        <div className="h-2 w-32 rounded-full bg-blue-200 dark:bg-blue-500/30" />
                                    </div>
                                    <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 opacity-70 dark:border-slate-800 dark:bg-slate-950/60">
                                        <div className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-600" />
                                        <div className="h-2 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
                                    </div>
                                    <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 opacity-70 dark:border-slate-800 dark:bg-slate-950/60">
                                        <div className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-600" />
                                        <div className="h-2 w-40 rounded-full bg-slate-200 dark:bg-slate-700" />
                                    </div>
                                </div>
                                <div className="absolute -right-6 top-20 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-pop dark:border-slate-700 dark:bg-slate-900">
                                    <CheckCircle className="text-emerald-500" size={24} aria-hidden="true" />
                                    <div>
                                        <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">正确率</div>
                                        <div className="font-bold text-emerald-600 dark:text-emerald-400">+15%</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="order-1 lg:order-2">
                            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Layers size={24} /></div>
                            <h3 className="mb-4 text-3xl font-bold tracking-[-0.01em] text-slate-950 sm:text-4xl dark:text-slate-50">沉浸式刷题体验</h3>
                            <p className="mb-6 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                                告别繁杂的界面干扰。我们精心设计的刷题界面，让你专注于题目本身。
                                支持键盘快捷键操作，配合流畅的动效反馈，让刷题变成一种享受。
                            </p>
                            <ul className="space-y-3">
                                {[
                                    '支持单选、多选、判断多种题型',
                                    '实时反馈正误，即时解析',
                                    '自动记录做题进度，随时中断继续'
                                ].map((item, i) => (
                                    <li key={i} className="flex items-center gap-3 font-medium text-slate-700 dark:text-slate-200">
                                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
                                            <CheckCircle size={14} aria-hidden="true" />
                                        </div>
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    <div className="qbank-reveal grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
                        <div>
                            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"><BookOpen size={24} /></div>
                            <h3 className="mb-4 text-3xl font-bold tracking-[-0.01em] text-slate-950 sm:text-4xl dark:text-slate-50">自动错题收录</h3>
                            <p className="mb-6 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                                所有的错误都是宝贵的财富。系统会自动将你的错题收录进“错题本”。
                                你可以随时回顾这些薄弱环节，针对性地进行复习，消灭盲点。
                            </p>
                            <div className="flex gap-4">
                                <div className="flex-1 rounded-card border border-slate-200/90 bg-white p-4 text-center shadow-card dark:border-slate-800 dark:bg-slate-900">
                                    <div className="mb-1 text-2xl font-bold text-rose-500">自动</div>
                                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">收录错题</div>
                                </div>
                                <div className="flex-1 rounded-card border border-slate-200/90 bg-white p-4 text-center shadow-card dark:border-slate-800 dark:bg-slate-900">
                                    <div className="mb-1 text-2xl font-bold text-amber-500">专项</div>
                                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">强化训练</div>
                                </div>
                            </div>
                        </div>
                        <div className="relative">
                            <div aria-hidden="true" className="absolute inset-8 rounded-full bg-rose-400/15 blur-3xl dark:bg-rose-500/10" />
                            <div className="relative rounded-[2.5rem] border border-slate-200/80 bg-white p-8 shadow-pop dark:border-slate-700/80 dark:bg-slate-900">
                                <div className="space-y-4">
                                    {[1, 2, 3].map((i) => (
                                        <div key={i} className={'flex items-center gap-4 rounded-2xl border p-4 ' + (i === 1 ? 'border-slate-200 bg-white shadow-card dark:border-slate-600 dark:bg-slate-800' : 'border-transparent bg-slate-50 opacity-70 dark:bg-slate-800/60')}>
                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                                                <AlertTriangle size={18} aria-hidden="true" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="mb-2 h-2 w-20 rounded-full bg-slate-200 dark:bg-slate-600" />
                                                <div className="h-2 w-32 rounded-full bg-slate-100 dark:bg-slate-700" />
                                            </div>
                                            <div className="text-xs font-bold text-rose-500">
                                                {i === 1 ? '待复习' : '已掌握'}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="absolute -left-4 bottom-10 flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-white shadow-lg dark:bg-slate-200 dark:text-slate-900">
                                    <Clock size={16} aria-hidden="true" />
                                    <span className="text-xs font-bold">复习提醒</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* --- 用户评价 --- */}
                <section id="reviews" className="app-container scroll-mt-24 pb-20">
                    <h2 className="qbank-reveal mb-10 text-center text-3xl font-bold tracking-[-0.01em] text-slate-950 dark:text-slate-50">听听同学们怎么说</h2>
                    <div className="qbank-reveal-stagger qbank-reveal grid gap-4 md:grid-cols-3 md:gap-5">
                        <ReviewCard name="张同学" text="界面真的太好看了，完全不像是一个刷题软件，像是在用一个高端的 App。错题本功能帮了大忙！" avatar={1} />
                        <ReviewCard name="李同学" text="之前一直担心这门课会挂，用了 HFUT CXCY Pro 刷了一周，考试的时候发现好多原题，稳过！" avatar={5} />
                        <ReviewCard name="王同学" text="搜索功能很强大，复习的时候遇到不懂的概念直接搜题，解析也很详细。强烈推荐给学弟学妹。" avatar={3} />
                    </div>
                </section>

                {/* --- 行动号召 --- */}
                <section className="app-container pb-20">
                    <div className="qbank-reveal relative overflow-hidden rounded-card bg-blue-600 px-6 py-12 text-center text-white shadow-pop sm:px-12 md:py-20">
                        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-[400px] w-[400px] rounded-full bg-white/10 blur-3xl" />
                        <div className="relative z-10">
                            <h2 className="mb-6 text-3xl font-bold sm:text-5xl">准备好开始逆袭了吗？</h2>
                            <p className="mx-auto mb-10 max-w-2xl text-base text-blue-50 sm:text-xl">
                                无需下载 App，打开浏览器即可开始使用。加入 HFUT CXCY Pro，让创新创业课程不再是负担。
                            </p>
                            <Button variant="secondary" size="lg" className="bg-white text-blue-700 hover:bg-blue-50" onClick={goRegister}>
                                免费注册账号<ChevronRight size={20} aria-hidden="true" />
                            </Button>
                            <p className="mt-6 text-sm text-blue-100">* 支持 PC、平板、手机全平台访问</p>
                        </div>
                    </div>
                </section>
                </div>
            </main>
            {/* 页脚与其它页面保持一致，统一由 SiteFooter 的默认内容渲染。 */}
            <SiteFooter />
        </AppShell>
    );
};

// --- 子组件 ---

const FEATURE_TONES = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300',
};

const FeatureCard = ({ icon, color, title, desc }) => {
    const IconComponent = icon;
    return (
        <div className="rounded-card border border-slate-200/90 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className={'mb-5 flex h-12 w-12 items-center justify-center rounded-2xl ' + FEATURE_TONES[color]}>
                <IconComponent size={24} aria-hidden="true" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-slate-950 dark:text-slate-50">{title}</h3>
            <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">{desc}</p>
        </div>
    );
};

const ReviewCard = ({ name, text, avatar }) => (
    <div className="rounded-card border border-slate-200/90 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex gap-1 text-amber-400" aria-label="五星评价">
            {[1, 2, 3, 4, 5].map(i => <Star key={i} size={16} fill="currentColor" aria-hidden="true" />)}
        </div>
        <p className="mb-6 leading-relaxed text-slate-700 italic dark:text-slate-300">"{text}"</p>
        <div className="flex items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${avatar}`} alt={name} />
            </div>
            <div className="text-sm font-bold text-slate-950 dark:text-slate-50">{name}</div>
        </div>
    </div>
);

export default LandingPage;
