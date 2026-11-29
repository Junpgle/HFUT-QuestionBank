-- Apply after 0005. No existing account is assumed to have selected a learning mode.
CREATE TABLE IF NOT EXISTS AccountLearningPreferences (
 user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
 mode TEXT NOT NULL CHECK(mode IN ('local','cloud')),
 share_stats INTEGER NOT NULL CHECK(share_stats IN (0,1)),
 stats_epoch TEXT,
 updated_at TEXT NOT NULL
);
-- A receipt is only a random per-attempt deduplication ID after transaction commit.
-- Question fields are consumed by the aggregate trigger and erased atomically.
CREATE TABLE IF NOT EXISTS AnonymousAttemptReceipts (
 attempt_id TEXT PRIMARY KEY NOT NULL,
 question_id TEXT, question_title TEXT, category TEXT, is_correct INTEGER, answer_key TEXT
);
CREATE TRIGGER IF NOT EXISTS qbank_count_anonymous_attempt AFTER INSERT ON AnonymousAttemptReceipts
WHEN NEW.question_id IS NOT NULL
BEGIN
  INSERT INTO QuestionStats(question_id,question_title,category,error_count,total_attempts,option_stats)
  VALUES(NEW.question_id,NEW.question_title,NEW.category,1-NEW.is_correct,1,
    CASE WHEN NEW.is_correct=0 THEN json_object(NEW.answer_key,1) ELSE '{}' END)
  ON CONFLICT(question_id) DO UPDATE SET
    error_count=error_count+excluded.error_count,
    total_attempts=total_attempts+1,
    question_title=CASE WHEN excluded.question_title<>'' THEN excluded.question_title ELSE question_title END,
    category=CASE WHEN excluded.category<>'' THEN excluded.category ELSE category END,
    option_stats=CASE WHEN NEW.is_correct=0 THEN json_set(
      COALESCE(option_stats,'{}'),'$."'||NEW.answer_key||'"',
      COALESCE(json_extract(option_stats,'$."'||NEW.answer_key||'"'),0)+1)
      ELSE option_stats END;
  UPDATE AnonymousAttemptReceipts SET question_id=NULL,question_title=NULL,category=NULL,is_correct=NULL,answer_key=NULL WHERE attempt_id=NEW.attempt_id;
END;
-- Seed deduplication from legacy IDs without incrementing aggregates.
INSERT OR IGNORE INTO AnonymousAttemptReceipts(attempt_id) SELECT attempt_id FROM QuestionAttemptReceipts;
CREATE TRIGGER IF NOT EXISTS qbank_mode_userprogress_insert BEFORE INSERT ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;
CREATE TRIGGER IF NOT EXISTS qbank_mode_userprogress_update BEFORE UPDATE ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;
CREATE TRIGGER IF NOT EXISTS qbank_mode_learningevents_insert BEFORE INSERT ON LearningEvents
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;
CREATE TRIGGER IF NOT EXISTS qbank_mode_sitesyncstate_insert BEFORE INSERT ON SiteSyncState
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;
CREATE TRIGGER IF NOT EXISTS qbank_mode_sitesyncstate_update BEFORE UPDATE ON SiteSyncState
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;
CREATE TRIGGER IF NOT EXISTS qbank_mode_userpresence_insert BEFORE INSERT ON UserPresence
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;
CREATE TRIGGER IF NOT EXISTS qbank_mode_userpresence_update BEFORE UPDATE ON UserPresence
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;
