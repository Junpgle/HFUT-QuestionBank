-- The covering index starts with (bank_id, question_id) and includes every
-- additional column used by the current private-bank ranking aggregate.
-- Keep the partial answer-key index and the (bank_id, attempt_id) PK index.
DROP INDEX IF EXISTS idx_private_bank_attempts_ranking;
