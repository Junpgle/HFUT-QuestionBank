-- Account privacy and atomic deletion. Apply after all preceding migrations.
CREATE TABLE IF NOT EXISTS AccountConsents (
  user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
  policy_version TEXT NOT NULL,
  terms_accepted_at TEXT NOT NULL,
  transfer_accepted_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS AccountDeleteRate (
  user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
-- The legacy tables do not declare foreign keys. A single DELETE on Users
-- executes all cleanup in the same SQLite transaction, including on D1.
CREATE TRIGGER IF NOT EXISTS qbank_account_delete_cleanup BEFORE DELETE ON Users
BEGIN
  DELETE FROM CommentLikes WHERE user_id=OLD.id OR comment_id IN (SELECT id FROM Comments WHERE user_id=OLD.id);
  DELETE FROM ExplanationLikes WHERE user_id=OLD.id OR explanation_id IN (SELECT id FROM Explanations WHERE user_id=OLD.id);
  DELETE FROM Comments WHERE user_id=OLD.id;
  DELETE FROM Explanations WHERE user_id=OLD.id;
  DELETE FROM UserPresence WHERE user_id=OLD.id;
  DELETE FROM UserProgress WHERE user_id=OLD.id;
  DELETE FROM SiteSyncState WHERE user_id=OLD.id;
  DELETE FROM LearningEvents WHERE user_id=OLD.id;
  DELETE FROM QuestionAttemptReceipts WHERE user_id=OLD.id;
  DELETE FROM PasswordResetRequests WHERE user_id=OLD.id;
  DELETE FROM AccountConsents WHERE user_id=OLD.id;
  DELETE FROM AccountDeleteRate WHERE user_id=OLD.id;
END;
-- Block in-flight legacy heartbeat/progress inserts after the account disappears.
CREATE TRIGGER IF NOT EXISTS qbank_live_presence_insert BEFORE INSERT ON UserPresence
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id)
BEGIN SELECT RAISE(ABORT,'account no longer exists'); END;
CREATE TRIGGER IF NOT EXISTS qbank_live_progress_insert BEFORE INSERT ON UserProgress
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id)
BEGIN SELECT RAISE(ABORT,'account no longer exists'); END;
