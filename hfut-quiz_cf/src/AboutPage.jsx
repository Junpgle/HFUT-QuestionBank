import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Brain,
  Code2,
  ExternalLink,
  Github,
  Heart,
  Layers3,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CURRENT_APP_VERSION } from './config/quizConfig';

const projectLinks = [
  { label: 'GitHub 仓库', href: 'https://github.com/Junpgle/HFUT-QuestionBank' },
  { label: '使用指南', href: 'https://github.com/Junpgle/HFUT-QuestionBank/blob/main/docs/usage.md' },
  { label: '更新日志', href: 'https://github.com/Junpgle/HFUT-QuestionBank/blob/main/hfut-quiz_cf/CHANGELOG.md' },
];

const features = [
  {
    icon: Brain,
    title: '智能记忆学习',
    description: '结合考试日期、主动回忆与间隔复习安排学习节奏，让新题学习、失败巩固和阶段复习形成连续流程。',
    tone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
  },
  {
    icon: BookOpen,
    title: '多模式题目练习',
    description: '支持刷题、背题、错题与收藏等学习方式，覆盖选择、判断、填空和简答等常见题型。',
    tone: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  },
  {
    icon: Layers3,
    title: '开放题库与自定义导入',
    description: '提供课程题库广场，也支持导入个人题库；通过 Qbank Collector 可整理学习通与雨课堂自测题目。',
    tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  {
    icon: ShieldCheck,
    title: '本地优先与可选同步',
    description: '支持本地学习；登录后可按需启用云同步，在不同设备间延续学习进度。',
    tone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
];

const contributors = [
  {
    displayName: 'newma',
    handle: 'newma-wcis',
    contribution: '《抽象艺术学》',
    description: '提供《抽象艺术学》社区题库的原始内容，题库中保留其公开署名 newma。',
    sources: [
      { label: '查看题库', href: 'https://github.com/Junpgle/HFUT-QuestionBank/blob/main/hfut-quiz_cf/public/community-77c180942b2e45c29e217715a133685e.json' },
    ],
  },
  {
    displayName: 'gforoosge',
    handle: 'gforoosge',
    contribution: '《走进汉字文化》《社会学与中国社会》',
    description: '提供刷题小站来源的两门题库内容；《就业指导》为 Excel 导入资料，不归入该作者名下。',
    sources: [
      { label: 'banks-hfut', href: 'https://github.com/course-quiz-lab/banks-hfut' },
      { label: 'banks-universe', href: 'https://github.com/course-quiz-lab/banks-universe' },
    ],
  },
  {
    displayName: 'SaltGardenia',
    handle: 'SaltGardenia',
    contribution: '六门智慧马院题库',
    description: '提供来自 HFUT-CS-Online 的题库内容：思想道德与法治、马克思主义基本原理、中国近现代史纲要、习近平新时代中国特色社会主义思想概论、形势与政策、中华民族共同体概论。',
    sources: [
      { label: 'HFUT-CS-Online 题库源文件', href: 'https://github.com/SaltGardenia/HFUT-CS-Online/tree/4928fa6a0c2eb95a40123cb068c05fdc897bb33f/src/content/quizbank/banks' },
    ],
  },
];

function SectionHeading({ eyebrow, title, description, id }) {
  return (
    <div className="mb-6 sm:mb-8">
      <p className="text-[11px] font-bold tracking-[0.18em] text-blue-600 dark:text-blue-400">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">{title}</h2>
      {description && <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500 dark:text-slate-400">{description}</p>}
    </div>
  );
}

export default function AboutPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 right-[-8rem] h-96 w-96 rounded-full bg-blue-200/40 blur-3xl dark:bg-blue-900/20" />
        <div className="absolute top-[38rem] left-[-10rem] h-96 w-96 rounded-full bg-violet-200/30 blur-3xl dark:bg-violet-900/10" />
      </div>

      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-slate-50/85 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a href="#/" className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-white hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-blue-400">
            <ArrowLeft size={17} aria-hidden="true" />
            返回 Qbank
          </a>
          <span className="text-[11px] font-bold tracking-[0.2em] text-slate-400 dark:text-slate-500">ABOUT QBANK</span>
        </div>
      </header>

      <div className="relative mx-auto w-full max-w-6xl space-y-12 px-4 py-7 sm:space-y-16 sm:px-6 sm:py-12">
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-700 px-6 py-9 text-white shadow-xl shadow-blue-950/10 sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[36px] border-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-28 right-28 h-72 w-72 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
          <div className="relative max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-50">
              <Sparkles size={14} aria-hidden="true" />
              合工大综合刷题系统
              <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">v{CURRENT_APP_VERSION}</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">关于 Qbank</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-50/90 sm:text-base sm:leading-8">
              Qbank 是面向合肥工业大学课程学习场景的在线刷题与智能记忆学习工具，帮助同学整理题库、安排复习，并把每一次练习沉淀为可持续的学习记录。
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="https://github.com/Junpgle/HFUT-QuestionBank" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-700 shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-700">
                <Github size={17} aria-hidden="true" />
                GitHub 开源仓库
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
              <button type="button" onClick={() => document.getElementById('contributors')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <Heart size={16} aria-hidden="true" />
                致谢贡献者
              </button>
            </div>
          </div>
        </section>

        <section aria-labelledby="about-project-heading">
          <SectionHeading
            id="about-project-heading"
            eyebrow="THE PROJECT"
            title="一个围绕真实复习过程构建的工具"
            description="从题目整理、主动回忆到间隔复习，Qbank 希望让复习流程更清楚，也让个人学习数据始终由使用者掌握。"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {features.map(({ icon: Icon, title, description, tone }) => (
              <article key={title} className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/85">
                <div className={"mb-4 flex h-11 w-11 items-center justify-center rounded-xl " + tone}>
                  <Icon size={21} aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-500 dark:text-slate-400">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-blue-100 bg-blue-50/70 p-5 sm:p-7 dark:border-blue-900/50 dark:bg-blue-950/20" aria-labelledby="answer-principle-heading">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
              <ShieldCheck size={22} aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-[0.18em] text-blue-700 dark:text-blue-300">OUR PRINCIPLE</p>
              <h2 id="answer-principle-heading" className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">尊重原题库答案，解析服务于考试复习</h2>
              <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
                题库的首要用途是帮助同学准备对应课程和试卷的考试。AI 解析围绕原题库答案展开，不擅自重判或替换原答案；如需知识辨析，再单独核查与说明。
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="maintainer-heading">
          <SectionHeading id="maintainer-heading" eyebrow="MAINTAINER" title="项目维护" description="Qbank 的应用开发、功能集成与持续维护由项目维护者负责。" />
          <article className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-800 dark:bg-slate-900/85">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-slate-700">
                <Code2 size={25} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">Junpgle</h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">项目发起者 · 开发者 · 维护者</p>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">个人非官方开源学习工具，与合肥工业大学无隶属关系</p>
              </div>
            </div>
            <a href="https://github.com/Junpgle" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-blue-200 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-400">
              <Github size={16} aria-hidden="true" />
              GitHub 主页
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          </article>
        </section>

        <section id="contributors" className="scroll-mt-24" aria-labelledby="contributors-heading">
          <SectionHeading
            id="contributors-heading"
            eyebrow="WITH THANKS"
            title="题库来源贡献者"
            description="感谢他们分享原始题库内容，让更多同学能够在 Qbank 中找到可用的学习资料。点击账号可访问贡献者主页。"
          />
          <div className="grid gap-4 lg:grid-cols-3">
            {contributors.map((contributor) => (
              <article key={contributor.handle} className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/85">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
                    <Github size={22} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-slate-100">{contributor.displayName}</h3>
                    <a href={'https://github.com/' + contributor.handle} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                      @{contributor.handle}
                      <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                </div>
                <div className="mt-5">
                  <span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">题库来源贡献</span>
                  <h4 className="mt-3 text-sm font-bold leading-6 text-slate-800 dark:text-slate-100">{contributor.contribution}</h4>
                  <p className="mt-2 text-sm leading-7 text-slate-500 dark:text-slate-400">{contributor.description}</p>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  {contributor.sources.map((source) => (
                    <a key={source.href} href={source.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-blue-950/40 dark:hover:text-blue-300">
                      {source.label}
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs leading-6 text-slate-400 dark:text-slate-500">
            署名仅说明原始题库来源，不代表上述作者参与 Qbank 后续代码开发、格式转换、AI 解析或答案维护。完整来源与署名范围见
            {' '}<a href="https://github.com/Junpgle/HFUT-QuestionBank/blob/main/CONTRIBUTORS.md" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">贡献者说明</a>。
          </p>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900/85">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300">
              <Heart size={19} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-slate-900 dark:text-slate-100">也感谢每一位参与者</h2>
              <p className="mt-1 text-sm leading-7 text-slate-500 dark:text-slate-400">
                感谢所有社区题库投稿者、校对者、问题反馈者，以及认真使用 Qbank 的同学。每一次分享和反馈，都在帮助这个项目变得更好。
              </p>
            </div>
          </div>
        </section>

        <footer className="border-t border-slate-200/80 pb-5 pt-6 dark:border-slate-800">
          <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
            <div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Qbank · 合工大综合刷题系统</p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">独立维护的非官方开源学习工具 · v{CURRENT_APP_VERSION}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              {projectLinks.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline dark:hover:text-blue-400">{link.label}<ExternalLink size={11} aria-hidden="true" /></a>)}
              <a href="#/privacy" className="hover:text-blue-600 hover:underline dark:hover:text-blue-400">隐私政策</a>
              <a href="#/terms" className="hover:text-blue-600 hover:underline dark:hover:text-blue-400">服务条款</a>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
