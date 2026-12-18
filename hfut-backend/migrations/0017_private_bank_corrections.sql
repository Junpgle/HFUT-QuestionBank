CREATE TABLE IF NOT EXISTS PrivateBankCorrections (
  id TEXT PRIMARY KEY,
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('answer','explanation','both','question')),
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved','dismissed','cancelled')),
  bank_version INTEGER NOT NULL DEFAULT 1,
  payload_ciphertext BLOB NOT NULL,
  payload_iv BLOB NOT NULL,
  payload_public_key BLOB NOT NULL,
  payload_salt BLOB NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_private_bank_corrections_bank
  ON PrivateBankCorrections(bank_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_private_bank_corrections_user
  ON PrivateBankCorrections(user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_private_bank_corrections_open_unique
  ON PrivateBankCorrections(user_id, bank_id, question_id)
  WHERE status = 'open';
