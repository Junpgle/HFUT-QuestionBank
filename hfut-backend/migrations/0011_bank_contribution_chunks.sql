-- Large community submissions are split on complete question boundaries.
-- Each chunk stays far below D1's 2 MB row limit; parent deletion cascades cleanup.
CREATE TABLE IF NOT EXISTS BankContributionChunks (
 contribution_id TEXT NOT NULL REFERENCES BankContributions(id) ON DELETE CASCADE,
 chunk_index INTEGER NOT NULL CHECK(chunk_index >= 0 AND chunk_index < 32),
 question_count INTEGER NOT NULL CHECK(question_count > 0),
 payload TEXT NOT NULL,
 payload_bytes INTEGER NOT NULL CHECK(payload_bytes > 0 AND payload_bytes <= 300000),
 sha256 TEXT NOT NULL CHECK(length(sha256) = 64),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(contribution_id,chunk_index)
);
CREATE INDEX IF NOT EXISTS qbank_bank_contribution_chunks_owner
ON BankContributionChunks(contribution_id,chunk_index);
