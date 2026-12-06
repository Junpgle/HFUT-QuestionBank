-- 私有题库只在 D1 保存加密后的完整正文；每个题库一行。
-- 密文使用 BLOB，避免 Base64 膨胀；正文明文上限为 1,750,000 UTF-8 字节。
CREATE TABLE IF NOT EXISTS PrivateBanks (
  bank_id TEXT PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '其他',
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '🔒',
  question_count INTEGER NOT NULL CHECK(question_count > 0 AND question_count <= 10000),
  version INTEGER NOT NULL DEFAULT 1 CHECK(version > 0),
  payload_ciphertext BLOB NOT NULL,
  payload_iv BLOB NOT NULL CHECK(length(payload_iv)=12),
  wrapped_content_key BLOB NOT NULL CHECK(length(wrapped_content_key)=48),
  upload_public_key BLOB NOT NULL CHECK(length(upload_public_key)=65),
  upload_salt BLOB NOT NULL CHECK(length(upload_salt)=16),
  upload_wrap_iv BLOB NOT NULL CHECK(length(upload_wrap_iv)=12),
  payload_bytes INTEGER NOT NULL CHECK(payload_bytes > 0 AND payload_bytes <= 1750000),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_private_banks_owner ON PrivateBanks(owner_id,is_active,updated_at);

CREATE TABLE IF NOT EXISTS PrivateInviteCodes (
  invite_id TEXT PRIMARY KEY,
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL UNIQUE,
  invite_type TEXT NOT NULL CHECK(invite_type IN ('dynamic','static')),
  max_uses INTEGER CHECK(max_uses IS NULL OR max_uses > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK(used_count >= 0 AND (max_uses IS NULL OR used_count <= max_uses)),
  expires_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_private_invites_bank ON PrivateInviteCodes(bank_id,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_private_invites_one_active_dynamic
ON PrivateInviteCodes(bank_id) WHERE invite_type='dynamic' AND revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS PrivateBankGrants (
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  invite_id TEXT NOT NULL REFERENCES PrivateInviteCodes(invite_id) ON DELETE CASCADE,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TEXT,
  PRIMARY KEY(user_id,bank_id)
);
CREATE INDEX IF NOT EXISTS idx_private_bank_grants_bank ON PrivateBankGrants(bank_id,revoked_at);

-- 一次性读取会话：仅保存随机会话 ID 的摘要，过期记录由 Worker 定时清理。
CREATE TABLE IF NOT EXISTS PrivateBankSessions (
  session_id_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_private_bank_sessions_expiry ON PrivateBankSessions(expires_at);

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

CREATE TRIGGER IF NOT EXISTS qbank_private_grant_revoke_cleanup
AFTER UPDATE OF revoked_at ON PrivateBankGrants
WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL
BEGIN
  DELETE FROM LearningEvents WHERE user_id=NEW.user_id AND subject='private-'||NEW.bank_id;
  DELETE FROM PrivateBankSessions WHERE user_id=NEW.user_id AND bank_id=NEW.bank_id;
  UPDATE UserProgress
  SET
    brushed_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.brushed_ids) THEN UserProgress.brushed_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))<>'PRV-'||NEW.bank_id||'-Q'),'[]'),
    wrong_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.wrong_ids) THEN UserProgress.wrong_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))<>'PRV-'||NEW.bank_id||'-Q'),'[]'),
    mastered_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.mastered_ids) THEN UserProgress.mastered_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))<>'PRV-'||NEW.bank_id||'-Q'),'[]'),
    memorized_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.memorized_ids) THEN UserProgress.memorized_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))<>'PRV-'||NEW.bank_id||'-Q'),'[]'),
    favorite_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.favorite_ids) THEN UserProgress.favorite_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))<>'PRV-'||NEW.bank_id||'-Q'),'[]'),
    history=COALESCE((SELECT json_group_array(json(value)) FROM json_each(CASE WHEN json_valid(UserProgress.history) THEN UserProgress.history ELSE '[]' END) WHERE json_extract(value,'$.questionId') IS NULL OR substr(json_extract(value,'$.questionId'),1,length('PRV-'||NEW.bank_id||'-Q'))<>'PRV-'||NEW.bank_id||'-Q'),'[]')
  WHERE user_id=NEW.user_id AND (
    EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.brushed_ids) THEN UserProgress.brushed_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))='PRV-'||NEW.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.wrong_ids) THEN UserProgress.wrong_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))='PRV-'||NEW.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.mastered_ids) THEN UserProgress.mastered_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))='PRV-'||NEW.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.memorized_ids) THEN UserProgress.memorized_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))='PRV-'||NEW.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.favorite_ids) THEN UserProgress.favorite_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||NEW.bank_id||'-Q'))='PRV-'||NEW.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.history) THEN UserProgress.history ELSE '[]' END) WHERE substr(COALESCE(json_extract(value,'$.questionId'),''),1,length('PRV-'||NEW.bank_id||'-Q'))='PRV-'||NEW.bank_id||'-Q')
  );
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_bank_delete_data
BEFORE DELETE ON PrivateBanks
BEGIN
  DELETE FROM LearningEvents WHERE subject='private-'||OLD.bank_id;
  UPDATE UserProgress
  SET
    brushed_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.brushed_ids) THEN UserProgress.brushed_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    wrong_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.wrong_ids) THEN UserProgress.wrong_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    mastered_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.mastered_ids) THEN UserProgress.mastered_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    memorized_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.memorized_ids) THEN UserProgress.memorized_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    favorite_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.favorite_ids) THEN UserProgress.favorite_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    history=COALESCE((SELECT json_group_array(json(value)) FROM json_each(CASE WHEN json_valid(UserProgress.history) THEN UserProgress.history ELSE '[]' END) WHERE json_extract(value,'$.questionId') IS NULL OR substr(json_extract(value,'$.questionId'),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]')
  WHERE
    EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.brushed_ids) THEN UserProgress.brushed_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.wrong_ids) THEN UserProgress.wrong_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.mastered_ids) THEN UserProgress.mastered_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.memorized_ids) THEN UserProgress.memorized_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.favorite_ids) THEN UserProgress.favorite_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.history) THEN UserProgress.history ELSE '[]' END) WHERE substr(COALESCE(json_extract(value,'$.questionId'),''),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q');
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_grant_account_delete
BEFORE DELETE ON Users
BEGIN
  DELETE FROM LearningEvents WHERE subject IN (SELECT 'private-'||bank_id FROM PrivateBanks WHERE owner_id=OLD.id);
  DELETE FROM LearningEvents WHERE user_id=OLD.id AND subject LIKE 'private-%';
  DELETE FROM PrivateBankGrants WHERE user_id=OLD.id;
  DELETE FROM PrivateBanks WHERE owner_id=OLD.id;
  DELETE FROM PrivateBankSessions WHERE user_id=OLD.id;
END;
