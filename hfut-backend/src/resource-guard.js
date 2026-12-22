const STATE_KEY = 'qbank-resource-guard:v1';
const TREND_KEY = 'qbank-resource-guard:trend:v1';
const TREND_SAMPLE_INTERVAL_MS = 15 * 60_000;
const TREND_MAX_GAP_MS = 45 * 60_000;
const TREND_MAX_SAMPLES = 8;
const TREND_MIN_INTERVALS = 2;
const CACHE_MS = 30_000;
const DAYTIME_STALE_MS = 40 * 60_000;
const NIGHTTIME_STALE_MS = 2 * 60 * 60_000;
const DAYTIME_HANDOVER_STALE_MS = 75 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const EDGE_CACHE_URL = 'https://qbank-resource-guard.internal/state';
const PROJECTION_MIN_ELAPSED_RATIO = 0.25; // 当日至少经过 6 小时（UTC 06:00 / 北京时间 14:00）
const PROJECTION_MIN_ACTUAL_RATIO = 0.35;  // 实际最高占用至少达到 35%
const MAX_PROJECTED_LEVEL = 2;             // 预测趋势最高仅触发至 L2（云同步暂停），L3/L4 仅由实际占用触发

export const RESOURCE_LIMITS = Object.freeze({
  workersRequests: 100_000,
  d1RowsRead: 5_000_000,
  d1RowsWritten: 100_000
});

const LEVELS = [
  { level: 0, mode: 'normal', label: '正常运行' },
  { level: 1, mode: 'warning', label: '资源预警' },
  { level: 2, mode: 'sync-paused', label: '云同步暂停' },
  { level: 3, mode: 'restricted', label: '非核心服务暂停' },
  { level: 4, mode: 'critical', label: '核心保护模式' }
];

let cachedState = null;
let cachedUntil = 0;
let pendingRead = null;

const utcDay = now => new Date(now).toISOString().slice(0, 10);
const nextUtcMidnight = now => new Date(Date.UTC(
  new Date(now).getUTCFullYear(),
  new Date(now).getUTCMonth(),
  new Date(now).getUTCDate() + 1
)).toISOString();

function beijingHour(timestamp) {
  return (new Date(timestamp).getUTCHours() + 8) % 24;
}

export function resourceMonitorStaleAfterMs(lastCheckedAt, now = Date.now()) {
  const checkedAt = typeof lastCheckedAt === 'number' ? lastCheckedAt : Date.parse(lastCheckedAt);
  if (!Number.isFinite(checkedAt)) return NIGHTTIME_STALE_MS;
  const currentIsDaytime = beijingHour(now) >= 8;
  const lastCheckWasDaytime = beijingHour(checkedAt) >= 8;
  if (!currentIsDaytime) return NIGHTTIME_STALE_MS;
  return lastCheckWasDaytime ? DAYTIME_STALE_MS : DAYTIME_HANDOVER_STALE_MS;
}

function defaultState(now = Date.now()) {
  return {
    day: utcDay(now),
    level: 0,
    mode: 'normal',
    label: '正常运行',
    monitorReady: false,
    metrics: null,
    lastCheckedAt: null,
    resetAt: nextUtcMidnight(now),
    stale: false,
    ...(examOverrideActive ? { temporarySyncOverride: previousRaw.temporarySyncOverride } : {})
  };
}

function levelForRatio(ratio) {
  if (ratio >= 0.95) return 4;
  if (ratio >= 0.90) return 3;
  if (ratio >= 0.85) return 2;
  if (ratio >= 0.80) return 1;
  return 0;
}

function modeForLevel(level) {
  return LEVELS[Math.max(0, Math.min(4, Number(level) || 0))];
}

async function readEdgeCache(now) {
  try {
    const cache=globalThis.caches?.default;
    if(!cache)return null;
    const response=await cache.match(new Request(EDGE_CACHE_URL));
    if(!response)return null;
    return normalizeStoredState(await response.json(),now);
  } catch {
    return null;
  }
}
async function writeEdgeCache(state) {
  try {
    const cache=globalThis.caches?.default;
    if(!cache)return;
    await cache.put(new Request(EDGE_CACHE_URL),new Response(JSON.stringify(state),{
      headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=30'}
    }));
  } catch {}
}
async function clearEdgeCache() {
  try {
    const cache=globalThis.caches?.default;
    if(cache)await cache.delete(new Request(EDGE_CACHE_URL));
  } catch {}
}

function normalizeStoredState(value, now = Date.now()) {
  const fallback = defaultState(now);
  if (!value || typeof value !== 'object') return fallback;
  if (value.day !== fallback.day) {
    // Allow a brief grace window across UTC 00:00 while waiting for the first cron tick
    // so private banks do not briefly fail closed with monitorReady: false.
    const checkedAt = typeof value.lastCheckedAt === 'string' ? Date.parse(value.lastCheckedAt) : Number(value.lastCheckedAt);
    if (value.monitorReady === true && Number.isFinite(checkedAt) &&
        now - checkedAt <= resourceMonitorStaleAfterMs(checkedAt, now)) {
      return {
        ...fallback,
        monitorReady: true,
        lastCheckedAt: value.lastCheckedAt,
        reason: 'day_rollover_grace'
      };
    }
    return fallback;
  }
  const level = Math.max(0, Math.min(4, Number(value.level) || 0));
  const mode = modeForLevel(level);
  return {
    ...fallback,
    ...value,
    level,
    mode: mode.mode,
    label: mode.label,
    monitorReady: value.monitorReady === true,
    stale: false,
    resetAt: fallback.resetAt
  };
}

export function clearResourceGuardCache() {
  cachedState = null;
  cachedUntil = 0;
  pendingRead = null;
}

export async function readResourceGuardState(env, now = Date.now()) {
  if (cachedState && cachedState.day === utcDay(now) && now < cachedUntil) {
    if (cachedState.monitorReady && cachedState.lastCheckedAt &&
        now - Date.parse(cachedState.lastCheckedAt) > resourceMonitorStaleAfterMs(cachedState.lastCheckedAt, now)) {
      const level = Math.max(2, cachedState.level);
      const mode = modeForLevel(level);
      return { ...cachedState, level, mode: mode.mode, label: mode.label, stale: true, reason: 'monitor_stale' };
    }
    return cachedState;
  }
  if (!env?.RESOURCE_GUARD) {
    const state = defaultState(now);
    cachedState = state;
    cachedUntil = now + CACHE_MS;
    return state;
  }
  const edgeState=await readEdgeCache(now);
  if(edgeState){
    cachedState=edgeState;
    cachedUntil=now+CACHE_MS;
    if(edgeState.monitorReady&&edgeState.lastCheckedAt&&now-Date.parse(edgeState.lastCheckedAt)>resourceMonitorStaleAfterMs(edgeState.lastCheckedAt,now)){
      const level=Math.max(2,edgeState.level),mode=modeForLevel(level);
      return {...edgeState,level,mode:mode.mode,label:mode.label,stale:true,reason:'monitor_stale'};
    }
    return edgeState;
  }
  if (pendingRead) return pendingRead;
  pendingRead = (async () => {
    try {
      const stored = await env.RESOURCE_GUARD.get(STATE_KEY, 'json');
      const state = normalizeStoredState(stored, now);
      if (state.monitorReady && state.lastCheckedAt &&
          now - Date.parse(state.lastCheckedAt) > resourceMonitorStaleAfterMs(state.lastCheckedAt, now)) {
        const level = Math.max(2, state.level);
        const mode = modeForLevel(level);
        Object.assign(state, { level, mode: mode.mode, label: mode.label, stale: true, reason: 'monitor_stale' });
      }
      cachedState = state;
      cachedUntil = now + CACHE_MS;
      await writeEdgeCache(state);
      return state;
    } catch {
      const fallback=(cachedState && cachedState.day === utcDay(now))
        ? { ...cachedState, stale: true, reason: 'guard_state_unavailable' }
        : {
            ...defaultState(now),
            level:2,
            mode:'sync-paused',
            label:'云同步暂停',
            reason:'guard_state_unavailable'
          };
      cachedState = fallback;
      cachedUntil = now + 5_000;
      return fallback;
    } finally {
      pendingRead = null;
    }
  })();
  return pendingRead;
}

export function resourceLevelsForState(state, now = Date.now()) {
  const level = Number(state?.level) || 0;
  const metrics = state?.metrics || {};
  const storedLevels = metrics.resourceLevels || null;
  // Migrate legacy snapshots using their raw counters when available. If a
  // snapshot has no counters, retain the old global fail-safe behavior.
  const hasLegacyCounters = ['workersRequests', 'd1RowsRead', 'd1RowsWritten']
    .every(key => Number.isFinite(Number(metrics[key])));
  const monitoringUnavailable = state?.stale || state?.reason === 'guard_state_unavailable' || state?.monitorReady === false;
  const levels = storedLevels || (hasLegacyCounters
    ? (() => {
        const start = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
        const elapsedRatio = Math.max(0, Math.min(1, (now - start) / DAY_MS));
        return Object.fromEntries(Object.keys(RESOURCE_LIMITS).map(key => {
          const ratio = Math.max(0, Number(metrics[key]) || 0) / RESOURCE_LIMITS[key];
          const projected = elapsedRatio >= PROJECTION_MIN_ELAPSED_RATIO && ratio >= PROJECTION_MIN_ACTUAL_RATIO
            ? ratio / elapsedRatio
            : ratio;
          return [key, Math.max(levelForRatio(ratio), Math.min(MAX_PROJECTED_LEVEL, levelForRatio(projected)))];
        }));
      })()
    : monitoringUnavailable
      ? { workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 2 }
      : { workersRequests: level, d1RowsRead: level, d1RowsWritten: level });
  const result = Object.fromEntries(Object.keys(RESOURCE_LIMITS).map(key => [key, Number(levels[key]) || 0]));
  if (state?.stale || state?.reason === 'guard_state_unavailable' || state?.monitorReady === false) {
    result.d1RowsWritten = Math.max(result.d1RowsWritten, 2);
  }
  return result;
}

export function resourceGuardDecision(path, method, state) {
  const level = Number(state?.level) || 0;
  const metrics = state?.metrics || {};
  const resourceLevels = metrics.resourceLevels || null;
  const hasLegacyCounters = ['workersRequests', 'd1RowsRead', 'd1RowsWritten'].every(key => Number.isFinite(Number(metrics[key])));
  const levels = resourceLevelsForState(state);
  const workersLevel = levels.workersRequests;
  const readsLevel = levels.d1RowsRead;
  const writesLevel = levels.d1RowsWritten;

  const essentialAccountPaths = new Set([
    '/api/register', '/api/verify-email', '/api/login',
    '/api/password-reset/request', '/api/password-reset/confirm',
    '/api/account/privacy', '/api/account/privacy/withdraw', '/api/account/delete',
    '/api/resource-status'
  ]);
  if (method === 'OPTIONS' || essentialAccountPaths.has(path)) return null;
  // Preserve the former fail-closed behavior for a legacy L4 snapshot until
  // the next monitor refresh writes independent per-resource levels.
  if (!resourceLevels && !hasLegacyCounters && level >= 4) {
    return { blocked: true, level, resource: 'legacy', reason: 'critical_protection' };
  }

  // Workers request pressure is independent: protect request-heavy optional
  // endpoints without closing D1 reads merely because another quota is high.
  const workersOptionalPaths = new Set([
    '/api/site-metrics', '/api/site-metrics/visit', '/api/getWrongQuestionRanking',
    '/api/SystemConfig', '/api/announcements', '/api/batchRecord'
  ]);
  if (workersLevel >= 1 && workersOptionalPaths.has(path)) {
    return { blocked: true, level: workersLevel, resource: 'workersRequests', reason: 'workers_optional_service' };
  }
  if (workersLevel >= 4) {
    return { blocked: true, level: workersLevel, resource: 'workersRequests', reason: 'workers_critical_protection' };
  }

  // D1 read protection only applies to query-heavy endpoints. Ordinary bank,
  // question, progress and private-bank reads remain available while read
  // capacity is healthy, regardless of write pressure.
  const privateBankPath = path === '/api/private-banks' || path.startsWith('/api/private-banks/');
  const privateBankRankingPath = privateBankPath && /^\/api\/private-banks\/[^/]+\/ranking$/.test(path);
  const privateBankAttemptsPath = privateBankPath && /^\/api\/private-banks\/[^/]+\/attempts$/.test(path);
  const expensiveReadPaths = new Set([
    '/api/getWrongQuestionRanking',
    '/api/user/report-bundle',
    '/api/user/comments',
    '/api/user/explanations',
    '/api/feedback-jobs',
    '/api/correction-jobs',
    '/api/bank-contribution-jobs'
  ]);
  if (readsLevel >= 1 && (privateBankRankingPath || expensiveReadPaths.has(path))) {
    return { blocked: true, level: readsLevel, resource: 'd1RowsRead', reason: 'd1_read_pressure' };
  }
  if (readsLevel >= 3 && (path === '/api/site-metrics' || path === '/api/SystemConfig')) {
    return { blocked: true, level: readsLevel, resource: 'd1RowsRead', reason: 'd1_read_pressure' };
  }
  const readDependentMutation = method !== 'GET' && method !== 'HEAD' && (
    privateBankPath ||
    ['/api/secureSync', '/api/learning/exchange', '/api/learning/events', '/api/study-time/exchange']
      .includes(path) ||
    path === '/api/site-sync' || path.startsWith('/api/site-sync/')
  );
  if (readsLevel >= 4 && ((method === 'GET' || method === 'HEAD') || readDependentMutation)) {
    return { blocked: true, level: readsLevel, resource: 'd1RowsRead', reason: 'd1_read_critical_protection' };
  }

  // D1 write protection is method-aware. At L1 stop low-value telemetry;
  // at L2 pause deferred sync; at L3 pause community/private-bank mutations;
  // at L4 stop remaining non-essential writes while preserving reads.
  const telemetryWritePaths = new Set(['/api/site-metrics/visit', '/api/batchRecord']);
  if (writesLevel >= 1 && method !== 'GET' && method !== 'HEAD' && (telemetryWritePaths.has(path) || privateBankAttemptsPath)) {
    return { blocked: true, level: writesLevel, resource: 'd1RowsWritten', reason: 'd1_optional_write' };
  }

  const syncPaths = new Set([
    '/api/sync-all', '/api/secureSync', '/api/userProgress',
    '/api/user/report-bundle', '/api/learning/exchange', '/api/learning/events',
    '/api/study-time/exchange', '/api/site-sync', '/api/site-sync/exchange',
    '/api/site-sync/course'
  ]);
  if (writesLevel >= 2 && method !== 'GET' && method !== 'HEAD' && (syncPaths.has(path) || path.startsWith('/api/site-sync/'))) {
    return { blocked: true, level: writesLevel, resource: 'd1RowsWritten', reason: 'cloud_sync' };
  }

  const restrictedWritePrefixes = [
    '/api/bank-contributions', '/api/bank-contribution-jobs',
    '/api/question-corrections', '/api/correction-jobs',
    '/api/feedback', '/api/feedback-jobs'
  ];
  const restrictedWrite = restrictedWritePrefixes.some(prefix => path === prefix || path.startsWith(prefix + '/'));
  const privateBankWritePath = privateBankPath && !privateBankRankingPath && !privateBankAttemptsPath &&
    !(method === 'GET' || method === 'HEAD') &&
    !(/^\/api\/private-banks\/[^/]+\/(session|offline-lease)$/.test(path));
  if (writesLevel >= 3 && (restrictedWrite && method !== 'GET' && method !== 'HEAD' || privateBankWritePath)) {
    return { blocked: true, level: writesLevel, resource: 'd1RowsWritten', reason: 'non_core_write' };
  }

  if (writesLevel >= 4 && method !== 'GET' && method !== 'HEAD') {
    return { blocked: true, level: writesLevel, resource: 'd1RowsWritten', reason: 'd1_write_critical_protection' };
  }
  return null;
}
export function resourceProtectionResponse(state) {
  const resetAt = state?.resetAt || nextUtcMidnight(Date.now());
  const transient = state?.stale === true || state?.monitorReady === false;
  const seconds = transient ? 60 : Math.max(1, Math.ceil((Date.parse(resetAt) - Date.now()) / 1000));
  return {
    status: 503,
    retryAfter: seconds,
    body: {
      error: '对应资源的部分云端服务暂时受限；本地学习及资源充足的在线服务仍可使用。',
      code: 'RESOURCE_PROTECTION_ACTIVE',
      resourceStatus: state
    }
  };
}

export function calculateResourceLevel({ workersRequests, d1RowsRead, d1RowsWritten }, now = Date.now()) {
  const actualRatios = {
    workersRequests: Math.max(0, Number(workersRequests) || 0) / RESOURCE_LIMITS.workersRequests,
    d1RowsRead: Math.max(0, Number(d1RowsRead) || 0) / RESOURCE_LIMITS.d1RowsRead,
    d1RowsWritten: Math.max(0, Number(d1RowsWritten) || 0) / RESOURCE_LIMITS.d1RowsWritten
  };
  const start = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
  const elapsedRatio = Math.max(0, Math.min(1, (now - start) / DAY_MS));
  const projectionActive = elapsedRatio >= PROJECTION_MIN_ELAPSED_RATIO;
  const projectedRatios = Object.fromEntries(Object.entries(actualRatios).map(([key, ratio]) => [
    key,
    projectionActive && ratio >= PROJECTION_MIN_ACTUAL_RATIO ? ratio / elapsedRatio : ratio
  ]));
  const actualResourceLevels = Object.fromEntries(Object.entries(actualRatios).map(([key, ratio]) => [key, levelForRatio(ratio)]));
  const projectedResourceLevels = Object.fromEntries(Object.entries(projectedRatios).map(([key, ratio]) => [
    key, Math.min(MAX_PROJECTED_LEVEL, levelForRatio(ratio))
  ]));
  const resourceLevels = Object.fromEntries(Object.keys(actualRatios).map(key => [
    key, Math.max(actualResourceLevels[key], projectedResourceLevels[key])
  ]));
  const actualRatio = Math.max(...Object.values(actualRatios));
  const projectedRatio = Math.max(...Object.values(projectedRatios));
  const riskRatio = Math.max(actualRatio, projectedRatio);
  return {
    level: Math.max(...Object.values(resourceLevels)),
    resourceLevels,
    actualResourceLevels,
    projectedResourceLevels,
    actualRatios,
    projectedRatios,
    actualRatio,
    projectedRatio,
    riskRatio,
    elapsedRatio
  };
}
function calculateRecentTrend(metrics, samples, now = Date.now()) {
  const day = utcDay(now);
  const valid = (Array.isArray(samples) ? samples : [])
    .filter(sample => sample?.day === day && Number.isFinite(sample.at) && sample.at < now &&
      ['workersRequests', 'd1RowsRead', 'd1RowsWritten'].every(key => Number.isFinite(sample[key])))
    .sort((a, b) => a.at - b.at)
    .slice(-(TREND_MAX_SAMPLES - 1));
  const current = { day, at: now, ...metrics };
  const history = [...valid, current];
  const projectedRatios = {};
  const trendRates = {};
  for (const key of Object.keys(RESOURCE_LIMITS)) {
    const rates = [];
    for (let i = 1; i < history.length; i++) {
      const elapsed = history[i].at - history[i - 1].at;
      if (elapsed <= 0 || elapsed > TREND_MAX_GAP_MS) continue;
      const delta = Math.max(0, history[i][key] - history[i - 1][key]);
      rates.push(delta / elapsed * DAY_MS / RESOURCE_LIMITS[key]);
    }
    rates.sort((a, b) => a - b);
    const medianRate = rates.length >= TREND_MIN_INTERVALS
      ? (rates.length % 2 ? rates[(rates.length - 1) / 2] : (rates[rates.length / 2 - 1] + rates[rates.length / 2]) / 2)
      : null;
    const actualRatio = Math.max(0, Number(metrics[key]) || 0) / RESOURCE_LIMITS[key];
    projectedRatios[key] = medianRate === null ? actualRatio : Math.max(actualRatio, medianRate);
    trendRates[key] = medianRate;
  }
  return {
    sample: current,
    sampleCount: history.length,
    trendReady: Object.values(trendRates).some(rate => rate !== null),
    trendRates,
    projectedRatios
  };
}

export async function refreshResourceGuard(env, { now = Date.now(), fetcher = fetch } = {}) {
  if (!env?.RESOURCE_GUARD) return { ...defaultState(now), reason: 'kv_binding_missing' };
  const token = env.QBANK_CF_ANALYTICS_TOKEN;
  const accountTag = env.QBANK_CF_ACCOUNT_ID;
  if (typeof token !== 'string' || !token.trim() || typeof accountTag !== 'string' || !accountTag.trim()) {
    const previous = await env.RESOURCE_GUARD.get(STATE_KEY, 'json').catch(() => null);
    const state = { ...normalizeStoredState(previous, now), monitorReady: false, reason: 'analytics_token_missing' };
    if(previous?.day===utcDay(now)&&previous?.monitorReady===true){
      state.level=Math.max(2,state.level);
      const mode=modeForLevel(state.level);
      state.mode=mode.mode;
      state.label=mode.label;
      await env.RESOURCE_GUARD.put(STATE_KEY,JSON.stringify(state),{expirationTtl:172800}).catch(()=>{});
    }
    clearResourceGuardCache();
    await clearEdgeCache();
    cachedState = state;
    cachedUntil = now + CACHE_MS;
    return state;
  }

  const day = utcDay(now);
  const start = new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate())).toISOString();
  const end = new Date(now).toISOString();
  const query = `query QbankResourceGuard($accountTag:String!, $startTime:DateTime!, $endTime:DateTime!, $day:Date!) {
    viewer { accounts(filter:{accountTag:$accountTag}) {
      workersInvocationsAdaptive(limit:10000,filter:{datetime_geq:$startTime,datetime_lt:$endTime}) { sum { requests } }
      d1AnalyticsAdaptiveGroups(limit:10000,filter:{date_geq:$day,date_leq:$day}) { sum { rowsRead rowsWritten } }
    }}
  }`;

  const response = await fetcher('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({ query, variables: { accountTag, startTime: start, endTime: end, day } })
  });
  if (!response?.ok) throw new Error('Cloudflare Analytics API request failed');
  const payload = await response.json();
  if (Array.isArray(payload?.errors) && payload.errors.length) throw new Error('Cloudflare Analytics API returned GraphQL errors');
  const account = payload?.data?.viewer?.accounts?.[0];
  if (!account) throw new Error('Cloudflare Analytics account metrics unavailable');
  const workerRows = account.workersInvocationsAdaptive;
  const d1Rows = account.d1AnalyticsAdaptiveGroups;
  if (!Array.isArray(workerRows) || !Array.isArray(d1Rows) || workerRows.length >= 10000 || d1Rows.length >= 10000) {
    throw new Error('Cloudflare Analytics metrics were incomplete');
  }

  const metrics = {
    workersRequests: workerRows.reduce((sum, row) => sum + Math.max(0, Number(row?.sum?.requests) || 0), 0),
    d1RowsRead: d1Rows.reduce((sum, row) => sum + Math.max(0, Number(row?.sum?.rowsRead) || 0), 0),
    d1RowsWritten: d1Rows.reduce((sum, row) => sum + Math.max(0, Number(row?.sum?.rowsWritten) || 0), 0)
  };
  const calculated = calculateResourceLevel(metrics, now);
  const previousTrend = await env.RESOURCE_GUARD.get(TREND_KEY, 'json').catch(() => []);
  const trend = calculateRecentTrend(metrics, previousTrend, now);
  const projectedRatios = Object.fromEntries(Object.keys(RESOURCE_LIMITS).map(key => [
    key,
    calculated.elapsedRatio >= PROJECTION_MIN_ELAPSED_RATIO &&
      (Math.max(0, Number(metrics[key]) || 0) / RESOURCE_LIMITS[key]) >= PROJECTION_MIN_ACTUAL_RATIO
      ? (trend.trendRates[key] === null
          // Until enough post-deploy samples exist, do not let a completed
          // one-off migration spike keep cloud sync paused. Actual quota
          // thresholds remain enforced independently below.
          ? Math.max(0, Number(metrics[key]) || 0) / RESOURCE_LIMITS[key]
          : Math.max(
              Math.max(0, Number(metrics[key]) || 0) / RESOURCE_LIMITS[key],
              trend.projectedRatios[key]
            ))
      : Math.max(0, Number(metrics[key]) || 0) / RESOURCE_LIMITS[key]
  ]));
  const projectedResourceLevels = Object.fromEntries(Object.keys(RESOURCE_LIMITS).map(key => [
    key, Math.min(MAX_PROJECTED_LEVEL, levelForRatio(projectedRatios[key]))
  ]));
  const previousRaw = await env.RESOURCE_GUARD.get(STATE_KEY, 'json').catch(() => null);
  const overrideExpiresAt = Date.parse(previousRaw?.temporarySyncOverride?.expiresAt || '');
  const examOverrideActive = previousRaw?.temporarySyncOverride?.enabled === true &&
    Number.isFinite(overrideExpiresAt) && now < overrideExpiresAt;
  // During the explicitly bounded exam window, ignore only predictive D1-write
  // pressure. Actual quota thresholds remain enforced and all raw metrics/trend
  // samples continue to be collected normally.
  if (examOverrideActive) {
    projectedRatios.d1RowsWritten = calculated.actualRatios.d1RowsWritten;
    projectedResourceLevels.d1RowsWritten = calculated.actualResourceLevels.d1RowsWritten;
  }
  const projectedRatio = Math.max(...Object.values(projectedRatios));
  const riskRatio = Math.max(calculated.actualRatio, projectedRatio);
  const previous = normalizeStoredState(previousRaw, now);
  const previousActualRatios = previous.day === day && previous.metrics
    ? (previous.metrics.actualRatios || (
        ['workersRequests', 'd1RowsRead', 'd1RowsWritten'].every(key => Number.isFinite(Number(previous.metrics[key])))
          ? {
              workersRequests: Number(previous.metrics.workersRequests) / RESOURCE_LIMITS.workersRequests,
              d1RowsRead: Number(previous.metrics.d1RowsRead) / RESOURCE_LIMITS.d1RowsRead,
              d1RowsWritten: Number(previous.metrics.d1RowsWritten) / RESOURCE_LIMITS.d1RowsWritten
            }
          : { workersRequests: Number(previous.metrics.actualRatio) || 0, d1RowsRead: Number(previous.metrics.actualRatio) || 0, d1RowsWritten: Number(previous.metrics.actualRatio) || 0 }
      ))
    : {};
  const previousActualLevels = Object.fromEntries(Object.keys(RESOURCE_LIMITS).map(key => [
    key, levelForRatio(Number(previousActualRatios[key]) || 0)
  ]));
  // Actual quota consumption is monotonic during the day; retain each
  // resource's own highest actual tier without coupling unrelated resources.
  const actualResourceLevels = Object.fromEntries(Object.keys(RESOURCE_LIMITS).map(key => [
    key, Math.max(calculated.actualResourceLevels[key], previousActualLevels[key])
  ]));
  const resourceLevels = Object.fromEntries(Object.keys(RESOURCE_LIMITS).map(key => [
    key, Math.max(actualResourceLevels[key], projectedResourceLevels[key])
  ]));
  const level = Math.max(...Object.values(resourceLevels));
  const mode = modeForLevel(level);
  const state = {
    day,
    level,
    mode: mode.mode,
    label: mode.label,
    monitorReady: true,
    metrics: {
      ...metrics,
      limits: RESOURCE_LIMITS,
      actualRatio: calculated.actualRatio,
      projectedRatio,
      riskRatio,
      trend: { ready: trend.trendReady, sampleCount: trend.sampleCount, rates: trend.trendRates },
      actualRatios: calculated.actualRatios,
      projectedRatios,
      actualResourceLevels,
      projectedResourceLevels,
      resourceLevels,
      percentages: {
        workersRequests: Math.round(metrics.workersRequests / RESOURCE_LIMITS.workersRequests * 1000) / 10,
        d1RowsRead: Math.round(metrics.d1RowsRead / RESOURCE_LIMITS.d1RowsRead * 1000) / 10,
        d1RowsWritten: Math.round(metrics.d1RowsWritten / RESOURCE_LIMITS.d1RowsWritten * 1000) / 10
      }
    },
    lastCheckedAt: new Date(now).toISOString(),
    resetAt: nextUtcMidnight(now),
    stale: false
  };
  const nextTrendSamples = [...(Array.isArray(previousTrend) ? previousTrend : []), trend.sample]
    .filter(sample => sample.day === day && now - sample.at <= 2 * 60 * 60_000)
    .slice(-TREND_MAX_SAMPLES);
  await env.RESOURCE_GUARD.put(TREND_KEY, JSON.stringify(nextTrendSamples), { expirationTtl: 172800 });
  await env.RESOURCE_GUARD.put(STATE_KEY, JSON.stringify(state), { expirationTtl: 172800 });
  await clearEdgeCache();
  clearResourceGuardCache();
  cachedState = state;
  cachedUntil = now + CACHE_MS;
  return state;
}
