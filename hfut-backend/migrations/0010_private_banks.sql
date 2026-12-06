-- Private question banks live only in D1. One row stores one complete bank payload.
-- Keep payload_json below 1.75 MB so the row remains safely below D1's 2 MB row limit.
CREATE TABLE IF NOT EXISTS PrivateBanks (
  bank_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '其他',
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '🔒',
  question_count INTEGER NOT NULL CHECK(question_count > 0),
  version INTEGER NOT NULL DEFAULT 1 CHECK(version > 0),
  lectures_json TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  payload_bytes INTEGER NOT NULL CHECK(payload_bytes > 0 AND payload_bytes <= 1750000),
  payload_sha256 TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS PrivateInviteCodes (
  invite_id TEXT PRIMARY KEY,
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL UNIQUE,
  max_uses INTEGER CHECK(max_uses IS NULL OR max_uses > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK(used_count >= 0),
  expires_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_private_invites_bank ON PrivateInviteCodes(bank_id,created_at);

CREATE TABLE IF NOT EXISTS PrivateBankGrants (
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  invite_id TEXT NOT NULL REFERENCES PrivateInviteCodes(invite_id),
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TEXT,
  PRIMARY KEY(user_id,bank_id)
);
CREATE INDEX IF NOT EXISTS idx_private_bank_grants_bank ON PrivateBankGrants(bank_id,revoked_at);

CREATE TRIGGER IF NOT EXISTS qbank_private_grant_active_insert
BEFORE INSERT ON PrivateBankGrants
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
  OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN
  SELECT RAISE(ABORT,'account not active');
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_grant_active_update
BEFORE UPDATE ON PrivateBankGrants
WHEN NEW.revoked_at IS NULL AND (
  NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
  OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
)
BEGIN
  SELECT RAISE(ABORT,'account not active');
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_grant_account_delete
BEFORE DELETE ON Users
BEGIN
  DELETE FROM PrivateBankGrants WHERE user_id=OLD.id;
END;

-- Temporary upload staging only. Successful uploads assemble the complete payload
-- into one PrivateBanks row and immediately delete these chunks.
CREATE TABLE IF NOT EXISTS PrivateBankUploadChunks (
  upload_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  chunk_text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(upload_id,chunk_index)
);
CREATE INDEX IF NOT EXISTS idx_private_bank_upload_chunks_created ON PrivateBankUploadChunks(created_at);
