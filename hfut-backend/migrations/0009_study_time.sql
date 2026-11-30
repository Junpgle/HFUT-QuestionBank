-- 每个用户每 UTC 日一份合并后的有效学习区间；账号注销时原子删除。
CREATE TABLE IF NOT EXISTS StudyTimeDays (
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  payload TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(user_id,day)
);
CREATE TRIGGER IF NOT EXISTS qbank_study_time_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM StudyTimeDays WHERE user_id=OLD.id; END;
CREATE TRIGGER IF NOT EXISTS qbank_study_time_active_insert BEFORE INSERT ON StudyTimeDays
WHEN NOT EXISTS(SELECT 1 FROM Users u JOIN AccountLearningPreferences p ON p.user_id=u.id WHERE u.id=NEW.user_id AND u.email_verified=1 AND p.mode='cloud')
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'cloud sync not active'); END;
CREATE TRIGGER IF NOT EXISTS qbank_study_time_active_update BEFORE UPDATE ON StudyTimeDays
WHEN NOT EXISTS(SELECT 1 FROM Users u JOIN AccountLearningPreferences p ON p.user_id=u.id WHERE u.id=NEW.user_id AND u.email_verified=1 AND p.mode='cloud')
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'cloud sync not active'); END;
