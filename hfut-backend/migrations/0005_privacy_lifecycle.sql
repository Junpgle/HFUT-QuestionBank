-- Apply after 0004. Existing users are not deemed to have consented.
CREATE TABLE IF NOT EXISTS AccountPrivacyWithdrawals (
 user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
 scope TEXT NOT NULL CHECK(scope IN ('all','transfer')),
 withdrawn_at TEXT NOT NULL,
 resumed_at TEXT
);
-- Stop in-flight writes once a withdrawal transaction commits. Rights requests
-- use independent account endpoints; exports and deletions are not blocked.
CREATE TRIGGER IF NOT EXISTS qbank_withdraw_presence_insert BEFORE INSERT ON UserPresence
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
CREATE TRIGGER IF NOT EXISTS qbank_withdraw_progress_insert BEFORE INSERT ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
CREATE TRIGGER IF NOT EXISTS qbank_withdraw_progress_update BEFORE UPDATE ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
CREATE TRIGGER IF NOT EXISTS qbank_withdraw_presence_update BEFORE UPDATE ON UserPresence
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
CREATE TRIGGER IF NOT EXISTS qbank_withdraw_learning_insert BEFORE INSERT ON LearningEvents
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
CREATE TRIGGER IF NOT EXISTS qbank_withdraw_attempt_insert BEFORE INSERT ON QuestionAttemptReceipts
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
CREATE TRIGGER IF NOT EXISTS qbank_withdraw_site_insert BEFORE INSERT ON SiteSyncState
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
CREATE TRIGGER IF NOT EXISTS qbank_withdraw_site_update BEFORE UPDATE ON SiteSyncState
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
