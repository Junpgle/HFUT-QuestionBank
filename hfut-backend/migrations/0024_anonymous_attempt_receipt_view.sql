-- Replace the transient-payload table with an insertable view backed by
-- opaque attempt IDs. This preserves deduplication while removing the UPDATE
-- that previously nulled five columns immediately after every INSERT.
DROP TRIGGER IF EXISTS qbank_count_anonymous_attempt;

CREATE TABLE IF NOT EXISTS AnonymousAttemptReceiptIds (
  attempt_id TEXT PRIMARY KEY NOT NULL
);
INSERT OR IGNORE INTO AnonymousAttemptReceiptIds(attempt_id)
SELECT attempt_id FROM AnonymousAttemptReceipts;

DROP TABLE AnonymousAttemptReceipts;

CREATE VIEW AnonymousAttemptReceipts AS
SELECT attempt_id,NULL AS question_id,NULL AS question_title,NULL AS category,
       NULL AS is_correct,NULL AS answer_key
FROM AnonymousAttemptReceiptIds;

CREATE TRIGGER qbank_count_anonymous_attempt INSTEAD OF INSERT ON AnonymousAttemptReceipts
BEGIN
  INSERT OR IGNORE INTO AnonymousAttemptReceiptIds(attempt_id) VALUES(NEW.attempt_id);
  INSERT INTO QuestionStats(question_id,question_title,category,error_count,total_attempts,option_stats)
  SELECT NEW.question_id,NEW.question_title,NEW.category,1-NEW.is_correct,1,
         CASE WHEN NEW.is_correct=0 THEN json_object(NEW.answer_key,1) ELSE '{}' END
  WHERE NEW.question_id IS NOT NULL AND changes()=1
  ON CONFLICT(question_id) DO UPDATE SET
    error_count=error_count+excluded.error_count,
    total_attempts=total_attempts+1,
    question_title=CASE WHEN excluded.question_title<>'' THEN excluded.question_title ELSE question_title END,
    category=CASE WHEN excluded.category<>'' THEN excluded.category ELSE category END,
    option_stats=CASE WHEN excluded.error_count>0 THEN json_set(
      COALESCE(option_stats,'{}'),'$."'||NEW.answer_key||'"',
      COALESCE(json_extract(option_stats,'$."'||NEW.answer_key||'"'),0)+1)
      ELSE option_stats END;
END;
