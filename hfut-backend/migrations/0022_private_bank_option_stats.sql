ALTER TABLE PrivateBankAttemptReceipts ADD COLUMN answer_key TEXT;
CREATE INDEX IF NOT EXISTS idx_private_bank_attempts_answer_key
ON PrivateBankAttemptReceipts(bank_id, question_id, answer_key)
WHERE is_correct=0 AND answer_key IS NOT NULL;
