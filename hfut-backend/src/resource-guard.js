const STATE_KEY = 'qbank-resource-guard:v1';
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
    stale: false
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
      const fallback=(cachedState && cachedState.day === utcDay(now)) ? cachedState : {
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

export function resourceGuardDecision(path, method, state) {
  const level = Number(state?.level) || 0;
  // Account onboarding is core functionality: resource protection must never
  // proactively block registration or email verification, even at level 4.
  const essentialAccountPaths = new Set(['/api/register', '/api/verify-email']);
  if (method === 'OPTIONS' || path === '/api/login' || path === '/api/resource-status' || essentialAccountPaths.has(path)) return null;

  const warningPaths = new Set([
    '/api/site-metrics',
    '/api/site-metrics/visit',
    '/api/onlineCount',
    '/api/getWrongQuestionRanking',
    '/api/SystemConfig',
    '/api/announcements',
    '/api/heartbeat',
    '/api/batchRecord'
  ]);
  const privateBankPath = path === '/api/private-banks' || path.startsWith('/api/private-banks/');
  const privateBankStatsPath = privateBankPath && /^\/api\/private-banks\/[^/]+\/(ranking|attempts)$/.test(path);
  const privateBankReadOrStudyPath = privateBankPath && (
    (method === 'GET' && !privateBankStatsPath)
    || (method === 'POST' && /^\/api\/private-banks\/[^/]+\/(session|offline-lease)$/.test(path))
  );
  const privateBankWritePath = privateBankPath && !privateBankStatsPath && !privateBankReadOrStudyPath;
  if (level >= 1 && (warningPaths.has(path) || privateBankStatsPath)) return { blocked: true, level, reason: 'optional_service' };

  const syncPaths = new Set([
    '/api/sync-all',
    '/api/secureSync',
    '/api/userProgress',
    '/api/user/report-bundle',
    '/api/learning/exchange',
    '/api/learning/events',
    '/api/study-time/exchange',
    '/api/site-sync',
    '/api/site-sync/exchange',
    '/api/site-sync/course'
  ]);
  if (level >= 2 && (syncPaths.has(path) || path.startsWith('/api/site-sync/'))) {
    return { blocked: true, level, reason: 'cloud_sync' };
  }

  const restrictedPaths = [
    '/api/bank-contributions',
    '/api/question-corrections',
    '/api/correction-jobs',
    '/api/bank-contribution-jobs',
    '/api/feedback',
    '/api/feedback-jobs'
  ];
  const restricted = restrictedPaths.some(prefix => path === prefix || path.startsWith(prefix + '/'));
  if (level >= 3 && (restricted || privateBankWritePath)) return { blocked: true, level, reason: 'non_core_service' };

  if (level >= 4) {
    const securityPaths = new Set([
      '/api/password-reset/request',
      '/api/password-reset/confirm',
      '/api/account/privacy',
      '/api/account/privacy/withdraw',
      '/api/account/delete'
    ]);
    if (!securityPaths.has(path)) return { blocked: true, level, reason: 'critical_protection' };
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
      error: '服务器正在进行资源保护，云端功能暂时暂停；本地题库和学习记录不受影响。',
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
  const actualRatio = Math.max(...Object.values(actualRatios));
  const start = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
  const elapsedRatio = Math.max(0, Math.min(1, (now - start) / DAY_MS));
  const projectionActive = elapsedRatio >= PROJECTION_MIN_ELAPSED_RATIO && actualRatio >= PROJECTION_MIN_ACTUAL_RATIO;
  const projectedRatio = projectionActive ? actualRatio / elapsedRatio : actualRatio;
  const riskRatio = Math.max(actualRatio, projectedRatio);
  const actualLevel = levelForRatio(actualRatio);
  const projectedLevel = Math.min(MAX_PROJECTED_LEVEL, levelForRatio(projectedRatio));
  const level = Math.max(actualLevel, projectedLevel);
  return {
    level,
    actualRatio,
    projectedRatio,
    riskRatio,
    elapsedRatio,
    actualRatios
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
  const previousRaw = await env.RESOURCE_GUARD.get(STATE_KEY, 'json').catch(() => null);
  const previous = normalizeStoredState(previousRaw, now);
  const previousActualLevel = previous.day === day && previous.metrics
    ? levelForRatio(Number(previous.metrics.actualRatio) || 0)
    : 0;
  const level = Math.max(previousActualLevel, calculated.level);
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
      projectedRatio: calculated.projectedRatio,
      riskRatio: calculated.riskRatio,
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
  await env.RESOURCE_GUARD.put(STATE_KEY, JSON.stringify(state), { expirationTtl: 172800 });
  await clearEdgeCache();
  clearResourceGuardCache();
  cachedState = state;
  cachedUntil = now + CACHE_MS;
  return state;
}
