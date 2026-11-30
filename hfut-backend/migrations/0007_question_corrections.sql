-- Apply after 0006. Only explicitly submitted feedback is stored; study history is never included.
CREATE TABLE IF NOT EXISTS QuestionCorrections (
 id TEXT NOT NULL UNIQUE,
 user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
 subject TEXT NOT NULL,
 question_id TEXT NOT NULL,
 stem TEXT NOT NULL,
 original TEXT NOT NULL,
 proposed TEXT NOT NULL,
 reason TEXT NOT NULL,
 contributor TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','review','merged','closed','conflict','cancelled')),
 batch_key TEXT,
 pr_number INTEGER,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS qbank_correction_queue ON QuestionCorrections(status,subject,created_at);
CREATE INDEX IF NOT EXISTS qbank_correction_owner ON QuestionCorrections(user_id,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS qbank_correction_pending_question ON QuestionCorrections(user_id,subject,question_id)
 WHERE status IN ('pending','processing','review');
CREATE TRIGGER IF NOT EXISTS qbank_correction_live_user BEFORE INSERT ON QuestionCorrections
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'account not active'); END;
CREATE TRIGGER IF NOT EXISTS qbank_correction_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM QuestionCorrections WHERE user_id=OLD.id; END;
