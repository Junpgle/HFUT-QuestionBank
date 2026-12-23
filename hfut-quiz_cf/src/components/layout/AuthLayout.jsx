import { useLayoutEffect, useRef } from 'react';
import { BookOpen, Brain, Cloud, ShieldCheck } from 'lucide-react';
import { AppShell } from './AppShell';
import { PageNav } from './AppLayout.jsx';
import { SPRING_POP, runAnime, useAnimeStaggerEntrance } from '../../utils/animeMotion.js';

const features = [
  { icon: BookOpen, title: '题库与练习', description: '按自己的节奏刷题，整理错题与知识点。' },
  { icon: Brain, title: '智能学习', description: '合理安排学习与复习，集中攻克薄弱题目。' },
  { icon: Cloud, title: '跨设备学习', description: '启用云同步后，可在不同设备上继续学习。' },
];

// 桌面双栏、窄屏单栏；内容始终参与正常文档流，避免短屏时截断表单。
export function AuthLayout({ title, description, icon: Icon, children, wideForm = false, footerAccount = true, progress, onHome, back }) {
  const asideListRef = useAnimeStaggerEntrance([], { selector: ':scope > li', y: 18, scale: 0.95, staggerMs: 55, maxItems: 6, skipDuringVt: true });
  const headerRef = useAnimeStaggerEntrance([], { selector: '[data-anime-auth-head]', y: 18, scale: 0.95, staggerMs: 50, maxItems: 6, skipDuringVt: true });
  const iconBadgeRef = useRef(null);
  useLayoutEffect(() => {
    if (!iconBadgeRef.current) return undefined;
    return runAnime(iconBadgeRef.current, { rotate: [-10, 0], scale: [0.78, 1], opacity: [0, 1], ease: SPRING_POP() });
  }, []);
  return (
    <AppShell>
      <PageNav footerAccount={footerAccount} onHome={onHome} back={back} />
      <main className="flex min-w-0 flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div data-qbank-login-card className="mx-auto grid w-full max-w-md min-w-0 overflow-hidden rounded-card border border-slate-200/90 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg lg:max-w-[1060px] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          <aside className="relative hidden min-w-0 flex-col justify-between gap-10 overflow-hidden border-r border-blue-100 bg-gradient-to-br from-blue-50 via-white to-slate-50 p-10 dark:border-slate-800 dark:from-slate-800 dark:via-slate-900 dark:to-blue-950/40 lg:flex xl:p-12">
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
            <div className="relative">
              <div className="mb-8 flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm"><Brain size={26} aria-hidden="true" /></div>
                <div><p className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">Qbank</p><p className="text-xs text-slate-500 dark:text-slate-400">HFUT 刷题系统</p></div>
              </div>
              <h2 className="text-[1.75rem] font-bold leading-tight tracking-tight text-slate-950 dark:text-white">让每一次练习，<br />都更接近目标。</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">从日常练习到考前复习，把学习进度与知识积累留在自己的账号里。</p>
              <ul ref={asideListRef} className="mt-8 space-y-5">
                {features.map(({ icon: FeatureIcon, title: featureTitle, description: featureDescription }) => (
                  <li key={featureTitle} className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400"><FeatureIcon size={19} aria-hidden="true" /></span>
                    <div className="min-w-0"><p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{featureTitle}</p><p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{featureDescription}</p></div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative flex items-center gap-2 border-t border-slate-200/80 pt-5 text-xs leading-relaxed text-slate-500 dark:border-slate-700 dark:text-slate-400"><ShieldCheck size={16} className="shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" /> 云同步由你选择，账号与数据可自行管理。</div>
          </aside>

          <section className="flex min-w-0 flex-col justify-center p-5 sm:p-8 lg:p-10 xl:p-12">
            <div className={'mx-auto w-full min-w-0 ' + (wideForm ? 'max-w-xl' : 'max-w-md')}>
              <header ref={headerRef} className="mb-6 text-center lg:text-left">
                <div ref={iconBadgeRef} data-anime-auth-head className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 lg:mx-0">
                  <Icon size={27} aria-hidden="true" />
                </div>
                <p data-anime-auth-head className="mb-1 text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-400 lg:hidden">Qbank · HFUT 刷题系统</p>
                <h1 data-anime-auth-head className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-3xl">{title}</h1>
                {description && <div data-anime-auth-head className="mt-2 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-400">{description}</div>}
              </header>
              {progress}
              {children}
            </div>
          </section>
        </div>
      </main>
    </AppShell>
  );
}

export function AuthSteps({ steps, current }) {
  return (
    <ol aria-label="操作进度" className="mb-6 flex items-start gap-2">
      {steps.map((label, index) => {
        const number = index + 1;
        const active = number === current;
        const completed = number < current;
        return (
          <li key={label} aria-current={active ? 'step' : undefined} className="min-w-0 flex-1">
            <div className={'mb-2 h-1 rounded-full ' + (active || completed ? 'bg-blue-600 dark:bg-blue-500' : 'bg-slate-200 dark:bg-slate-700')} />
            <span className={'block text-xs leading-snug ' + (active ? 'font-semibold text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400')}>{number}. {label}{completed ? ' ✓' : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}
