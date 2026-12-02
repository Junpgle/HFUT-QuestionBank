import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock3,
  Code2,
  Database,
  ExternalLink,
  Github,
  Heart,
  Layers3,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from './api';
import { CURRENT_APP_VERSION } from './config/quizConfig';
import { COMMUNITY_BANKS } from './utils/communityBanks';
import { groupCommunityContributors, summarizeCommunityBanks } from './utils/communityContributors';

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

const allCommunityContributors = groupCommunityContributors(COMMUNITY_BANKS);
const communityContributors = allCommunityContributors.filter(item => item.displayName.toLocaleLowerCase() !== 'junpgle');
const maintainerCommunityContribution = allCommunityContributors.find(item => item.displayName.toLocaleLowerCase() === 'junpgle');
const communitySummary = summarizeCommunityBanks(COMMUNITY_BANKS);

const communityProfileUrls = {
  newma: 'https://github.com/newma-wcis',
};

const upstreamSourceAuthors = [
  {
    displayName: 'gforoosge',
    profileUrl: 'https://github.com/gforoosge',
    role: '刷题小站上游题库作者',
    description: '《走进汉字文化》《社会学与中国社会》的基础题库来自刷题小站。后续增量资料与整理、解析维护另行署名。',
    sources: [
      { label: 'banks-hfut', href: 'https://github.com/course-quiz-lab/banks-hfut' },
      { label: 'banks-universe', href: 'https://github.com/course-quiz-lab/banks-universe' },
    ],
  },
  {
    displayName: 'lurunfan',
    profileUrl: 'https://github.com/lurunfan',
    role: '走进汉字文化题库资料贡献者',
    description: '提供 277 道章节与自测整理题及 435 条去年自测记录，帮助补充题库及核对争议答案。',
    sources: [{ label: '题库增量合并 PR #90', href: 'https://github.com/Junpgle/HFUT-QuestionBank/pull/90' }],
  },
  {
    displayName: 'SaltGardenia',
    profileUrl: 'https://github.com/SaltGardenia',
    role: 'HFUT-CS-Online 上游题库作者与维护者',
    description: '提供六门智慧马院题库，共 2,931 题。Qbank 保留来源署名，并独立负责格式转换、AI 辅助解析与后续维护。',
    sources: [
      { label: 'HFUT-CS-Online 题库源文件', href: 'https://github.com/SaltGardenia/HFUT-CS-Online/tree/4928fa6a0c2eb95a40123cb068c05fdc897bb33f/src/content/quizbank/banks' },
    ],
  },
];

const RESOURCE_LEVELS = [
  {
    level: 0,
    label: '正常运行',
    threshold: '低于 80%',
    effect: '所有功能正常提供，不触发资源保护。',
    tone: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/20',
    marker: 'bg-emerald-500',
  },
  {
    level: 1,
    label: '资源预警',
    threshold: '达到 80%',
    effect: '暂停访问量、在线人数、排行榜、心跳及非必要统计接口；刷题、智能学习与云同步继续。',
    tone: 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/20',
    marker: 'bg-amber-500',
  },
  {
    level: 2,
    label: '云同步暂停',
    threshold: '达到 85%',
    effect: '暂停普通进度、智能学习、学习时长等云同步；本地学习与在线题库继续开放。',
    tone: 'border-orange-200 bg-orange-50/70 dark:border-orange-900/60 dark:bg-orange-950/20',
    marker: 'bg-orange-500',
  },
  {
    level: 3,
    label: '非核心服务暂停',
    threshold: '达到 90%',
    effect: '暂停题库投稿与题目勘误；本地刷题、智能学习及已有题库继续可用。',
    tone: 'border-orange-300 bg-orange-50 dark:border-orange-900 dark:bg-orange-950/30',
    marker: 'bg-orange-600',
  },
  {
    level: 4,
    label: '核心保护模式',
    threshold: '达到 95%',
    effect: '限制其他非核心后端 API；登录、注册、邮箱验证、密码找回及账号权利接口保留。本地题库、普通刷题和智能学习仍可使用，云同步暂停。',
    tone: 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/20',
    marker: 'bg-rose-500',
  },
];

const RESOURCE_METRICS = [
  {
    key: 'workersRequests',
    label: 'Workers 请求',
    description: 'Cloudflare 账户当日请求次数',
    unit: '次',
  },
  {
    key: 'd1RowsRead',
    label: 'D1 行读取',
    description: '数据库查询读取的行数',
    unit: '行',
  },
  {
    key: 'd1RowsWritten',
    label: 'D1 行写入',
    description: '数据库写入的行数',
    unit: '行',
  },
];

function communityBankUrl(file) {
  return 'https://github.com/Junpgle/HFUT-QuestionBank/blob/main/hfut-quiz_cf/public/' + encodeURIComponent(file).replace(/%2F/g, '/');
}

function formatCount(value) {
  return Number(value || 0).toLocaleString('zh-CN');
}

function formatPercent(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(1) + '%' : '—';
}

function formatBeijingTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

function SectionHeading({ eyebrow, title, description, id }) {
  return (
    <div className="mb-6 sm:mb-8">
      <p className="text-[11px] font-bold tracking-[0.18em] text-blue-600 dark:text-blue-400">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">{title}</h2>
      {description && <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500 dark:text-slate-400">{description}</p>}
    </div>
  );
}

function ResourceStatusSection() {
  const [resourceStatus, setResourceStatus] = useState(null);
  const [resourceLoading, setResourceLoading] = useState(true);
  const [resourceError, setResourceError] = useState(false);

  const refreshResourceStatus = useCallback(async () => {
    setResourceLoading(true);
    setResourceError(false);
    try {
      const data = await api.request('/resource-status', 'GET', null, { skipAuth: true, cache: 'no-store' });
      if (!data?.success || !Number.isFinite(Number(data.level))) throw new Error('资源状态响应无效');
      setResourceStatus(data);
    } catch {
      setResourceError(true);
    } finally {
      setResourceLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshResourceStatus();
  }, [refreshResourceStatus]);

  const level = Math.max(0, Math.min(4, Number(resourceStatus?.level) || 0));
  const currentLevel = RESOURCE_LEVELS[level];
  const nextLevel = RESOURCE_LEVELS.find(item => item.level > level);
  const metrics = resourceStatus?.metrics && typeof resourceStatus.metrics === 'object' ? resourceStatus.metrics : null;
  const monitorReady = resourceStatus?.monitorReady === true;
  const hasMetrics = monitorReady && !!metrics;
  const riskPercent = metrics ? Number(metrics.riskRatio) * 100 : NaN;
  const actualPercent = metrics ? Number(metrics.actualRatio) * 100 : NaN;
  const levelTone = !monitorReady || resourceStatus?.stale
    ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
    : level === 0
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
      : level >= 4
        ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
        : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200';

  return (
    <section aria-labelledby="resource-status-heading">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          id="resource-status-heading"
          eyebrow="BACKEND HEALTH"
          title="后端资源状态"
          description="展示 Cloudflare 账户当日资源用量、当前保护等级，以及触发不同等级后会暂停哪些服务。"
        />
        <button
          type="button"
          onClick={refreshResourceStatus}
          disabled={resourceLoading}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-blue-200 hover:text-blue-600 disabled:cursor-wait disabled:opacity-60 sm:mb-8 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-400"
        >
          <RefreshCw size={15} className={resourceLoading ? 'animate-spin' : ''} aria-hidden="true" />
          重新读取
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-sm dark:border-slate-800 dark:bg-slate-900/85">
        <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-[0.16em] text-slate-400 dark:text-slate-500">CURRENT PROTECTION LEVEL</span>
              {resourceLoading && <span className="text-xs text-slate-400">读取中</span>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className={'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-extrabold ' + levelTone}>
                <span className="font-mono">L{level}</span>
                {monitorReady ? currentLevel.label : resourceStatus ? '监控未就绪 · ' + currentLevel.label : '状态未知'}
              </span>
              {resourceStatus?.stale && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <AlertTriangle size={14} aria-hidden="true" />
                  数据已过期，已启用保守保护
                </span>
              )}
            </div>

            {resourceError && !resourceStatus ? (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm leading-6 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                暂时无法读取后端监控状态。这里不会把监控不可用误显示成 0% 或正常运行。
              </p>
            ) : resourceError ? (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm leading-6 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                本次重新读取失败，以下显示的是上一次成功读取的监控快照。
              </p>
            ) : !monitorReady ? (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm leading-6 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                监控数据暂不可用，当前等级按后端保守保护状态展示；恢复可信监控后才会显示具体用量。
              </p>
            ) : resourceStatus?.stale ? (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm leading-6 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                最近一次监测已超过允许间隔。为避免监控失联时继续消耗资源，后端至少按 L2「云同步暂停」保护。
              </p>
            ) : (
              <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
                {level === 0
                  ? '当前处于 L0，尚未触发任何资源保护措施，云同步、题库投稿和其他服务均按正常策略运行。'
                  : '当前已进入 L' + level + '「' + currentLevel.label + '」。' + currentLevel.effect}
              </p>
            )}

            {hasMetrics && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">实际最高占用</p>
                  <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">{formatPercent(actualPercent)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">当前速度预测风险</p>
                  <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">{formatPercent(riskPercent)}</p>
                </div>
              </div>
            )}

            <div className="mt-5 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <p className="flex items-center gap-2">
                <Clock3 size={14} aria-hidden="true" />
                最近监测：{formatBeijingTime(resourceStatus?.lastCheckedAt)}（北京时间）
              </p>
              <p className="flex items-center gap-2">
                <RefreshCw size={14} aria-hidden="true" />
                统计周期重置：{formatBeijingTime(resourceStatus?.resetAt)}（北京时间）
              </p>
              {nextLevel && hasMetrics && (
                <p className="flex items-center gap-2">
                  <Activity size={14} aria-hidden="true" />
                  下一档保护：L{nextLevel.level} · {nextLevel.threshold}；当前风险值 {formatPercent(riskPercent)}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <div className="mb-4 flex items-center gap-2">
              <Database size={17} className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">今日资源用量</h3>
            </div>
            {hasMetrics ? (
              <div className="space-y-5">
                {RESOURCE_METRICS.map(item => {
                  const used = Math.max(0, Number(metrics[item.key]) || 0);
                  const limit = Math.max(0, Number(metrics.limits?.[item.key]) || 0);
                  const rawPercent = Number(metrics.percentages?.[item.key]);
                  const percent = Number.isFinite(rawPercent) ? rawPercent : (limit > 0 ? used / limit * 100 : 0);
                  const width = Math.min(100, Math.max(0, percent));
                  return (
                    <div key={item.key}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.label}</p>
                          <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{item.description}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-100">{formatPercent(percent)}</p>
                          <p className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500">{formatCount(used)} / {formatCount(limit)} {item.unit}</p>
                        </div>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" aria-label={item.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, percent))}>
                        <div className="h-full rounded-full bg-blue-500 transition-[width] duration-500 dark:bg-blue-400" style={{ width: width + '%' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 text-center dark:border-slate-700">
                <Database size={24} className="text-slate-300 dark:text-slate-600" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">暂无可信用量数据</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">监控恢复后会在下一个定时采样周期更新，不会用估算的 0% 冒充真实用量。</p>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/80 px-5 py-4 text-xs leading-6 text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 sm:px-7">
          <p>监控范围：Cloudflare 账户级当日 Workers 请求、D1 行读取和 D1 行写入；同一账户下其他 Worker / D1 资源也可能计入。保护等级取三项资源中最高的实际占用或按当前速度预测的风险值。</p>
          <p>各项分母是 Qbank 自动保护策略设定的日预算，不是 Cloudflare 全产品账单总览；KV 存储与读写等指标尚未纳入当前分级计算。</p>
          <p>监控频率：北京时间 08:00–24:00 每 15 分钟一次，00:00–08:00 每小时一次。手动「重新读取」只读取最近一次监测快照，不会额外触发 Analytics 统计。</p>
          <p>保护等级按当日已达到的最高等级保持，不会因短时用量回落立即解除；新统计周期开始后重新评估。</p>
        </div>
      </div>

      <div className="mt-5">
        <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">资源保护等级与影响</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {RESOURCE_LEVELS.map(item => {
            const active = !!resourceStatus && level === item.level && (monitorReady || level > 0);
            return (
              <article key={item.level} className={'rounded-2xl border p-3.5 transition-colors ' + (active ? item.tone + ' ring-1 ring-current/10' : 'border-slate-200/80 bg-white/70 dark:border-slate-800 dark:bg-slate-900/60')}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-extrabold text-slate-800 dark:text-slate-100">
                    <span className={'h-2.5 w-2.5 rounded-full ' + item.marker} />
                    L{item.level} · {item.label}
                  </span>
                  {active && <CheckCircle2 size={15} className="shrink-0 text-current" aria-label="当前等级" />}
                </div>
                <p className="mt-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{item.threshold}</p>
                <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-300">{item.effect}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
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
              <button type="button" onClick={() => document.getElementById('resource-status')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <Activity size={16} aria-hidden="true" />
                运行状态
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
                <div className={'mb-4 flex h-11 w-11 items-center justify-center rounded-xl ' + tone}>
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
                {maintainerCommunityContribution && (
                  <p className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                    同时以公开署名贡献社区题库 {maintainerCommunityContribution.banks.length} 套 · {formatCount(maintainerCommunityContribution.questionCount)} 题
                  </p>
                )}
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
            eyebrow="COMMUNITY"
            title="社区题库贡献者"
            description="以下署名来自已审核收录的社区题库注册表。相同署名的多套题库合并展示；自定义昵称不会被擅自当作 GitHub 用户名。"
          />
          <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-900/70">
              <p className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">{communitySummary.bankCount}</p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">套已收录题库</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-900/70">
              <p className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">{formatCount(communitySummary.questionCount)}</p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">道社区题目</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-900/70">
              <p className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">{communityContributors.length}</p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">位其他公开署名者</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {communityContributors.map(contributor => {
              const profileUrl = communityProfileUrls[contributor.displayName];
              return (
                <article key={contributor.displayName} className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/85">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                      <Users size={20} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-slate-900 dark:text-slate-100">{contributor.displayName}</h3>
                      {profileUrl ? (
                        <a href={profileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                          GitHub 主页 <ExternalLink size={11} aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">社区公开署名</span>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">{contributor.banks.length} 套题库</span>
                    <span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">{formatCount(contributor.questionCount)} 题</span>
                  </div>
                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {contributor.banks.map(bank => (
                      <a key={bank.id} href={communityBankUrl(bank.file)} target="_blank" rel="noopener noreferrer" className="flex items-start justify-between gap-3 rounded-lg px-2 py-2 text-xs transition-colors hover:bg-blue-50 dark:hover:bg-blue-950/30">
                        <span className="min-w-0 font-medium leading-5 text-slate-700 dark:text-slate-200">{bank.name}</span>
                        <span className="shrink-0 whitespace-nowrap tabular-nums text-slate-400">{formatCount(bank.questionCount)} 题</span>
                      </a>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="upstream-heading">
          <SectionHeading
            id="upstream-heading"
            eyebrow="UPSTREAM SOURCES"
            title="上游题库来源作者"
            description="感谢上游作者开放或分享原始题库内容。这里记录的是原始内容来源，不代表其参与 Qbank 的后续开发、格式转换或 AI 解析。"
          />
          <div className="grid gap-3 md:grid-cols-2">
            {upstreamSourceAuthors.map(author => (
              <article key={author.displayName} className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/85">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-slate-700">
                    <Github size={20} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{author.displayName}</h3>
                    <a href={author.profileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                      {author.role} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-7 text-slate-500 dark:text-slate-400">{author.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {author.sources.map(source => (
                    <a key={source.href} href={source.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-blue-950/40 dark:hover:text-blue-300">
                      {source.label} <ArrowUpRight size={12} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs leading-6 text-slate-400 dark:text-slate-500">
            完整来源、许可与署名范围见
            {' '}<a href="https://github.com/Junpgle/HFUT-QuestionBank/blob/main/CONTRIBUTORS.md" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">贡献者说明</a>。
          </p>
        </section>

        <div id="resource-status" className="scroll-mt-24">
          <ResourceStatusSection />
        </div>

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
              {projectLinks.map(link => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline dark:hover:text-blue-400">{link.label}<ExternalLink size={11} aria-hidden="true" /></a>)}
              <a href="#/privacy" className="hover:text-blue-600 hover:underline dark:hover:text-blue-400">隐私政策</a>
              <a href="#/terms" className="hover:text-blue-600 hover:underline dark:hover:text-blue-400">服务条款</a>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
