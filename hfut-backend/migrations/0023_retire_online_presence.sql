-- Retire real-time online presence: the product now reports daily visitors instead.
-- Recreate account cleanup without the obsolete UserPresence table reference.
DROP TRIGGER IF EXISTS qbank_account_delete_cleanup;
DROP TRIGGER IF EXISTS qbank_live_presence_insert;
DROP TRIGGER IF EXISTS qbank_withdraw_presence_insert;
DROP TRIGGER IF EXISTS qbank_withdraw_presence_update;
DROP TRIGGER IF EXISTS qbank_mode_userpresence_insert;
DROP TRIGGER IF EXISTS qbank_mode_userpresence_update;

CREATE TRIGGER IF NOT EXISTS qbank_account_delete_cleanup BEFORE DELETE ON Users
BEGIN
  DELETE FROM CommentLikes WHERE user_id=OLD.id OR comment_id IN (SELECT id FROM Comments WHERE user_id=OLD.id);
  DELETE FROM ExplanationLikes WHERE user_id=OLD.id OR explanation_id IN (SELECT id FROM Explanations WHERE user_id=OLD.id);
  DELETE FROM Comments WHERE user_id=OLD.id;
  DELETE FROM Explanations WHERE user_id=OLD.id;
  DELETE FROM UserProgress WHERE user_id=OLD.id;
  DELETE FROM SiteSyncState WHERE user_id=OLD.id;
  DELETE FROM LearningEvents WHERE user_id=OLD.id;
  DELETE FROM QuestionAttemptReceipts WHERE user_id=OLD.id;
  DELETE FROM PasswordResetRequests WHERE user_id=OLD.id;
  DELETE FROM AccountConsents WHERE user_id=OLD.id;
  DELETE FROM AccountDeleteRate WHERE user_id=OLD.id;
END;

DROP INDEX IF EXISTS idx_user_presence_last_seen;
DROP TABLE IF EXISTS UserPresence;

-- The shared snapshot no longer maintains an online count or refresh timestamp.
ALTER TABLE SiteMetricTotals DROP COLUMN online_count;
ALTER TABLE SiteMetricTotals DROP COLUMN online_refreshed_at;

