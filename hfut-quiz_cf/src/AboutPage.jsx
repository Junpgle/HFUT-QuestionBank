import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock3,
  Code2,
  Coffee,
  Database,
  ExternalLink,
  ChevronDown,
  Heart,
  Layers3,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from './api';
import { CURRENT_APP_VERSION } from './config/quizConfig';
import { GithubIcon } from './components/ui/GithubIcon.jsx';
import { AppShell } from './components/layout/AppShell';
import { useDonation } from './components/DonationModal.jsx';
import { useFeedback } from './components/FeedbackContext.js';
import { buttonClasses } from './components/ui/styles.js';
import { COMMUNITY_BANKS } from './utils/communityBanks';
import { groupCommunityContributors, summarizeCommunityBanks } from './utils/communityContributors';

const features = [
  {
    icon: Brain,
    title: '智能学习',
    description: '根据考试日期制定每日学习计划，通过主动回忆、间隔复习与考前突击，把精力用在尚未掌握的题目上。',
    tone: 'bg-blue-600 text-white',
    detail: ['考试计划', '间隔复习', '无限突击'],
  },
  {
    icon: BookOpen,
    title: '自在练习',
    description: '顺序练习、背题、错题攻坚与题库搜索，按自己的节奏复习。',
    tone: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    detail: ['多模式练习', 'AI 解析'],
  },
  {
    icon: Layers3,
    title: '开放题库',
    description: '在题库广场发现公开题库，也可导入、投稿或通过邀请码分享私有题库。',
    tone: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    detail: ['题库广场', '自定义导入', '私有题库'],
  },
  {
    icon: ShieldCheck,
    title: '本地优先',
    description: '学习记录可保存在本地，按需开启云同步，跨设备继续学习。',
    tone: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    detail: ['本地学习', '可选云同步'],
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
  { displayName: '加勒比水稻', role: '《走进汉字文化》修正版共同提供者', description: '与 gforoosge 共同提供老师 2026-12-04 16:36 的最终题库。', sources: [{label:'修正版题库',href:'https://github.com/Junpgle/HFUT-QuestionBank/blob/main/hfut-quiz_cf/public/cql-hanzi.json'}] },
  {
    displayName: 'gforoosge',
    profileUrl: 'https://github.com/gforoosge',
    role: '刷题小站上游题库作者',
    description: '提供《走进汉字文化》《社会学与中国社会》基础题库，并与加勒比水稻共同提供老师 12 月 4 日 16:36 最终修正版。',
    sources: [
      { label: 'banks-hfut', href: 'https://github.com/course-quiz-lab/banks-hfut' },
      { label: 'banks-universe', href: 'https://github.com/course-quiz-lab/banks-universe' },
    ],
  },
  {
    displayName: 'lurunfan',
    profileUrl: 'https://github.com/lurunfan',
    role: '走进汉字文化题库资料贡献者',
    description: '提供 277 道整理题与 435 条去年自测记录，用于增量补充与争议答案核对。',
    sources: [{ label: '题库增量合并 PR #90', href: 'https://github.com/Junpgle/HFUT-QuestionBank/pull/90' }],
  },
  {
    displayName: 'SaltGardenia',
    profileUrl: 'https://github.com/SaltGardenia',
    role: 'HFUT-CS-Online 上游题库作者与维护者',
    description: '提供六门智慧马院题库，共 2,931 题。',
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
    effect: '仅限制 Workers 请求维度的非必要高频接口；D1 读取与写入按各自额度独立判断。',
    tone: 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/20',
    marker: 'bg-amber-500',
  },
  {
    level: 2,
    label: '云同步暂停',
    threshold: '达到 85%',
    effect: '仅当 D1 写入达到对应阈值时暂停云同步；在线题库读取不受写入额度影响。',
    tone: 'border-orange-200 bg-orange-50/70 dark:border-orange-900/60 dark:bg-orange-950/20',
    marker: 'bg-orange-500',
  },
  {
    level: 3,
    label: '非核心服务暂停',
    threshold: '达到 90%',
    effect: '仅限制 D1 写入维度的投稿、勘误与私有题库管理；额度充足的读取服务继续开放。',
    tone: 'border-orange-300 bg-orange-50 dark:border-orange-900 dark:bg-orange-950/30',
    marker: 'bg-orange-600',
  },
  {
    level: 4,
    label: '核心保护模式',
    threshold: '达到 95%',
    effect: '只对达到严重阈值的资源维度实施核心保护；其他资源充足时仍可继续提供对应服务。',
    tone: 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/20',
    marker: 'bg-rose-500',
  },
];

const RESOURCE_METRICS = [
  { key: 'workersRequests', label: 'Workers 请求', unit: '次', normal: '请求服务正常', protected: '限制非必要 API' },
  { key: 'd1RowsRead', label: 'D1 行读取', unit: '行', normal: '读取服务正常', protected: '限制高消耗查询' },
  { key: 'd1RowsWritten', label: 'D1 行写入', unit: '行', normal: '写入服务正常', protected: '按写入压力逐级暂停' },
];

function resourceLevelDescription(key, level) {
  if (level <= 0) return RESOURCE_METRICS.find(item => item.key === key)?.normal || '正常';
  if (key === 'workersRequests') return level >= 4 ? '请求核心保护' : '限制非必要 API';
  if (key === 'd1RowsRead') return level >= 3 ? '限制更多查询' : '限制高消耗查询';
  if (level >= 4) return '暂停非核心写入';
  if (level >= 3) return '暂停投稿与管理写入';
  if (level >= 2) return '暂停云端同步';
  return '暂停统计写入';
}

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

function SectionHeading({ title, id, description }) {
  return (
    <div className="min-w-0">
      <h2 id={id} className="text-xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-2xl">{title}</h2>
      {description && <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>}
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
  const metricProtectionLevel = key => {
    const stored = Number(metrics?.resourceLevels?.[key] || 0);
    return key === 'd1RowsWritten' && (!monitorReady || resourceStatus?.stale)
      ? Math.max(2, stored)
      : stored;
  };
  const riskPercent = metrics ? Number(metrics.riskRatio) * 100 : NaN;
  const actualPercent = metrics ? Number(metrics.actualRatio) * 100 : NaN;
  const protectionSummary = metrics?.resourceLevels
    ? [
        metricProtectionLevel('workersRequests') > 0 ? 'Workers 请求：限制非必要高频接口' : '',
        metricProtectionLevel('d1RowsRead') > 0 ? 'D1 读取：限制高消耗查询' : '',
        metricProtectionLevel('d1RowsWritten') >= 4 ? 'D1 写入：暂停非核心写入' :
          metricProtectionLevel('d1RowsWritten') >= 3 ? 'D1 写入：暂停投稿与私有库管理' :
            metricProtectionLevel('d1RowsWritten') >= 2 ? 'D1 写入：暂停云端同步' :
              metricProtectionLevel('d1RowsWritten') >= 1 ? 'D1 写入：暂停统计写入' : '',
      ].filter(Boolean).join('；')
    : currentLevel.effect;
  const levelTone = !monitorReady || resourceStatus?.stale
    ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
    : level === 0
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
      : level >= 4
        ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
        : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200';

  return (
    <section className="qbank-reveal" aria-labelledby="resource-status-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SectionHeading
          id="resource-status-heading"
          title="后端资源状态"
        />
        <button
          type="button"
          onClick={refreshResourceStatus}
          disabled={resourceLoading}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-blue-200 hover:text-blue-600 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-400"
        >
          <RefreshCw size={15} className={resourceLoading ? 'animate-spin' : ''} aria-hidden="true" />
          重新读取
        </button>
      </div>

      <div className="overflow-hidden rounded-card border border-slate-200/90 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">当前最高保护等级</span>
              {resourceLoading && <span className="text-xs text-slate-400">读取中</span>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className={'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-extrabold ' + levelTone}>
                <span className="font-mono">{resourceStatus ? "L" + level : "—"}</span>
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
                暂时无法读取后端监控状态。
              </p>
            ) : resourceError ? (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm leading-6 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                读取失败，显示上次监控快照。
              </p>
            ) : resourceLoading && !resourceStatus ? (
              <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-400">正在读取最近一次监控快照…</p>
            ) : !monitorReady ? (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm leading-6 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                监控暂不可用，按保守保护等级展示。
              </p>
            ) : resourceStatus?.stale ? (
              <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm leading-6 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                监控数据已过期，至少按 L2（云同步暂停）保护。
              </p>
            ) : (
              <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
                {level === 0
                  ? '所有服务正常运行。'
                  : protectionSummary + '。其他资源维持独立状态，不会因单项资源紧张而连带关闭。'}
              </p>
            )}

            {hasMetrics && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">实际最高占用</p>
                  <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-950 dark:text-slate-50">{formatPercent(actualPercent)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">最高速度预测风险</p>
                  <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-950 dark:text-slate-50">{formatPercent(riskPercent)}</p>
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
                  下一档保护：L{nextLevel.level} · {nextLevel.threshold}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <div className="mb-4 flex items-center gap-2">
              <Database size={17} className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">今日资源用量</h3>
            </div>
            <p className="mb-4 text-xs leading-5 text-slate-500 dark:text-slate-400">Workers、D1 读取和 D1 写入分别计算保护等级；单项资源受限不会自动关闭其他资源的可用服务。</p>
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
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-100">{formatPercent(percent)}</p>
                          <p className="text-xs tabular-nums text-slate-400 dark:text-slate-500">{formatCount(used)} / {formatCount(limit)} {item.unit}</p>
                          <p className={'mt-1 text-xs font-semibold ' + (metricProtectionLevel(item.key) > 0 ? 'text-amber-600 dark:text-amber-300' : 'text-emerald-600 dark:text-emerald-400')}>
                            {resourceLevelDescription(item.key, metricProtectionLevel(item.key))}
                          </p>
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
              </div>
            )}
          </div>
        </div>

        <details className="border-t border-slate-100 bg-slate-50/80 px-5 py-4 text-sm leading-6 text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 sm:px-7">
          <summary className="cursor-pointer font-semibold text-slate-700 dark:text-slate-300">监控说明</summary>
          <div className="mt-3 space-y-2">
          <p>监控范围：Cloudflare 账户级当日 Workers 请求、D1 行读取和 D1 行写入；同一账户下其他 Worker / D1 资源也可能计入。实际占用达标时按阈值分级；仅在当日已过 6 小时且实际占用达到 35% 后启用速度趋势预测，预测最高仅触发至 L2（云同步暂停），L3/L4 仅由实际占用触发；增速放缓后预测等级会自动回落。</p>
          <p>各项分母是 Qbank 自动保护策略设定的日预算，不是 Cloudflare 全产品账单总览；KV 存储与读写等指标尚未纳入当前分级计算。</p>
          <p>监控频率：北京时间 08:00–24:00 每 15 分钟一次，00:00–08:00 每小时一次。手动「重新读取」只读取最近一次监测快照，不会额外触发 Analytics 统计。</p>
          <p>Workers 请求、D1 行读取和 D1 行写入分别计算实际占用与速度预测，并独立触发对应服务保护；同一资源的实际占用最高等级当日保持，纯预测等级可随增速放缓回落。新统计周期开始后重新评估。</p>
          </div>
        </details>
      </div>

      <div className="mt-5">
        <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">资源保护等级与影响</h3>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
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
                <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">{item.threshold}</p>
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
  const openDonation = useDonation();
  const openFeedback = useFeedback();
  return (
    <AppShell>
      <main className="flex-1">
        <div className="app-container flex flex-col gap-8 pb-10 pt-5 sm:gap-12 sm:pt-9">
          <section aria-labelledby="about-title" className="app-rise relative isolate overflow-hidden rounded-[1.75rem] border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-5 shadow-card sm:p-8 lg:p-10 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/60">
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-36 -z-10 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-500/15" />
            <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-10">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[1rem] bg-blue-600 text-white shadow-[0_8px_20px_rgb(37_99_235/0.26)] sm:h-16 sm:w-16">
                    <BookOpen size={30} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">开源学习工具</p>
                    <h1 id="about-title" className="text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl dark:text-slate-50">关于 Qbank</h1>
                  </div>
                  <span className="rounded-md bg-slate-900/[.06] px-2 py-1 font-mono text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">v{CURRENT_APP_VERSION}</span>
                </div>
                <p className="mt-6 text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-3xl dark:text-slate-50">让每一次复习，<br className="hidden sm:block" />都更接近真正掌握。</p>
                <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600 sm:text-base dark:text-slate-300">从整理题库到智能记忆学习，Qbank 希望让合工大同学更方便地发现、练习与分享学习资料，把时间留给真正需要复习的知识。</p>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <a href="#/" className={buttonClasses('primary', 'md')}><BookOpen size={16} aria-hidden="true" />开始学习<ArrowUpRight size={14} aria-hidden="true" /></a>
                  <a href="https://github.com/Junpgle/HFUT-QuestionBank" target="_blank" rel="noopener noreferrer" className={buttonClasses('secondary', 'md')}><GithubIcon size={17} aria-hidden="true" />GitHub<ArrowUpRight size={14} aria-hidden="true" /></a>
                </div>
                <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">个人非官方开源学习工具，与合肥工业大学无隶属关系。</p>
              </div>
              <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white/80 p-4 sm:p-5 dark:border-slate-700/80 dark:bg-slate-900/70">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><Users size={17} className="text-blue-600 dark:text-blue-400" aria-hidden="true" />社区共建</div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="min-w-0 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <p className="text-2xl font-bold tracking-tight tabular-nums text-slate-950 dark:text-slate-50">{formatCount(communitySummary.bankCount)}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">套社区题库</p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <p className="text-2xl font-bold tracking-tight tabular-nums text-slate-950 dark:text-slate-50">{formatCount(communitySummary.questionCount)}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">道社区题目</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">感谢 {communityContributors.length} 位社区题库贡献者（不含维护者）与每一位参与者。</p>
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                  <button type="button" className={buttonClasses('ghost', 'sm', 'min-w-0 !px-1')} onClick={() => document.getElementById('contributors')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><Heart aria-hidden="true" />贡献者<ChevronDown aria-hidden="true" /></button>
                  <button type="button" className={buttonClasses('ghost', 'sm', 'min-w-0 !px-1')} onClick={() => document.getElementById('resource-status')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><Activity aria-hidden="true" />运行状态<ChevronDown aria-hidden="true" /></button>
                </div>
              </div>
            </div>
          </section>

          <section className="qbank-reveal space-y-4" aria-labelledby="about-project-heading">
            <SectionHeading id="about-project-heading" title="为学习而设计" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, description, tone, detail }, index) => (
                <article key={title} className={'flex min-w-0 flex-col justify-between gap-4 rounded-card border p-5 shadow-card sm:p-6 ' + (index === 0 ? 'border-blue-200 bg-gradient-to-br from-blue-50 to-white sm:col-span-2 lg:col-span-1 lg:row-span-2 dark:border-blue-900/70 dark:from-blue-950/45 dark:to-slate-900' : 'border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900') + (index === 3 ? ' lg:col-span-2' : '')}>
                  <div>
                    <div className={'mb-4 flex h-11 w-11 items-center justify-center rounded-xl ' + tone}><Icon size={22} aria-hidden="true" /></div>
                    <h3 className={'font-bold tracking-tight text-slate-950 dark:text-slate-50 ' + (index === 0 ? 'text-2xl sm:text-3xl' : 'text-lg')}>{title}</h3>
                    <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">{description}</p>
                  </div>
                  {index === 0 && <div aria-hidden="true" className="my-2 grid gap-2">
                    {['学习新题', '主动回忆', '间隔复习'].map((step, i) => <div key={step} className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white/80 p-3 dark:border-blue-900/70 dark:bg-slate-900/60"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">{i + 1}</span><span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{step}</span>{i < 2 && <ChevronDown size={16} className="ml-auto text-blue-400" />}</div>)}
                  </div>}
                  <div className="flex flex-wrap gap-1.5">{detail.map(item => <span key={item} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{item}</span>)}</div>
                </article>
              ))}
            </div>
          </section>

        <section className="qbank-reveal rounded-card border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900" aria-labelledby="answer-principle-heading">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
              <ShieldCheck size={22} aria-hidden="true" />
            </div>
            <div>
              <h2 id="answer-principle-heading" className="mt-1 text-lg font-extrabold text-slate-950 dark:text-slate-50">尊重原题库答案，解析服务于考试复习</h2>
              <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
                AI 解析以原题库答案为准，不擅自替换；争议答案另行核查与说明。
              </p>
            </div>
          </div>
        </section>

        <section className="qbank-reveal space-y-4" aria-labelledby="maintainer-heading">
          <SectionHeading id="maintainer-heading" title="项目维护" />
          <article className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-800 dark:bg-slate-900/85">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-slate-700">
                <Code2 size={25} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-slate-950 dark:text-slate-50">Junpgle</h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">项目发起者 · 开发者 · 维护者</p>
                {maintainerCommunityContribution && (
                  <p className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                    贡献社区题库 {maintainerCommunityContribution.banks.length} 套 · {formatCount(maintainerCommunityContribution.questionCount)} 题
                  </p>
                )}
              </div>
            </div>
            <a href="https://github.com/Junpgle" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-blue-200 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-400">
              <GithubIcon size={16} aria-hidden="true" />
              GitHub 主页
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          </article>
        </section>

        <section id="contributors" className="qbank-reveal scroll-mt-24 space-y-4" aria-labelledby="contributors-heading">
          <SectionHeading
            id="contributors-heading"
            title="社区题库贡献者"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {communityContributors.map(contributor => {
              const profileUrl = communityProfileUrls[contributor.displayName];
              return (
                <article key={contributor.displayName} className="flex min-w-0 flex-col rounded-card border border-slate-200/90 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" aria-hidden="true">
                      {Array.from(contributor.displayName.trim())[0]?.toLocaleUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <h3 className="break-words text-base font-bold text-slate-950 dark:text-slate-50">{contributor.displayName}</h3>
                      {profileUrl ? (
                        <a href={profileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
                          GitHub 主页 <ExternalLink size={11} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">{contributor.banks.length} 套题库</span>
                    <span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">{formatCount(contributor.questionCount)} 题</span>
                  </div>
                  <details className="group mt-3 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800 [&::-webkit-details-marker]:hidden">查看贡献题库<ChevronDown size={15} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
                    <div className="mt-1 space-y-1">
                    {contributor.banks.map(bank => (
                      <a key={bank.id} href={communityBankUrl(bank.file)} target="_blank" rel="noopener noreferrer" className="flex items-start justify-between gap-3 rounded-lg px-2 py-2 text-xs transition-colors hover:bg-blue-50 dark:hover:bg-blue-950/30">
                        <span className="min-w-0 font-medium leading-5 text-slate-700 dark:text-slate-200">{bank.name}</span>
                        <span className="shrink-0 whitespace-nowrap tabular-nums text-slate-400">{formatCount(bank.questionCount)} 题</span>
                      </a>
                    ))}
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        </section>

        <section className="qbank-reveal space-y-4" aria-labelledby="upstream-heading">
          <SectionHeading
            id="upstream-heading"
            title="上游题库来源作者"
          />
          <div className="grid gap-3 md:grid-cols-2">
            {upstreamSourceAuthors.map(author => (
              <article key={author.displayName} className="rounded-card border border-slate-200/80 bg-white p-4 shadow-card sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <GithubIcon size={20} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-slate-50">{author.displayName}</h3>
                    {author.profileUrl?<a href={author.profileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">{author.role} <ExternalLink size={11} aria-hidden="true"/></a>:<span className="text-xs text-slate-500 dark:text-slate-400">{author.role}</span>}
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

        <section className="qbank-reveal rounded-card border border-blue-100 bg-blue-50/70 p-5 sm:p-7 dark:border-blue-900/40 dark:bg-blue-950/25">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300">
              <Heart size={19} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-slate-950 dark:text-slate-50">也感谢每一位参与者</h2>
              <p className="mt-1 text-sm leading-7 text-slate-500 dark:text-slate-400">
                感谢所有投稿、校对、反馈与使用 Qbank 的同学。
              </p>
            </div>
            <button
              type="button"
              onClick={openFeedback}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-blue-200 bg-white px-3.5 text-sm font-bold text-blue-700 shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:self-center dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-blue-950/60"
            >
              提交反馈
            </button>
          </div>
        </section>

        <section id="donation-support" className="qbank-reveal scroll-mt-24 overflow-hidden rounded-[1.5rem] border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-5 shadow-card sm:p-7 dark:border-amber-900/40 dark:from-amber-950/30 dark:via-slate-900 dark:to-orange-950/20">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <Coffee size={23} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-wide text-amber-700 dark:text-amber-300">SUPPORT THE DEVELOPER</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950 dark:text-slate-50">喜欢 Qbank？请开发者喝杯咖啡。</h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300">
                  Qbank 由个人持续维护。你的支持会成为修复问题、整理题库和开发新功能的一点动力。当然，使用 Qbank 完全免费，是否支持由你决定。
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openDonation}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 sm:self-center dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <Coffee size={17} aria-hidden="true" />
              请我喝杯咖啡
            </button>
          </div>
          <p className="mt-4 border-t border-amber-200/70 pt-3 text-xs leading-5 text-slate-500 dark:border-amber-900/40 dark:text-slate-400">
            微信支付与支付宝 · 自愿赞助 · 不影响任何功能 · 不收集捐款者个人信息
          </p>
        </section>

        </div>
      </main>
    </AppShell>
  );
}
