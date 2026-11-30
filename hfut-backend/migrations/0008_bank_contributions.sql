-- 用户自愿提交的公开题库候选；不保存学习记录。
CREATE TABLE IF NOT EXISTS BankContributions (
 id TEXT NOT NULL UNIQUE,
 user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 contributor TEXT NOT NULL,
 question_count INTEGER NOT NULL,
 payload TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','review','merged','closed','cancelled')),
 pr_number INTEGER,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS qbank_bank_contribution_queue ON BankContributions(status,created_at);
CREATE INDEX IF NOT EXISTS qbank_bank_contribution_owner ON BankContributions(user_id,created_at);
CREATE TRIGGER IF NOT EXISTS qbank_bank_contribution_live_user BEFORE INSERT ON BankContributions
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'account not active'); END;
CREATE TRIGGER IF NOT EXISTS qbank_bank_contribution_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM BankContributions WHERE user_id=OLD.id; END;
