import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAnnouncements, registerAnnouncementRoutes } from './announcements.js';

test('只返回启用、处于有效期内且字段完整的公告，并按优先级排序', () => {
  const now = Date.parse('2026-12-10T06:00:00Z');
  const rows = parseAnnouncements(JSON.stringify([
    { id: 'later', title: '稍后发布', content: '内容', placement: 'modal', startAt: '2026-12-10T07:00:00Z' },
    { id: 'expired', title: '已过期', content: '内容', placement: 'banner', endAt: '2026-12-10T05:00:00Z' },
    { id: 'disabled', title: '已撤回', content: '内容', placement: 'banner', enabled: false },
    { id: 'low', title: '普通公告', content: '正文', placement: 'banner', priority: 1 },
    { id: 'high', title: '重要公告', content: '正文', placement: 'modal', priority: 10 },
    { id: 'high', title: '重复 ID', content: '正文', placement: 'modal', priority: 20 },
    { id: 'invalid', title: '缺少展示位置', content: '正文' }
  ]), now);

  assert.deepEqual(rows.map(item => item.id), ['high', 'low']);
  assert.equal(rows[0].level, 'warning');
  assert.equal(rows[0].rememberDismissal, true);
});

test('无公告配置时返回空数组，非法 JSON 明确报错', () => {
  assert.deepEqual(parseAnnouncements(null), []);
  assert.throws(() => parseAnnouncements('{bad json'), /有效 JSON/);
  assert.throws(() => parseAnnouncements('{}'), /JSON 数组/);
});

test('公开公告路由仅读取 SystemConfig 的 announcements 项并设置短缓存', async () => {
  let handler;
  let sql = '';
  let bound = [];
  const app = { get(path, callback) { assert.equal(path, '/api/announcements'); handler = callback; } };
  registerAnnouncementRoutes(app);

  const headers = {};
  const ctx = {
    env: {
      DB: {
        prepare(query) {
          sql = query;
          return {
            bind(...values) {
              bound = values;
              return { first: async () => ({ value: '[]', updated_at: '2026-12-10 00:00:00' }) };
            }
          };
        }
      }
    },
    header(name, value) { headers[name] = value; },
    json(body, status = 200) { return { body, status }; }
  };

  const response = await handler(ctx);
  assert.match(sql, /FROM SystemConfig WHERE key = \?/);
  assert.deepEqual(bound, ['announcements']);
  assert.deepEqual(response.body.announcements, []);
  assert.equal(response.status, 200);
  assert.equal(headers['Cache-Control'], 'public, max-age=30, stale-while-revalidate=60');
});
