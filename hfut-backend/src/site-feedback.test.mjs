import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Hono } from 'hono';
import { registerFeedbackRoutes } from './site-feedback.js';

const SECRET = 'a'.repeat(32);

function setup({ dispatch = async () => 'requested' } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0002_question_attempt_receipts.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0004_account_privacy.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0005_privacy_lifecycle.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0018_site_feedback.sql', import.meta.url), 'utf8'));
  db.prepare('INSERT INTO Users(id,username,email,password_hash,email_verified) VALUES(1,?,?,?,1)').run('u1', 'u1@example.com', 'hash');
  db.prepare('INSERT INTO Users(id,username,email,password_hash,email_verified) VALUES(2,?,?,?,1)').run('u2', 'u2@example.com', 'hash');
  db.prepare('INSERT INTO Users(id,username,email,password_hash,email_verified) VALUES(3,?,?,?,0)').run('u3', 'u3@example.com', 'hash');

  const adapter = {
    prepare(sql) {
      const make = (...args) => ({
        sql,
        async first() { return db.prepare(sql).get(...args) || null; },
        async all() { return { results: db.prepare(sql).all(...args) }; },
        async run() {
          const result = db.prepare(sql).run(...args);
          return { meta: { changes: Number(result.changes) } };
        },
      });
      return { ...make(), bind: (...args) => make(...args) };
    },
    async batch(stmts) {
      db.exec('BEGIN');
      try {
        const out = [];
        for (const s of stmts) out.push(/^\s*SELECT/i.test(s.sql) ? await s.all() : await s.run());
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };

  const app = new Hono();
  app.use('/api/feedback*', async (c, next) => {
    if (c.req.path === '/api/feedback-jobs') return next();
    const uid = Number(c.req.header('X-Test-User'));
    if (uid) c.set('user', { id: uid });
    return next();
  });
  registerFeedbackRoutes(app, { dispatch });

  const env = { DB: adapter, QBANK_CORRECTION_SECRET: SECRET };

  async function req(path, { method = 'GET', body, uid = 1, bearer } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (uid) headers['X-Test-User'] = String(uid);
    if (bearer) headers.Authorization = `Bearer ${bearer}`;
    const res = await app.request('http://test' + path, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }, env);
    return { status: res.status, data: await res.json() };
  }

  return { db, req };
}

const validBody = (overrides = {}) => ({
  type: 'bug',
  title: '移动端菜单遮挡内容',
  description: '在手机浏览器打开刷题页面后，底部按钮偶发被浮层遮挡。',
  steps: '打开任意课程刷题页，滚动到底部查看。',
  pagePath: '#/square',
  environment: 'Qbank v6.20.0 · iOS / Safari 18 · 390x844',
  contributor: '测试同学',
  publishConsent: true,
  ...overrides,
});

test('POST /api/feedback validates auth, consent, content, duplicate title, and daily limit', async () => {
  let dispatched = 0;
  const { req } = setup({ dispatch: async () => { dispatched++; return 'requested'; } });

  assert.equal((await req('/api/feedback', { method: 'POST', body: validBody(), uid: 0 })).status, 401);
  assert.equal((await req('/api/feedback', { method: 'POST', body: validBody({ publishConsent: false }) })).status, 400);
  assert.equal((await req('/api/feedback', { method: 'POST', body: validBody({ description: '请访问 https://evil.com 查看复现' }) })).status, 400);

  const created = await req('/api/feedback', { method: 'POST', body: validBody() });
  assert.equal(created.status, 201);
  assert.equal(created.data.success, true);
  assert.equal(created.data.issueTrigger, 'requested');
  assert.equal(dispatched, 1);

  // Duplicate active title blocked
  assert.equal((await req('/api/feedback', { method: 'POST', body: validBody() })).status, 409);

  // Fill up to 5 daily submissions
  for (let i = 2; i <= 5; i++) {
    assert.equal((await req('/api/feedback', { method: 'POST', body: validBody({ title: `反馈测试条目 ${i}` }) })).status, 201);
  }
  assert.equal((await req('/api/feedback', { method: 'POST', body: validBody({ title: '第六条应该被拒绝' }) })).status, 409);
});

test('GET /api/feedback and POST /api/feedback/cancel scope strictly to owner and pending status', async () => {
  const { req } = setup();
  const c1 = await req('/api/feedback', { method: 'POST', body: validBody({ contributor: '' }) });
  assert.equal(c1.status, 201);

  const list1 = await req('/api/feedback', { uid: 1 });
  assert.equal(list1.data.items.length, 1);
  assert.equal(list1.data.items[0].contributor, '匿名用户');
  assert.equal(Object.hasOwn(list1.data.items[0], 'user_id'), false);

  assert.equal((await req('/api/feedback', { uid: 2 })).data.items.length, 0);
  assert.equal((await req('/api/feedback/cancel', { method: 'POST', body: { id: c1.data.id }, uid: 2 })).status, 409);
  assert.equal((await req('/api/feedback/cancel', { method: 'POST', body: { id: 'bad-id' }, uid: 1 })).status, 400);
  assert.equal((await req('/api/feedback/cancel', { method: 'POST', body: { id: c1.data.id }, uid: 1 })).status, 200);
  assert.equal((await req('/api/feedback/cancel', { method: 'POST', body: { id: c1.data.id }, uid: 1 })).status, 409);
});

test('dispatch failure does not fail submission', async () => {
  const { req } = setup({ dispatch: async () => { throw new Error('github down'); } });
  const res = await req('/api/feedback', { method: 'POST', body: validBody() });
  assert.equal(res.status, 201);
  assert.equal(res.data.issueTrigger, 'manual');
});

test('unverified user is rejected by DB trigger', async () => {
  const { req } = setup();
  const res = await req('/api/feedback', { method: 'POST', body: validBody(), uid: 3 });
  assert.equal(res.status, 503);
});

test('machine job routes enforce secret auth, omit user_id, and support claim/check/status lifecycle', async () => {
  const { db, req } = setup();
  const created = await req('/api/feedback', { method: 'POST', body: validBody() });
  const id = created.data.id;
  const batch = '11111111-1111-4111-8111-111111111111';

  assert.equal((await req('/api/feedback-jobs')).status, 401);
  assert.equal((await req('/api/feedback-jobs', { bearer: 'wrong' })).status, 401);

  const queue = await req('/api/feedback-jobs', { bearer: SECRET });
  assert.equal(queue.status, 200);
  assert.equal(queue.data.items.length, 1);
  assert.equal(Object.hasOwn(queue.data.items[0], 'user_id'), false);

  const claimed = await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'claim', ids: [id], batch } });
  assert.equal(claimed.status, 200);
  assert.equal(claimed.data.items.length, 1);
  assert.equal(claimed.data.items[0].status, 'processing');

  const check1 = await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'check', ids: [id], batch } });
  assert.deepEqual(check1.data.active, [id]);

  // Privacy withdrawal excludes row from check
  db.prepare('INSERT INTO AccountPrivacyWithdrawals(user_id,scope,withdrawn_at,resumed_at) VALUES(1,?,CURRENT_TIMESTAMP,NULL)').run('all');
  const check2 = await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'check', ids: [id], batch } });
  assert.deepEqual(check2.data.active, []);

  // Reopen for status transition test
  db.prepare('UPDATE AccountPrivacyWithdrawals SET resumed_at=CURRENT_TIMESTAMP WHERE user_id=1').run();
  assert.equal((await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'status', ids: [id], status: 'open' } })).status, 400);
  assert.equal((await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'status', ids: [id], status: 'open', issueNumber: 321 } })).status, 200);
  assert.equal(db.prepare('SELECT status, issue_number FROM SiteFeedback WHERE id=?').get(id).issue_number, 321);

  assert.equal((await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'status', ids: [id], status: 'closed' } })).status, 200);
  const finalRow = db.prepare('SELECT status, issue_number FROM SiteFeedback WHERE id=?').get(id);
  assert.equal(finalRow.status, 'closed');
  assert.equal(finalRow.issue_number, 321);
});

test('sync_issue updates maintainer replies, guards issue_number, syncs closed/reopened, and exposes parsed replies', async () => {
  const { req } = setup();
  const created = await req('/api/feedback', { method: 'POST', body: validBody({ type: 'other', title: '咨询导出功能' }) });
  const id = created.data.id;
  const batch = '22222222-2222-4222-8222-222222222222';

  await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'claim', ids: [id], batch } });
  await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'status', ids: [id], status: 'open', issueNumber: 55 } });

  // Rejects mismatched payload and unauthorized access
  assert.equal((await req('/api/feedback-jobs', { method: 'POST', body: { action: 'sync_issue', id, issueNumber: 55, state: 'open', replies: [] } })).status, 401);
  assert.equal((await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'sync_issue', id, issueNumber: 55, state: 'invalid', replies: [] } })).status, 400);
  assert.equal((await req('/api/feedback-jobs', { method: 'POST', bearer: SECRET, body: { action: 'sync_issue', id, issueNumber: 55, state: 'open', replies: 'bad' } })).status, 400);

  // Ignores wrong issueNumber without overwriting existing link
  const mismatch = await req('/api/feedback-jobs', {
    method: 'POST',
    bearer: SECRET,
    body: { action: 'sync_issue', id, issueNumber: 99, state: 'closed', replies: [] },
  });
  assert.equal(mismatch.status, 200);
  assert.equal(mismatch.data.updated, false);

  // Syncs replies + closed state
  const sync1 = await req('/api/feedback-jobs', {
    method: 'POST',
    bearer: SECRET,
    body: {
      action: 'sync_issue',
      id,
      issueNumber: 55,
      state: 'closed',
      replies: [
        { id: 101, author: 'Junpgle', body: '可以在「账号与数据」页导出。', createdAt: '2026-12-19T05:30:00Z', updatedAt: '2026-12-19T05:31:00Z' },
      ],
    },
  });
  assert.equal(sync1.status, 200);
  assert.equal(sync1.data.updated, true);

  const list1 = await req('/api/feedback', { uid: 1 });
  assert.equal(list1.data.items[0].status, 'closed');
  assert.equal(list1.data.items[0].reply_count, 1);
  assert.equal(list1.data.items[0].latest_reply_at, '2026-12-19T05:31:00Z');
  assert.equal(Object.hasOwn(list1.data.items[0], 'replies_json'), false);
  assert.equal(list1.data.items[0].replies.length, 1);
  assert.equal(list1.data.items[0].replies[0].body, '可以在「账号与数据」页导出。');

  // Reopen & delete reply updates cache cleanly
  const sync2 = await req('/api/feedback-jobs', {
    method: 'POST',
    bearer: SECRET,
    body: { action: 'sync_issue', id, issueNumber: 55, state: 'open', replies: [] },
  });
  assert.equal(sync2.data.updated, true);
  const list2 = await req('/api/feedback', { uid: 1 });
  assert.equal(list2.data.items[0].status, 'open');
  assert.equal(list2.data.items[0].reply_count, 0);
  assert.equal(list2.data.items[0].latest_reply_at, null);
  assert.deepEqual(list2.data.items[0].replies, []);
});

test('migration 0019_site_feedback_replies.sql upgrades pre-0019 table cleanly', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE Users (id INTEGER PRIMARY KEY, email_verified INTEGER NOT NULL DEFAULT 1);');
  db.exec('CREATE TABLE AccountPrivacyWithdrawals (user_id INTEGER, resumed_at TEXT);');
  db.exec(readFileSync(new URL('../migrations/0018_site_feedback.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0019_site_feedback_replies.sql', import.meta.url), 'utf8'));
  db.exec("INSERT INTO Users(id, email_verified) VALUES(1, 1);");
  db.exec("INSERT INTO SiteFeedback(id, user_id, type, title, description, contributor) VALUES('33333333-3333-4333-8333-333333333333', 1, 'other', '旧数据', '旧数据测试描述内容足够长', 'u1');");
  const row = db.prepare('SELECT replies_json, reply_count, latest_reply_at FROM SiteFeedback').get();
  assert.equal(row.replies_json, '[]');
  assert.equal(row.reply_count, 0);
  assert.equal(row.latest_reply_at, null);
});
