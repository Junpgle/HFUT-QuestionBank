-- Private-bank aggregate error ranking.
-- D1 stores bank/question IDs, random attempt IDs, correctness, timestamps and a per-bank pseudonymous user hash.
-- It does not store raw account IDs, question text, options, standard answers or free-text user answers.
CREATE TABLE IF NOT EXISTS PrivateBankAttemptReceipts (
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  attempt_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  user_hash TEXT NOT NULL CHECK(length(user_hash)=64),
  is_correct INTEGER NOT NULL CHECK(is_correct IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(bank_id,attempt_id)
);
CREATE INDEX IF NOT EXISTS idx_private_bank_attempts_ranking
ON PrivateBankAttemptReceipts(bank_id,question_id);

-- Question IDs can be reassigned when a private bank is replaced; old aggregates must not follow the new content.
CREATE TRIGGER IF NOT EXISTS qbank_private_bank_stats_reset_after_version_update
AFTER UPDATE OF version ON PrivateBanks
WHEN OLD.version<>NEW.version
BEGIN
  DELETE FROM PrivateBankAttemptReceipts WHERE bank_id=NEW.bank_id;
END;
