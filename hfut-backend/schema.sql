-- ==========================================
-- 1. 基础用户与配置 (与线上 D1 hfut-db 同步)
-- ==========================================

-- 用户表
CREATE TABLE IF NOT EXISTS Users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT,
    password_hash TEXT NOT NULL,
    token_version INTEGER NOT NULL DEFAULT 0, -- bump after password reset to revoke JWT
    email_verified INTEGER DEFAULT 0, -- 0:未验证, 1:已验证
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    salt TEXT,
    is_legacy INTEGER DEFAULT 0,
    leancloud_id TEXT,
    updated_at TEXT,
    verification_code TEXT,
    code_expires_at INTEGER
);

-- 系统配置表 (用于版本检查等配置)
CREATE TABLE IF NOT EXISTS SystemConfig (
    key TEXT PRIMARY KEY,   -- 例如 "app_version"
    value TEXT,             -- 例如 "5.2.6"
    changelog TEXT,         -- 更新日志
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 在线状态表
CREATE TABLE IF NOT EXISTS UserPresence (
    user_id INTEGER PRIMARY KEY,
    last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 2. 刷题核心数据
-- ==========================================

-- 错题统计表 (记录全站题目数据)
CREATE TABLE IF NOT EXISTS QuestionStats (
    question_id TEXT PRIMARY KEY, -- 例如 "L1-5"
    question_title TEXT,
    category TEXT,
    error_count INTEGER DEFAULT 0,
    total_attempts INTEGER DEFAULT 0,
    option_stats TEXT, -- 存 JSON 字符串 {"A":10, "B":5}
    leancloud_id TEXT
);

-- 用户个人进度表
CREATE TABLE IF NOT EXISTS UserProgress (
    user_id INTEGER PRIMARY KEY,
    brushed_ids TEXT,    -- JSON Array "[...]"
    wrong_ids TEXT,      -- JSON Array
    mastered_ids TEXT,   -- JSON Array
    memorized_ids TEXT,  -- JSON Array
    history TEXT,        -- JSON Array (最近历史)
    patched_v2 INTEGER DEFAULT 0, -- 故障补录标记 (0或1)
    updated_at TIMESTAMP,
    leancloud_user_id TEXT,
    favorite_ids TEXT    -- JSON Array
);

-- ==========================================
-- 3. 社交互动 (评论与解析)
-- ==========================================

-- 题目评论表
CREATE TABLE IF NOT EXISTS Comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    likes INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leancloud_author_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_comments_qid ON Comments(question_id);

-- 评论点赞记录表
CREATE TABLE IF NOT EXISTS CommentLikes (
    user_id INTEGER NOT NULL,
    comment_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leancloud_user_id TEXT,
    leancloud_comment_id TEXT,
    PRIMARY KEY (user_id, comment_id) -- 联合主键，防止重复点赞
);

-- 用户解析表
CREATE TABLE IF NOT EXISTS Explanations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    votes INTEGER DEFAULT 0, -- 点赞数
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leancloud_author_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_explanations_qid ON Explanations(question_id);

-- 解析点赞记录表
CREATE TABLE IF NOT EXISTS ExplanationLikes (
    user_id INTEGER NOT NULL,
    explanation_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leancloud_user_id TEXT,
    leancloud_explanation_id TEXT,
    PRIMARY KEY (user_id, explanation_id)
);

-- HFUT-CS-Online extension progress: separate from Question-Bank UserProgress.
-- Use an optimistic version counter to protect concurrent device merges.
CREATE TABLE IF NOT EXISTS SiteSyncState (
    user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
    payload TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Independent email password reset flow. Codes are stored as keyed HMAC hashes.
-- Does not reuse Users.verification_code (registration-only).
CREATE TABLE IF NOT EXISTS PasswordResetRequests (
    user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_sent_at INTEGER NOT NULL,
    window_start INTEGER NOT NULL,
    window_count INTEGER NOT NULL DEFAULT 1
);

-- HMAC of Cloudflare-provided IP + JWT_SECRET, not plaintext IP addresses.
CREATE TABLE IF NOT EXISTS PasswordResetIpRate (
    ip_hash TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    requests INTEGER NOT NULL DEFAULT 0
);

-- Independent smart-learning event log.
CREATE TABLE IF NOT EXISTS LearningEvents (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  event_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  UNIQUE(user_id,subject,event_id)
);
CREATE INDEX IF NOT EXISTS idx_learning_events_pull ON LearningEvents(user_id,subject,seq);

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

-- Apply after 0006. Only explicitly submitted feedback is stored; study history is never included.
CREATE TABLE IF NOT EXISTS QuestionCorrections (
 id TEXT NOT NULL UNIQUE,
 user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
 subject TEXT NOT NULL,
 question_id TEXT NOT NULL,
 stem TEXT NOT NULL,
 original TEXT NOT NULL,
 proposed TEXT NOT NULL,
 reason TEXT NOT NULL,
 contributor TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','review','merged','closed','conflict','cancelled')),
 batch_key TEXT,
 pr_number INTEGER,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS qbank_correction_queue ON QuestionCorrections(status,subject,created_at);
CREATE INDEX IF NOT EXISTS qbank_correction_owner ON QuestionCorrections(user_id,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS qbank_correction_pending_question ON QuestionCorrections(user_id,subject,question_id)
 WHERE status IN ('pending','processing','review');
CREATE TRIGGER IF NOT EXISTS qbank_correction_live_user BEFORE INSERT ON QuestionCorrections
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'account not active'); END;
CREATE TRIGGER IF NOT EXISTS qbank_correction_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM QuestionCorrections WHERE user_id=OLD.id; END;


-- Private question banks: one complete payload per D1 row, gated by account-bound invite grants.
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
  has_ai_explanation INTEGER NOT NULL DEFAULT 0 CHECK(has_ai_explanation IN (0,1)),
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

-- Private-bank aggregate error ranking. Only question IDs and pseudonymous per-bank user hashes are stored.
-- No question text, options, answers, or account identifiers leave the encrypted Worker.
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


-- 删除题库时清理所有用户的题目编号进度、匿名历史和智能学习事件。
-- 题库正文不在这些表中；仅按 PRV-<bank_id>- 前缀清理关联记录。
CREATE TRIGGER IF NOT EXISTS qbank_private_grant_revoke_sessions
AFTER UPDATE OF revoked_at ON PrivateBankGrants
WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL
BEGIN
  DELETE FROM PrivateBankSessions WHERE user_id=NEW.user_id AND bank_id=NEW.bank_id;
END;

CREATE TABLE IF NOT EXISTS InternalPrivateBankScrub (
  bank_id TEXT PRIMARY KEY
);

-- User-to-private-bank index for targeted cleanup of the legacy JSON progress snapshot.
CREATE TABLE IF NOT EXISTS PrivateBankProgressRefs (
  bank_id TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  PRIMARY KEY (bank_id, user_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS idx_private_bank_progress_refs_user
  ON PrivateBankProgressRefs(user_id);

CREATE TABLE IF NOT EXISTS PrivateBankProgressIndexState (
  id INTEGER PRIMARY KEY CHECK(id=1),
  backfilled_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO PrivateBankProgressRefs(bank_id,user_id)
SELECT DISTINCT substr(question_id,5,instr(question_id,'-Q')-5),user_id
FROM (
  SELECT user_id,CAST(j.value AS TEXT) AS question_id FROM UserProgress up,json_each(CASE WHEN json_valid(up.brushed_ids) THEN up.brushed_ids ELSE '[]' END) j
  UNION ALL SELECT user_id,CAST(j.value AS TEXT) FROM UserProgress up,json_each(CASE WHEN json_valid(up.wrong_ids) THEN up.wrong_ids ELSE '[]' END) j
  UNION ALL SELECT user_id,CAST(j.value AS TEXT) FROM UserProgress up,json_each(CASE WHEN json_valid(up.mastered_ids) THEN up.mastered_ids ELSE '[]' END) j
  UNION ALL SELECT user_id,CAST(j.value AS TEXT) FROM UserProgress up,json_each(CASE WHEN json_valid(up.memorized_ids) THEN up.memorized_ids ELSE '[]' END) j
  UNION ALL SELECT user_id,CAST(j.value AS TEXT) FROM UserProgress up,json_each(CASE WHEN json_valid(up.favorite_ids) THEN up.favorite_ids ELSE '[]' END) j
  UNION ALL SELECT user_id,CASE WHEN json_valid(j.value) THEN json_extract(j.value,'$.questionId') END
    FROM UserProgress up,json_each(CASE WHEN json_valid(up.history) THEN up.history ELSE '[]' END) j
) ids
WHERE NOT EXISTS (SELECT 1 FROM PrivateBankProgressIndexState WHERE id=1)
  AND typeof(question_id)='text' AND question_id GLOB 'PRV-*-Q[1-9]*'
  AND instr(question_id,'-Q')>5
  AND substr(question_id,instr(question_id,'-Q')+2) NOT GLOB '*[^0-9]*';
INSERT OR IGNORE INTO PrivateBankProgressIndexState(id) VALUES(1);

CREATE TRIGGER IF NOT EXISTS qbank_private_progress_refs_after_insert
AFTER INSERT ON UserProgress
BEGIN
  INSERT OR IGNORE INTO PrivateBankProgressRefs(bank_id,user_id)
  SELECT DISTINCT substr(question_id,5,instr(question_id,'-Q')-5),NEW.user_id
  FROM (
    SELECT CAST(j.value AS TEXT) AS question_id FROM json_each(CASE WHEN json_valid(NEW.brushed_ids) THEN NEW.brushed_ids ELSE '[]' END) j
    UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.wrong_ids) THEN NEW.wrong_ids ELSE '[]' END) j
    UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.mastered_ids) THEN NEW.mastered_ids ELSE '[]' END) j
    UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.memorized_ids) THEN NEW.memorized_ids ELSE '[]' END) j
    UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.favorite_ids) THEN NEW.favorite_ids ELSE '[]' END) j
    UNION ALL SELECT CASE WHEN json_valid(j.value) THEN json_extract(j.value,'$.questionId') END
      FROM json_each(CASE WHEN json_valid(NEW.history) THEN NEW.history ELSE '[]' END) j
  ) ids
  WHERE typeof(question_id)='text' AND question_id GLOB 'PRV-*-Q[1-9]*'
    AND instr(question_id,'-Q')>5
    AND substr(question_id,instr(question_id,'-Q')+2) NOT GLOB '*[^0-9]*';
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_progress_refs_after_update
AFTER UPDATE OF brushed_ids,wrong_ids,mastered_ids,memorized_ids,favorite_ids,history ON UserProgress
BEGIN
  DELETE FROM PrivateBankProgressRefs
  WHERE user_id=OLD.user_id
    AND (OLD.user_id<>NEW.user_id OR bank_id NOT IN (
      SELECT DISTINCT substr(question_id,5,instr(question_id,'-Q')-5)
      FROM (
        SELECT CAST(j.value AS TEXT) AS question_id FROM json_each(CASE WHEN json_valid(NEW.brushed_ids) THEN NEW.brushed_ids ELSE '[]' END) j
        UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.wrong_ids) THEN NEW.wrong_ids ELSE '[]' END) j
        UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.mastered_ids) THEN NEW.mastered_ids ELSE '[]' END) j
        UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.memorized_ids) THEN NEW.memorized_ids ELSE '[]' END) j
        UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.favorite_ids) THEN NEW.favorite_ids ELSE '[]' END) j
        UNION ALL SELECT CASE WHEN json_valid(j.value) THEN json_extract(j.value,'$.questionId') END
          FROM json_each(CASE WHEN json_valid(NEW.history) THEN NEW.history ELSE '[]' END) j
      ) ids
      WHERE typeof(question_id)='text' AND question_id GLOB 'PRV-*-Q[1-9]*'
        AND instr(question_id,'-Q')>5
        AND substr(question_id,instr(question_id,'-Q')+2) NOT GLOB '*[^0-9]*'
    ));
  INSERT OR IGNORE INTO PrivateBankProgressRefs(bank_id,user_id)
  SELECT DISTINCT substr(question_id,5,instr(question_id,'-Q')-5),NEW.user_id
  FROM (
    SELECT CAST(j.value AS TEXT) AS question_id FROM json_each(CASE WHEN json_valid(NEW.brushed_ids) THEN NEW.brushed_ids ELSE '[]' END) j
    UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.wrong_ids) THEN NEW.wrong_ids ELSE '[]' END) j
    UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.mastered_ids) THEN NEW.mastered_ids ELSE '[]' END) j
    UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.memorized_ids) THEN NEW.memorized_ids ELSE '[]' END) j
    UNION ALL SELECT CAST(j.value AS TEXT) FROM json_each(CASE WHEN json_valid(NEW.favorite_ids) THEN NEW.favorite_ids ELSE '[]' END) j
    UNION ALL SELECT CASE WHEN json_valid(j.value) THEN json_extract(j.value,'$.questionId') END
      FROM json_each(CASE WHEN json_valid(NEW.history) THEN NEW.history ELSE '[]' END) j
  ) ids
  WHERE typeof(question_id)='text' AND question_id GLOB 'PRV-*-Q[1-9]*'
    AND instr(question_id,'-Q')>5
    AND substr(question_id,instr(question_id,'-Q')+2) NOT GLOB '*[^0-9]*';
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_progress_refs_after_delete
AFTER DELETE ON UserProgress
BEGIN
  DELETE FROM PrivateBankProgressRefs WHERE user_id=OLD.user_id;
END;

DROP TRIGGER IF EXISTS qbank_private_bank_delete_data;
CREATE TRIGGER qbank_private_bank_delete_data
BEFORE DELETE ON PrivateBanks
BEGIN
  INSERT OR IGNORE INTO InternalPrivateBankScrub(bank_id) VALUES(OLD.bank_id);
  DELETE FROM LearningEvents WHERE subject='private-'||OLD.bank_id;
  UPDATE UserProgress
  SET
    brushed_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.brushed_ids) THEN UserProgress.brushed_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    wrong_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.wrong_ids) THEN UserProgress.wrong_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    mastered_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.mastered_ids) THEN UserProgress.mastered_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    memorized_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.memorized_ids) THEN UserProgress.memorized_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    favorite_ids=COALESCE((SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(UserProgress.favorite_ids) THEN UserProgress.favorite_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]'),
    history=COALESCE((SELECT json_group_array(json(value)) FROM json_each(CASE WHEN json_valid(UserProgress.history) THEN UserProgress.history ELSE '[]' END) WHERE json_extract(value,'$.questionId') IS NULL OR substr(json_extract(value,'$.questionId'),1,length('PRV-'||OLD.bank_id||'-Q'))<>'PRV-'||OLD.bank_id||'-Q'),'[]')
  WHERE user_id IN (SELECT user_id FROM PrivateBankProgressRefs WHERE bank_id=OLD.bank_id);
  DELETE FROM PrivateBankProgressRefs WHERE bank_id=OLD.bank_id;
  DELETE FROM InternalPrivateBankScrub WHERE bank_id=OLD.bank_id;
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

-- Community bank contribution queue. Runtime migrations add account lifecycle guards.
CREATE TABLE IF NOT EXISTS BankContributions (
 id TEXT NOT NULL UNIQUE,
 user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 contributor TEXT NOT NULL,
 question_count INTEGER NOT NULL,
 payload TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','review','merged','closed','cancelled')),
 pr_number INTEGER,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS qbank_bank_contribution_queue ON BankContributions(status,created_at);
CREATE INDEX IF NOT EXISTS qbank_bank_contribution_owner ON BankContributions(user_id,created_at);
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

-- D1 read optimization indexes; site totals are installed by migrations 0003 and 0012.
CREATE INDEX IF NOT EXISTS idx_learning_events_subject ON LearningEvents(subject);
CREATE INDEX IF NOT EXISTS idx_user_presence_last_seen ON UserPresence(last_seen);
CREATE INDEX IF NOT EXISTS idx_private_bank_sessions_bank_user ON PrivateBankSessions(bank_id,user_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_sessions_user ON PrivateBankSessions(user_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_grants_invite ON PrivateBankGrants(invite_id);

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

CREATE TABLE IF NOT EXISTS SiteFeedback (
 id TEXT NOT NULL UNIQUE,
 user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
 type TEXT NOT NULL CHECK(type IN ('bug','feature','other')),
 title TEXT NOT NULL,
 description TEXT NOT NULL,
 steps TEXT NOT NULL DEFAULT '',
 page_path TEXT NOT NULL DEFAULT '',
 environment TEXT NOT NULL DEFAULT '',
 contributor TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','open','closed','failed','cancelled')),
 batch_key TEXT,
 issue_number INTEGER,
 replies_json TEXT NOT NULL DEFAULT '[]',
 reply_count INTEGER NOT NULL DEFAULT 0,
 latest_reply_at TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS qbank_feedback_queue ON SiteFeedback(status,created_at);
CREATE INDEX IF NOT EXISTS qbank_feedback_owner ON SiteFeedback(user_id,created_at);
CREATE TRIGGER IF NOT EXISTS qbank_feedback_live_user BEFORE INSERT ON SiteFeedback
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'account not active'); END;
CREATE TRIGGER IF NOT EXISTS qbank_feedback_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM SiteFeedback WHERE user_id=OLD.id; END;
