import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateResourceLevel,
  clearResourceGuardCache,
  readResourceGuardState,
  refreshResourceGuard,
  resourceGuardDecision,
  resourceLevelsForState,
  resourceMonitorStaleAfterMs,
  resourceProtectionResponse
} from './resource-guard.js';

test('resource thresholds pause non-core services at 80, 85, 90 and 95 percent', () => {
  const endOfDay = Date.parse('2026-12-01T23:59:00Z');
  assert.equal(calculateResourceLevel({ workersRequests: 79_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 0);
  assert.equal(calculateResourceLevel({ workersRequests: 80_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 1);
  assert.equal(calculateResourceLevel({ workersRequests: 85_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 2);
  assert.equal(calculateResourceLevel({ workersRequests: 90_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 3);
  assert.equal(calculateResourceLevel({ workersRequests: 95_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 4);
});

test('early-day projection does not treat a brief burst as a full-day forecast', () => {
  const now = Date.parse('2026-12-01T00:10:00Z');
  const result = calculateResourceLevel({ workersRequests: 5_000, d1RowsRead: 0, d1RowsWritten: 0 }, now);
  assert.equal(result.level, 0);
  assert.equal(result.projectedRatio, result.actualRatio);
});

test('D1 read and write quotas independently trigger the revised protection levels', () => {
  const endOfDay = Date.parse('2026-12-01T23:59:00Z');
  assert.equal(calculateResourceLevel({ workersRequests: 0, d1RowsRead: 4_000_000, d1RowsWritten: 0 }, endOfDay).level, 1);
  assert.equal(calculateResourceLevel({ workersRequests: 0, d1RowsRead: 4_250_000, d1RowsWritten: 0 }, endOfDay).level, 2);
  assert.equal(calculateResourceLevel({ workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 85_000 }, endOfDay).level, 2);
  assert.equal(calculateResourceLevel({ workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 90_000 }, endOfDay).level, 3);
});

test('warning level blocks statistics but preserves progress sync; higher levels pause sync', () => {
  assert.equal(resourceGuardDecision('/api/site-metrics/visit', 'POST', { level: 1 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/ranking', 'GET', { level: 1, monitorReady: true }).blocked, true);
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/attempts', 'POST', { level: 1, monitorReady: true }).blocked, true);
  for (const [path, method] of [
    ['/api/private-banks', 'GET'],
    ['/api/private-banks/catalog', 'GET'],
    ['/api/private-banks/alpha/session', 'POST'],
    ['/api/private-banks/alpha/offline-lease', 'POST']
  ]) {
    for (const state of [
      { level: 0, monitorReady: false },
      { level: 0, monitorReady: true },
      { level: 1, monitorReady: true },
      { level: 2, monitorReady: true },
      { level: 3, monitorReady: true }
    ]) {
      assert.equal(resourceGuardDecision(path, method, state), null);
    }
    assert.equal(resourceGuardDecision(path, method, { level: 4, monitorReady: true }).blocked, true);
  }
  for (const [path, method] of [
    ['/api/private-banks', 'POST'],
    ['/api/private-banks/alpha', 'PUT'],
    ['/api/private-banks/alpha', 'DELETE'],
    ['/api/private-banks/redeem', 'POST'],
    ['/api/private-banks/alpha/invites', 'POST']
  ]) {
    assert.equal(resourceGuardDecision(path, method, { level: 1, monitorReady: true }), null);
    assert.equal(resourceGuardDecision(path, method, { level: 2, monitorReady: true }), null);
    assert.equal(resourceGuardDecision(path, method, { level: 3, monitorReady: true }).blocked, true);
  }
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', { level: 1 }), null);
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', { level: 2 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/learning/exchange', 'POST', { level: 2 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/bank-contributions', 'POST', { level: 3 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/feedback', 'POST', { level: 3 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/feedback-jobs', 'GET', { level: 3 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/login', 'POST', { level: 4 }), null);
  assert.equal(resourceGuardDecision('/api/resource-status', 'GET', { level: 4 }), null);
  assert.equal(resourceGuardDecision('/api/userProgress', 'GET', { level: 4 }).blocked, true);
});

test('registration and email verification remain available at every resource protection level', () => {
  for (const level of [0, 1, 2, 3, 4]) {
    assert.equal(resourceGuardDecision('/api/register', 'POST', { level }), null);
    assert.equal(resourceGuardDecision('/api/verify-email', 'POST', { level }), null);
  }
  assert.equal(resourceGuardDecision('/api/bank-contributions', 'POST', { level: 3 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/feedback', 'POST', { level: 3 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/feedback-jobs', 'GET', { level: 3 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/bank-contributions', 'POST', { level: 4 }).blocked, true);
});

test('resource monitor aggregates Cloudflare Analytics metrics and persists the daily maximum level', async () => {
  clearResourceGuardCache();
  const values = new Map();
  const env = {
    QBANK_CF_ANALYTICS_TOKEN: 'test-token',
    QBANK_CF_ACCOUNT_ID: 'test-account',
    RESOURCE_GUARD: {
      async get(key) { return values.has(key) ? values.get(key) : null; },
      async put(key, value) { values.set(key, JSON.parse(value)); }
    }
  };
  const now = Date.parse('2026-12-01T23:30:00Z');
  const result = await refreshResourceGuard(env, {
    now,
    fetcher: async (url, options) => {
      assert.equal(url, 'https://api.cloudflare.com/client/v4/graphql');
      assert.match(options.headers.Authorization, /^Bearer test-token$/);
      const request = JSON.parse(options.body);
      assert.match(request.query, /workersInvocationsAdaptive/);
      assert.match(request.query, /d1AnalyticsAdaptiveGroups/);
      return {
        ok: true,
        async json() {
          return { data: { viewer: { accounts: [{
            workersInvocationsAdaptive: [{ sum: { requests: 80_000 } }],
            d1AnalyticsAdaptiveGroups: [{ sum: { rowsRead: 100_000, rowsWritten: 1_000 } }]
          }] } } };
        }
      };
    }
  });
  assert.equal(result.monitorReady, true);
  assert.equal(result.level, 1);
  assert.equal(result.metrics.workersRequests, 80_000);
  assert.equal(values.get('qbank-resource-guard:v1').level, 1);
  clearResourceGuardCache();
});

test('monitoring stale timeout follows Beijing daytime and overnight schedules', () => {
  // 08:00 Beijing after the final hourly overnight check at 07:00:
  // allow the first daytime Cron to run without a false stale alarm.
  assert.equal(
    resourceMonitorStaleAfterMs('2026-11-30T23:00:00.000Z', Date.parse('2026-12-01T00:00:00.000Z')),
    75 * 60_000
  );
  // Once a daytime check has succeeded, tolerate two missed 15-minute checks.
  assert.equal(
    resourceMonitorStaleAfterMs('2026-12-01T00:00:00.000Z', Date.parse('2026-12-01T00:30:00.000Z')),
    40 * 60_000
  );
  // Overnight, tolerate one missed hourly run plus a safety margin.
  assert.equal(
    resourceMonitorStaleAfterMs('2026-12-01T16:00:00.000Z', Date.parse('2026-12-01T17:30:00.000Z')),
    2 * 60 * 60_000
  );
});

test('stale or missing monitoring state never produces a false authenticated logout', async () => {
  clearResourceGuardCache();
  const state = await readResourceGuardState({}, Date.parse('2026-12-01T12:00:00Z'));
  assert.equal(state.level, 0);
  assert.equal(state.monitorReady, false);
  const res = resourceProtectionResponse({ level: 2, monitorReady: false, resetAt: '2026-12-02T00:00:00Z' });
  assert.equal(res.retryAfter, 60);
  clearResourceGuardCache();
});

test('UTC 零点跨天宽限期内保留 monitorReady 状态避免私有题库瞬时 503', async () => {
  clearResourceGuardCache();
  const rolloverNow = Date.parse('2026-12-20T00:05:00Z');
  const kv = {
    async get() {
      return {
        day: '2026-12-19',
        level: 1,
        mode: 'warning',
        label: '资源预警',
        monitorReady: true,
        lastCheckedAt: '2026-12-19T23:55:00Z'
      };
    }
  };
  const state = await readResourceGuardState({ RESOURCE_GUARD: kv }, rolloverNow);
  assert.equal(state.day, '2026-12-20');
  assert.equal(state.level, 0);
  assert.equal(state.monitorReady, true);
  assert.equal(state.reason, 'day_rollover_grace');
  assert.equal(resourceGuardDecision('/api/private-banks', 'GET', state), null);
  clearResourceGuardCache();
});

test('早间一次性迁移写入不会因外推触发保护等级', () => {
  const now = Date.parse('2026-12-20T01:45:58.817Z');
  const result = calculateResourceLevel({ workersRequests: 293, d1RowsRead: 18_955, d1RowsWritten: 8_986 }, now);
  assert.equal(result.level, 0);
  assert.equal(result.projectedRatio, result.actualRatio);
});

test('超过 6 小时但实际占用不足 35% 时不启用速度预测', () => {
  const now = Date.parse('2026-12-20T07:00:00Z');
  const result = calculateResourceLevel({ workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 25_000 }, now);
  assert.equal(result.level, 0);
  assert.equal(result.projectedRatio, result.actualRatio);
});

test('超过 6 小时且实际占用达到 35% 时预测最高仅触发至 L2', () => {
  const now = Date.parse('2026-12-20T08:00:00Z');
  const result = calculateResourceLevel({ workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 35_000 }, now);
  assert.ok(result.projectedRatio > 1);
  assert.equal(result.level, 2);
});

test('任何时段实际占用达到 90% 或 95% 仍立即触发 L3 或 L4', () => {
  const now = Date.parse('2026-12-20T01:00:00Z');
  assert.equal(calculateResourceLevel({ workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 90_000 }, now).level, 3);
  assert.equal(calculateResourceLevel({ workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 95_000 }, now).level, 4);
});

test('refreshResourceGuard 允许纯预测触发等级回落并锁定实际占用最高等级', async () => {
  const runRefresh = async (previousState, metrics, now) => {
    clearResourceGuardCache();
    const values = new Map([['qbank-resource-guard:v1', previousState]]);
    const env = {
      QBANK_CF_ANALYTICS_TOKEN: 'test-token',
      QBANK_CF_ACCOUNT_ID: 'test-account',
      RESOURCE_GUARD: {
        async get(key) { return values.has(key) ? values.get(key) : null; },
        async put(key, value) { values.set(key, JSON.parse(value)); }
      }
    };
    const result = await refreshResourceGuard(env, {
      now,
      fetcher: async () => ({
        ok: true,
        async json() {
          return {
            data: {
              viewer: {
                accounts: [{
                  workersInvocationsAdaptive: [{ sum: { requests: metrics.workersRequests } }],
                  d1AnalyticsAdaptiveGroups: [{ sum: { rowsRead: metrics.d1RowsRead, rowsWritten: metrics.d1RowsWritten } }]
                }]
              }
            }
          };
        }
      })
    });
    clearResourceGuardCache();
    return result;
  };

  // 同日旧状态因预测误触 L4 但实际占用仅 9%，刷新后应自动回落到 L0
  const recovered = await runRefresh(
    {
      day: '2026-12-20',
      level: 4,
      mode: 'critical',
      label: '核心保护模式',
      monitorReady: true,
      metrics: { actualRatio: 0.09 },
      lastCheckedAt: '2026-12-20T01:45:00Z'
    },
    { workersRequests: 300, d1RowsRead: 20_000, d1RowsWritten: 9_000 },
    Date.parse('2026-12-20T02:00:00Z')
  );
  assert.equal(recovered.level, 0);

  // 同日旧状态实际占用已达 85%（L2），即使后续采样略低仍应保持 >= L2
  const locked = await runRefresh(
    {
      day: '2026-12-20',
      level: 2,
      mode: 'sync-paused',
      label: '云同步暂停',
      monitorReady: true,
      metrics: { actualRatio: 0.85 },
      lastCheckedAt: '2026-12-20T12:00:00Z'
    },
    { workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 80_000 },
    Date.parse('2026-12-20T12:15:00Z')
  );
  assert.ok(locked.level >= 2);
});


test('resource projections are calculated independently for Workers, D1 reads and D1 writes', () => {
  const now = Date.parse('2026-12-21T12:00:00Z');
  const result = calculateResourceLevel({
    workersRequests: 9_485,
    d1RowsRead: 323_813,
    d1RowsWritten: 57_451
  }, now);
  assert.equal(result.resourceLevels.workersRequests, 0);
  assert.equal(result.resourceLevels.d1RowsRead, 0);
  assert.equal(result.resourceLevels.d1RowsWritten, 2);
  assert.equal(result.level, 2);
});

test('D1 write pressure pauses cloud writes without restricting healthy D1 reads', () => {
  const state = {
    level: 2,
    monitorReady: true,
    metrics: { resourceLevels: { workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 2 } }
  };
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', state).reason, 'cloud_sync');
  assert.equal(resourceGuardDecision('/api/learning/exchange', 'POST', state).reason, 'cloud_sync');
  assert.equal(resourceGuardDecision('/api/private-banks/alpha', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/questions', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/getWrongQuestionRanking', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/userProgress', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/user/report-bundle', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/questions', 'GET', state), null);
});

test('D1 read pressure restricts expensive queries without pausing cloud progress sync', () => {
  const state = {
    level: 1,
    monitorReady: true,
    metrics: { resourceLevels: { workersRequests: 0, d1RowsRead: 1, d1RowsWritten: 0 } }
  };
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/ranking', 'GET', state).resource, 'd1RowsRead');
  assert.equal(resourceGuardDecision('/api/getWrongQuestionRanking', 'GET', state).resource, 'd1RowsRead');
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/attempts', 'POST', state), null);
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', state), null);
  assert.equal(resourceGuardDecision('/api/private-banks/alpha', 'GET', state), null);
});

test('write protection escalates by write category while preserving ordinary reads', () => {
  const state = level => ({
    level,
    monitorReady: true,
    metrics: { resourceLevels: { workersRequests: 0, d1RowsRead: 0, d1RowsWritten: level } }
  });
  assert.equal(resourceGuardDecision('/api/site-metrics/visit', 'POST', state(1)).reason, 'd1_optional_write');
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/attempts', 'POST', state(1)).reason, 'd1_optional_write');
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', state(2)).reason, 'cloud_sync');
  assert.equal(resourceGuardDecision('/api/bank-contributions', 'POST', state(3)).reason, 'non_core_write');
  assert.equal(resourceGuardDecision('/api/bank-contribution-jobs', 'POST', state(3)).reason, 'non_core_write');
  assert.equal(resourceGuardDecision('/api/private-banks/alpha', 'PUT', state(3)).reason, 'non_core_write');
  assert.equal(resourceGuardDecision('/api/secureSync', 'POST', state(4)).reason, 'cloud_sync');
  assert.equal(resourceGuardDecision('/api/private-banks/alpha', 'GET', state(4)), null);
  assert.equal(resourceGuardDecision('/api/questions', 'GET', state(4)), null);
  assert.equal(resourceGuardDecision('/api/userProgress', 'POST', state(4)).reason, 'cloud_sync');
});

test('stale monitoring pauses cloud sync but does not create a read outage', () => {
  const state = {
    level: 0,
    monitorReady: false,
    stale: true,
    metrics: { resourceLevels: { workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 0 } }
  };
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', state).reason, 'cloud_sync');
  assert.equal(resourceGuardDecision('/api/private-banks/alpha', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/questions', 'GET', state), null);
});


test('Workers and D1 read critical protection are isolated from the other resource dimensions', () => {
  const workersCritical = {
    level: 4,
    monitorReady: true,
    metrics: { resourceLevels: { workersRequests: 4, d1RowsRead: 0, d1RowsWritten: 0 } }
  };
  assert.equal(resourceGuardDecision('/api/questions', 'GET', workersCritical).resource, 'workersRequests');
  assert.equal(resourceGuardDecision('/api/resource-status', 'GET', workersCritical), null);

  const readsCritical = {
    level: 4,
    monitorReady: true,
    metrics: { resourceLevels: { workersRequests: 0, d1RowsRead: 4, d1RowsWritten: 0 } }
  };
  assert.equal(resourceGuardDecision('/api/questions', 'GET', readsCritical).resource, 'd1RowsRead');
  assert.equal(resourceGuardDecision('/api/resource-status', 'GET', readsCritical), null);
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', readsCritical), null);
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/session', 'POST', readsCritical).resource, 'd1RowsRead');
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/attempts', 'POST', readsCritical).resource, 'd1RowsRead');
  assert.equal(resourceGuardDecision('/api/learning/exchange', 'POST', readsCritical).resource, 'd1RowsRead');
});


test('resourceLevelsForState keeps legacy snapshots separated by their raw quota counters', () => {
  const levels = resourceLevelsForState({
    level: 3,
    monitorReady: true,
    metrics: { workersRequests: 10_000, d1RowsRead: 4_100_000, d1RowsWritten: 10_000 }
  }, Date.parse('2026-12-21T23:59:00Z'));
  assert.equal(levels.workersRequests, 0);
  assert.equal(levels.d1RowsRead, 1);
  assert.equal(levels.d1RowsWritten, 0);
});

test('resourceLevelsForState applies conservative write-only protection when monitoring is unavailable', () => {
  const levels = resourceLevelsForState({
    level: 0,
    monitorReady: false,
    metrics: { resourceLevels: { workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 0 } }
  });
  assert.equal(levels.workersRequests, 0);
  assert.equal(levels.d1RowsRead, 0);
  assert.equal(levels.d1RowsWritten, 2);
});


test('KV read failure marks a cached monitor snapshot stale and pauses cloud writes', async () => {
  clearResourceGuardCache();
  const now = Date.parse('2026-12-21T12:00:00Z');
  const stored = {
    day: '2026-12-21',
    level: 0,
    mode: 'normal',
    label: '正常运行',
    monitorReady: true,
    metrics: {
      workersRequests: 100,
      d1RowsRead: 1_000,
      d1RowsWritten: 100,
      resourceLevels: { workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 0 }
    },
    lastCheckedAt: new Date(now).toISOString()
  };
  const healthy = await readResourceGuardState({
    RESOURCE_GUARD: { async get() { return stored; } }
  }, now);
  assert.equal(healthy.stale, false);

  const failed = await readResourceGuardState({
    RESOURCE_GUARD: { async get() { throw new Error('KV unavailable'); } }
  }, now + 31_000);
  assert.equal(failed.stale, true);
  assert.equal(failed.reason, 'guard_state_unavailable');
  assert.equal(resourceLevelsForState(failed).d1RowsWritten, 2);
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', failed).reason, 'cloud_sync');
  assert.equal(resourceGuardDecision('/api/questions', 'GET', failed), null);
  clearResourceGuardCache();
});


test('unknown monitoring state pauses writes only and does not inherit a global read outage', () => {
  const state = {
    level: 2,
    mode: 'sync-paused',
    monitorReady: false,
    reason: 'guard_state_unavailable',
    metrics: null
  };
  const levels = resourceLevelsForState(state);
  assert.deepEqual(levels, { workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 2 });
  assert.equal(resourceGuardDecision('/api/private-banks/alpha/ranking', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/getWrongQuestionRanking', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/questions', 'GET', state), null);
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', state).reason, 'cloud_sync');
});


test('recent smoothed trend drops a completed one-time migration spike from projected risk', async () => {
  clearResourceGuardCache();
  const values = new Map();
  const env = {
    QBANK_CF_ANALYTICS_TOKEN: 'test-token',
    QBANK_CF_ACCOUNT_ID: 'test-account',
    RESOURCE_GUARD: {
      async get(key) { return values.has(key) ? values.get(key) : null; },
      async put(key, value) { values.set(key, JSON.parse(value)); }
    }
  };
  let d1RowsWritten = 57_581;
  const fetcher = async () => ({
    ok: true,
    async json() {
      return { data: { viewer: { accounts: [{
        workersInvocationsAdaptive: [{ sum: { requests: 9_754 } }],
        d1AnalyticsAdaptiveGroups: [{ sum: { rowsRead: 339_085, rowsWritten: d1RowsWritten } }]
      }] } } };
    }
  });
  const t0 = Date.parse('2026-12-21T12:30:00Z');
  const first = await refreshResourceGuard(env, { now: t0, fetcher });
  assert.ok(first.metrics.projectedRatio <= first.metrics.actualRatio + 1e-9, 'without enough trend samples, projection falls back to actual usage instead of stale cumulative average');
  assert.equal(first.level, 0, 'a completed migration spike alone does not keep predictive L2 active');
  d1RowsWritten += 100;
  await refreshResourceGuard(env, { now: t0 + 15 * 60_000, fetcher });
  d1RowsWritten += 100;
  const third = await refreshResourceGuard(env, { now: t0 + 30 * 60_000, fetcher });
  assert.ok(third.metrics.trend.ready, 'recent trend becomes available after multiple intervals');
  assert.ok(third.metrics.projectedRatio < 0.7, 'projection follows recent low write rate, not the old migration spike');
  assert.ok(third.metrics.projectedRatio >= third.metrics.actualRatio, 'projection never falls below actual consumption');
  assert.equal(third.metrics.d1RowsWritten, 57_781);
  clearResourceGuardCache();
});


test('bounded exam override is reapplied by each 15-minute monitor refresh until expiry', async () => {
  clearResourceGuardCache();
  const expiresAt = '2026-12-22T11:00:00.000Z'; // 19:00 Beijing
  const initial = {
    day: '2026-12-22',
    level: 2,
    mode: 'sync-paused',
    label: '云同步暂停',
    monitorReady: true,
    metrics: {
      actualRatio: 0.44869,
      actualRatios: { workersRequests: 0.07342, d1RowsRead: 0.0388214, d1RowsWritten: 0.44869 }
    },
    temporarySyncOverride: { enabled: true, expiresAt, reason: 'exam-evening' }
  };
  const values = new Map([['qbank-resource-guard:v1', initial]]);
  const env = {
    QBANK_CF_ANALYTICS_TOKEN: 'test-token',
    QBANK_CF_ACCOUNT_ID: 'test-account',
    RESOURCE_GUARD: {
      async get(key) { return values.has(key) ? values.get(key) : null; },
      async put(key, value) { values.set(key, JSON.parse(value)); }
    }
  };
  const fetcher = async () => ({
    ok: true,
    async json() {
      return { data: { viewer: { accounts: [{
        workersInvocationsAdaptive: [{ sum: { requests: 7_342 } }],
        d1AnalyticsAdaptiveGroups: [{ sum: { rowsRead: 194_107, rowsWritten: 44_869 } }]
      }] } } };
    }
  });

  const duringWindow = await refreshResourceGuard(env, {
    now: Date.parse('2026-12-22T09:15:00.000Z'),
    fetcher
  });
  assert.equal(duringWindow.level, 0, 'forecast-only write pressure is suppressed before exam cutoff');
  assert.equal(duringWindow.temporarySyncOverride.expiresAt, expiresAt);
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', duringWindow), null);
  assert.equal(duringWindow.metrics.d1RowsWritten, 44_869, 'real write usage remains intact');
  assert.ok(duringWindow.metrics.trend.ready === false || Number.isFinite(duringWindow.metrics.trend.rates.d1RowsWritten));

  const afterExpiry = await refreshResourceGuard(env, {
    now: Date.parse('2026-12-22T11:15:00.000Z'),
    fetcher
  });
  assert.equal(afterExpiry.temporarySyncOverride, undefined, 'expired override is not carried forward');
  assert.equal(afterExpiry.level, 0, 'with only 44.9% actual usage, normal thresholds still permit sync');
  clearResourceGuardCache();
});
