import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateResourceLevel,
  clearResourceGuardCache,
  readResourceGuardState,
  refreshResourceGuard,
  resourceGuardDecision
} from './resource-guard.js';

test('resource thresholds pause non-core services before daily quotas are exhausted', () => {
  const endOfDay = Date.parse('2026-12-01T23:59:00Z');
  assert.equal(calculateResourceLevel({ workersRequests: 59_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 0);
  assert.equal(calculateResourceLevel({ workersRequests: 60_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 1);
  assert.equal(calculateResourceLevel({ workersRequests: 70_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 2);
  assert.equal(calculateResourceLevel({ workersRequests: 80_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 3);
  assert.equal(calculateResourceLevel({ workersRequests: 90_000, d1RowsRead: 0, d1RowsWritten: 0 }, endOfDay).level, 4);
});

test('early-day projection does not treat a brief burst as a full-day forecast', () => {
  const now = Date.parse('2026-12-01T00:10:00Z');
  const result = calculateResourceLevel({ workersRequests: 5_000, d1RowsRead: 0, d1RowsWritten: 0 }, now);
  assert.equal(result.level, 0);
  assert.equal(result.projectedRatio, result.actualRatio);
});

test('D1 read and write quotas independently trigger protection', () => {
  const endOfDay = Date.parse('2026-12-01T23:59:00Z');
  assert.equal(calculateResourceLevel({ workersRequests: 0, d1RowsRead: 3_500_000, d1RowsWritten: 0 }, endOfDay).level, 2);
  assert.equal(calculateResourceLevel({ workersRequests: 0, d1RowsRead: 0, d1RowsWritten: 80_000 }, endOfDay).level, 3);
});

test('warning level blocks statistics but preserves progress sync; higher levels pause sync', () => {
  assert.equal(resourceGuardDecision('/api/site-metrics/visit', 'POST', { level: 1 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/heartbeat', 'POST', { level: 1 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', { level: 1 }), null);
  assert.equal(resourceGuardDecision('/api/sync-all', 'POST', { level: 2 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/learning/exchange', 'POST', { level: 2 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/register', 'POST', { level: 3 }).blocked, true);
  assert.equal(resourceGuardDecision('/api/login', 'POST', { level: 4 }), null);
  assert.equal(resourceGuardDecision('/api/resource-status', 'GET', { level: 4 }), null);
  assert.equal(resourceGuardDecision('/api/userProgress', 'GET', { level: 4 }).blocked, true);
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
  assert.equal(result.level, 3);
  assert.equal(result.metrics.workersRequests, 80_000);
  assert.equal(values.get('qbank-resource-guard:v1').level, 3);
  clearResourceGuardCache();
});

test('stale or missing monitoring state never produces a false authenticated logout', async () => {
  clearResourceGuardCache();
  const state = await readResourceGuardState({}, Date.parse('2026-12-01T12:00:00Z'));
  assert.equal(state.level, 0);
  assert.equal(state.monitorReady, false);
  clearResourceGuardCache();
});
