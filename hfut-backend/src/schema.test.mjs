import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

test('schema.sql 可独立初始化完整数据库并支持全部触发器', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));

  // 确认关键新增表存在
  const tables = new Set(
    db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table','view')").all().map(r => r.name)
  );
  for (const required of [
    'Users', 'QuestionAttemptReceipts', 'SitePageViews', 'SiteDailyMetrics',
    'SiteDailyVisitors', 'SiteMetricTotals', 'AccountPrivacyWithdrawals',
    'AccountLearningPreferences', 'AnonymousAttemptReceipts', 'AnonymousAttemptReceiptIds', 'StudyTimeDays',
    'PrivateBankListings', 'PrivateBankCorrections', 'SiteFeedback', 'EmailVerificationRate'
  ]) {
    assert.ok(tables.has(required), `missing table ${required}`);
  }

  // 插入已验证用户并测试触发器链路
  db.prepare('INSERT INTO Users(id, username, email, password_hash, email_verified) VALUES(1, ?, ?, ?, 1)')
    .run('tester', 'tester@example.com', 'hash');
  db.prepare('INSERT INTO SitePageViews(visit_id, day) VALUES(?, ?)').run('00000000-0000-0000-0000-000000000001', '2026-12-19');
  db.prepare('INSERT INTO SiteDailyVisitors(day, visitor_id) VALUES(?, ?)').run('2026-12-19', '00000000-0000-0000-0000-000000000002');
  db.prepare('INSERT INTO PrivateBanks(bank_id, owner_id, name, category, question_count, version, payload_ciphertext, payload_iv, wrapped_content_key, upload_public_key, upload_salt, upload_wrap_iv, payload_bytes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run('alpha', 1, '测试题库', '测试', 1, 1, new Uint8Array([1]), new Uint8Array(12), new Uint8Array(48), new Uint8Array(65), new Uint8Array(16), new Uint8Array(12), 1);
  db.prepare('INSERT INTO PrivateBankCorrections(id, bank_id, user_id, question_id, kind, status, bank_version, payload_ciphertext, payload_iv, payload_public_key, payload_salt) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .run('00000000-0000-0000-0000-000000000010', 'alpha', 1, 'PRV-alpha-Q1', 'answer', 'open', 1, new Uint8Array([1]), new Uint8Array(12), new Uint8Array(65), new Uint8Array(16));
  db.prepare('INSERT INTO SiteFeedback(id, user_id, type, title, description, contributor) VALUES(?,?,?,?,?,?)')
    .run('00000000-0000-0000-0000-000000000020', 1, 'bug', '测试反馈', '这是一条测试反馈说明内容。', 'tester');

  // 撤回授权后拒绝新增私有题库勘误
  db.prepare('INSERT INTO AccountPrivacyWithdrawals(user_id, scope, withdrawn_at) VALUES(1, ?, CURRENT_TIMESTAMP)').run('all');
  assert.throws(() => {
    db.prepare('INSERT INTO PrivateBankCorrections(id, bank_id, user_id, question_id, kind, status, bank_version, payload_ciphertext, payload_iv, payload_public_key, payload_salt) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .run('00000000-0000-0000-0000-000000000011', 'alpha', 1, 'PRV-alpha-Q2', 'answer', 'open', 1, new Uint8Array([1]), new Uint8Array(12), new Uint8Array(65), new Uint8Array(16));
  }, /account consent withdrawn/);

  // 删除用户触发全部级联清理
  db.prepare('DELETE FROM Users WHERE id=1').run();
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM Users').get().n, 0);
  db.close();
});

test('私有题库索引只保留各查询路径需要的索引',()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
  const indexes=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='PrivateBankAttemptReceipts'").all().map(row=>row.name));
  assert.ok(indexes.has('idx_private_bank_attempts_covering'),'ranking query uses the covering index');
  assert.ok(indexes.has('idx_private_bank_attempts_answer_key'),'wrong-option aggregation needs its partial index');
  assert.ok(indexes.has('sqlite_autoindex_PrivateBankAttemptReceipts_1'),'attempt deduplication needs the primary key');
  assert.ok(!indexes.has('idx_private_bank_attempts_ranking'),'the shorter prefix index is redundant for current query paths');
  db.close();
});

test('0026 migration drops only the redundant private-bank ranking index',()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE PrivateBankAttemptReceipts(
      bank_id TEXT NOT NULL,attempt_id TEXT NOT NULL,question_id TEXT NOT NULL,
      user_hash TEXT NOT NULL,is_correct INTEGER NOT NULL,answer_key TEXT,
      PRIMARY KEY(bank_id,attempt_id)
    );
    CREATE INDEX idx_private_bank_attempts_ranking ON PrivateBankAttemptReceipts(bank_id,question_id);
    CREATE INDEX idx_private_bank_attempts_covering ON PrivateBankAttemptReceipts(bank_id,question_id,is_correct,user_hash);
    CREATE INDEX idx_private_bank_attempts_answer_key ON PrivateBankAttemptReceipts(bank_id,question_id,answer_key) WHERE is_correct=0 AND answer_key IS NOT NULL;
  `);
  db.exec(readFileSync(new URL('../migrations/0026_drop_redundant_private_bank_ranking_index.sql',import.meta.url),'utf8'));
  const indexes=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='PrivateBankAttemptReceipts'").all().map(row=>row.name));
  assert.ok(!indexes.has('idx_private_bank_attempts_ranking'));
  assert.ok(indexes.has('idx_private_bank_attempts_covering'));
  assert.ok(indexes.has('idx_private_bank_attempts_answer_key'));
  assert.ok(indexes.has('sqlite_autoindex_PrivateBankAttemptReceipts_1'));
  db.close();
});
