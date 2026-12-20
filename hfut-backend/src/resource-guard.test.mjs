import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateResourceLevel,
  clearResourceGuardCache,
  readResourceGuardState,
  refreshResourceGuard,
  resourceGuardDecision,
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
  assert.equal(resourceGuardDecision('/api/heartbeat', 'POST', { level: 1 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/private-banks/alpha', 'GET', { level: 1, monitorReady: true }).blocked, true);
  assert.equal(resourceGuardDecision('/api/private-banks/alpha', 'GET', { level: 0, monitorReady: false }).blocked, true);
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
