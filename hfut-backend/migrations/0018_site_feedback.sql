-- Apply after 0017. Only explicitly submitted public feedback is stored; study history is never included.
CREATE TABLE IF NOT EXISTS SiteFeedback (
 id TEXT NOT NULL UNIQUE,
 user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
 type TEXT NOT NULL CHECK(type IN ('bug','feature','other')),
 title TEXT NOT NULL,
 description TEXT NOT NULL,
 steps TEXT NOT NULL DEFAULT '',
 page_path TEXT NOT NULL DEFAULT '',
 environment TEXT NOT NULL DEFAULT '',
 contributor TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','open','closed','failed','cancelled')),
 batch_key TEXT,
 issue_number INTEGER,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS qbank_feedback_queue ON SiteFeedback(status,created_at);
CREATE INDEX IF NOT EXISTS qbank_feedback_owner ON SiteFeedback(user_id,created_at);
CREATE TRIGGER IF NOT EXISTS qbank_feedback_live_user BEFORE INSERT ON SiteFeedback
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'account not active'); END;
CREATE TRIGGER IF NOT EXISTS qbank_feedback_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM SiteFeedback WHERE user_id=OLD.id; END;
