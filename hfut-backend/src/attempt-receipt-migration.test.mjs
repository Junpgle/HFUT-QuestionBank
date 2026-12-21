import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

test('receipt migration replaces insert-then-update with insert-only anonymized storage',()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE QuestionStats(
      question_id TEXT PRIMARY KEY,question_title TEXT,category TEXT,
      error_count INTEGER DEFAULT 0,total_attempts INTEGER DEFAULT 0,option_stats TEXT
    );
    CREATE TABLE AnonymousAttemptReceipts(
      attempt_id TEXT PRIMARY KEY NOT NULL,
      question_id TEXT,question_title TEXT,category TEXT,is_correct INTEGER,answer_key TEXT
    );
    CREATE TRIGGER qbank_count_anonymous_attempt AFTER INSERT ON AnonymousAttemptReceipts
    WHEN NEW.question_id IS NOT NULL
    BEGIN
      INSERT INTO QuestionStats(question_id,question_title,category,error_count,total_attempts,option_stats)
      VALUES(NEW.question_id,NEW.question_title,NEW.category,1-NEW.is_correct,1,
        CASE WHEN NEW.is_correct=0 THEN json_object(NEW.answer_key,1) ELSE '{}' END)
      ON CONFLICT(question_id) DO UPDATE SET
        error_count=error_count+excluded.error_count,total_attempts=total_attempts+1;
      UPDATE AnonymousAttemptReceipts SET question_id=NULL,question_title=NULL,category=NULL,is_correct=NULL,answer_key=NULL
      WHERE attempt_id=NEW.attempt_id;
    END;
    INSERT INTO AnonymousAttemptReceipts VALUES('legacy-id','L1-1','题干','第一讲',0,'B');
  `);
  db.exec(readFileSync(new URL('../migrations/0024_anonymous_attempt_receipt_view.sql',import.meta.url),'utf8'));
  const migrated=db.prepare('SELECT count(*) n FROM AnonymousAttemptReceiptIds WHERE attempt_id=?').get('legacy-id');
  assert.equal(migrated.n,1);
  assert.equal(db.prepare("SELECT type FROM sqlite_master WHERE name='AnonymousAttemptReceipts'").get().type,'view');

  const insert=db.prepare('INSERT INTO AnonymousAttemptReceipts(attempt_id,question_id,question_title,category,is_correct,answer_key) VALUES(?,?,?,?,?,?)');
  insert.run('new-id','L1-1','新题干','第一讲',0,'A');
  insert.run('new-id','L1-1','新题干','第一讲',0,'A');
  const row=db.prepare('SELECT * FROM AnonymousAttemptReceipts WHERE attempt_id=?').get('new-id');
  assert.equal(row.question_id,null);
  assert.equal(row.is_correct,null);
  assert.equal(db.prepare('SELECT count(*) n FROM AnonymousAttemptReceiptIds WHERE attempt_id=?').get('new-id').n,1);
  assert.equal(db.prepare('SELECT total_attempts FROM QuestionStats WHERE question_id=?').get('L1-1').total_attempts,2);
  db.close();
});
