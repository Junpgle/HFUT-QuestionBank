-- ==========================================
-- Qbank D1 数据库完整结构快照（与线上 hfut-db 及 migrations/0001..0020 保持一致）
-- 说明：本文件可独立初始化完整数据库；生产环境增量更新请按顺序执行 migrations/ 中尚未应用的迁移。
-- ==========================================

-- 1. 数据表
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

CREATE TABLE IF NOT EXISTS AccountLearningPreferences (
 user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
 mode TEXT NOT NULL CHECK(mode IN ('local','cloud')),
 share_stats INTEGER NOT NULL CHECK(share_stats IN (0,1)),
 stats_epoch TEXT,
 updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS AccountPrivacyWithdrawals (
 user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
 scope TEXT NOT NULL CHECK(scope IN ('all','transfer')),
 withdrawn_at TEXT NOT NULL,
 resumed_at TEXT
);

-- Keep only opaque deduplication IDs at rest. The write view exposes transient
-- fields to an INSTEAD OF trigger, which aggregates them without a follow-up
-- UPDATE that would write the same receipt row a second time.
CREATE TABLE IF NOT EXISTS AnonymousAttemptReceiptIds (
 attempt_id TEXT PRIMARY KEY NOT NULL
);
CREATE VIEW IF NOT EXISTS AnonymousAttemptReceipts AS
SELECT attempt_id,NULL AS question_id,NULL AS question_title,NULL AS category,
       NULL AS is_correct,NULL AS answer_key
FROM AnonymousAttemptReceiptIds;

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

CREATE TABLE IF NOT EXISTS CommentLikes (
    user_id INTEGER NOT NULL,
    comment_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leancloud_user_id TEXT,
    leancloud_comment_id TEXT,
    PRIMARY KEY (user_id, comment_id) -- 联合主键，防止重复点赞
);

CREATE TABLE IF NOT EXISTS Comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    likes INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leancloud_author_id TEXT
);

CREATE TABLE IF NOT EXISTS EmailVerificationRate (
    email_hash TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS ExplanationLikes (
    user_id INTEGER NOT NULL,
    explanation_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leancloud_user_id TEXT,
    leancloud_explanation_id TEXT,
    PRIMARY KEY (user_id, explanation_id)
);

CREATE TABLE IF NOT EXISTS Explanations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    votes INTEGER DEFAULT 0, -- 点赞数
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    leancloud_author_id TEXT
);

CREATE TABLE IF NOT EXISTS InternalPrivateBankScrub (
  bank_id TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS LearningEvents (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  event_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  UNIQUE(user_id,subject,event_id)
);

CREATE TABLE IF NOT EXISTS PasswordResetIpRate (
    ip_hash TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    requests INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS PasswordResetRequests (
    user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_sent_at INTEGER NOT NULL,
    window_start INTEGER NOT NULL,
    window_count INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS PrivateBankAttemptReceipts (
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  attempt_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  user_hash TEXT NOT NULL CHECK(length(user_hash)=64),
  is_correct INTEGER NOT NULL CHECK(is_correct IN (0,1)),
  answer_key TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(bank_id,attempt_id)
);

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

CREATE TABLE IF NOT EXISTS PrivateBankGrants (
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  invite_id TEXT NOT NULL REFERENCES PrivateInviteCodes(invite_id) ON DELETE CASCADE,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TEXT,
  PRIMARY KEY(user_id,bank_id)
);

CREATE TABLE IF NOT EXISTS PrivateBankListings (
  bank_id TEXT PRIMARY KEY REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  listed INTEGER NOT NULL DEFAULT 0 CHECK(listed IN (0,1)),
  trial_enabled INTEGER NOT NULL DEFAULT 0 CHECK(trial_enabled IN (0,1)),
  contact TEXT NOT NULL DEFAULT '',
  creator_label TEXT NOT NULL DEFAULT '',
  trial_count INTEGER NOT NULL DEFAULT 0 CHECK(trial_count BETWEEN 0 AND 30),
  trial_ciphertext BLOB,
  trial_iv BLOB,
  trial_public_key BLOB,
  trial_salt BLOB,
  CHECK(trial_enabled=0 OR (listed=1 AND trial_count>0 AND trial_ciphertext IS NOT NULL)),
  CHECK(trial_count=0 OR (trial_ciphertext IS NOT NULL AND length(trial_iv)=12 AND length(trial_public_key)=65 AND length(trial_salt)=16))
);

CREATE TABLE IF NOT EXISTS PrivateBankProgressIndexState (
  id INTEGER PRIMARY KEY CHECK(id=1),
  backfilled_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS PrivateBankProgressRefs (
  bank_id TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  PRIMARY KEY (bank_id, user_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS PrivateBankSessions (
  session_id_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  bank_id TEXT NOT NULL REFERENCES PrivateBanks(bank_id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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
, has_ai_explanation INTEGER NOT NULL DEFAULT 0 CHECK(has_ai_explanation IN (0, 1)));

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

CREATE TABLE IF NOT EXISTS QuestionAttemptReceipts (
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  attempt_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  question_title TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  is_correct INTEGER NOT NULL CHECK(is_correct IN (0,1)),
  answer_key TEXT NOT NULL DEFAULT 'Unknown',
  PRIMARY KEY(user_id,attempt_id)
);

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

CREATE TABLE IF NOT EXISTS QuestionStats (
    question_id TEXT PRIMARY KEY, -- 例如 "L1-5"
    question_title TEXT,
    category TEXT,
    error_count INTEGER DEFAULT 0,
    total_attempts INTEGER DEFAULT 0,
    option_stats TEXT, -- 存 JSON 字符串 {"A":10, "B":5}
    leancloud_id TEXT
);

CREATE TABLE IF NOT EXISTS SiteDailyMetrics (
  day TEXT PRIMARY KEY NOT NULL,
  page_views INTEGER NOT NULL DEFAULT 0
, unique_visitors INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS SiteDailyVisitors (
  day TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  PRIMARY KEY(day, visitor_id)
);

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
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
, replies_json TEXT NOT NULL DEFAULT '[]', reply_count INTEGER NOT NULL DEFAULT 0, latest_reply_at TEXT);

CREATE TABLE IF NOT EXISTS SiteMetricTotals (
  id INTEGER PRIMARY KEY CHECK(id=1),
  registered_count INTEGER NOT NULL DEFAULT 0,
  measured_page_views INTEGER NOT NULL DEFAULT 0,
  online_count INTEGER NOT NULL DEFAULT 0,
  online_refreshed_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS SitePageViews (
  visit_id TEXT PRIMARY KEY NOT NULL,
  day TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS SiteSyncState (
    user_id INTEGER PRIMARY KEY REFERENCES Users(id) ON DELETE CASCADE,
    payload TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS StudyTimeDays (
  user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  payload TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(user_id,day)
);

CREATE TABLE IF NOT EXISTS SystemConfig (
    key TEXT PRIMARY KEY,   -- 例如 "app_version"
    value TEXT,             -- 例如 "5.2.6"
    changelog TEXT,         -- 更新日志
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS UserPresence (
    user_id INTEGER PRIMARY KEY,
    last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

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

-- 2. 索引
CREATE INDEX IF NOT EXISTS idx_comments_uid_created ON Comments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_explanations_uid_created ON Explanations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_events_pull ON LearningEvents(user_id,subject,seq);
CREATE INDEX IF NOT EXISTS idx_learning_events_subject ON LearningEvents(subject);
CREATE INDEX IF NOT EXISTS idx_private_bank_attempts_covering ON PrivateBankAttemptReceipts(bank_id, question_id, is_correct, user_hash);
CREATE INDEX IF NOT EXISTS idx_private_bank_attempts_ranking
ON PrivateBankAttemptReceipts(bank_id,question_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_attempts_answer_key
ON PrivateBankAttemptReceipts(bank_id, question_id, answer_key)
WHERE is_correct=0 AND answer_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_private_bank_corrections_bank
  ON PrivateBankCorrections(bank_id, status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_private_bank_corrections_open_unique
  ON PrivateBankCorrections(user_id, bank_id, question_id)
  WHERE status = 'open';
CREATE INDEX IF NOT EXISTS idx_private_bank_corrections_user
  ON PrivateBankCorrections(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_private_bank_grants_bank ON PrivateBankGrants(bank_id,revoked_at);
CREATE INDEX IF NOT EXISTS idx_private_bank_grants_invite ON PrivateBankGrants(invite_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_listings_public ON PrivateBankListings(listed,bank_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_progress_refs_user
  ON PrivateBankProgressRefs(user_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_sessions_bank_user ON PrivateBankSessions(bank_id,user_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_sessions_expiry ON PrivateBankSessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_private_bank_sessions_user ON PrivateBankSessions(user_id);
CREATE INDEX IF NOT EXISTS idx_private_banks_owner ON PrivateBanks(owner_id,is_active,updated_at);
CREATE INDEX IF NOT EXISTS idx_private_invites_bank ON PrivateInviteCodes(bank_id,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_private_invites_one_active_dynamic
ON PrivateInviteCodes(bank_id) WHERE invite_type='dynamic' AND revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_question_attempt_wrong_users ON QuestionAttemptReceipts(question_id,user_id) WHERE is_correct=0;
CREATE INDEX IF NOT EXISTS idx_question_stats_error_count ON QuestionStats(error_count DESC);
CREATE INDEX IF NOT EXISTS idx_site_page_views_day ON SitePageViews(day);
CREATE INDEX IF NOT EXISTS idx_user_presence_last_seen ON UserPresence(last_seen);
CREATE INDEX IF NOT EXISTS qbank_bank_contribution_owner ON BankContributions(user_id,created_at);
CREATE INDEX IF NOT EXISTS qbank_bank_contribution_queue ON BankContributions(status,created_at);
CREATE INDEX IF NOT EXISTS qbank_correction_owner ON QuestionCorrections(user_id,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS qbank_correction_pending_question ON QuestionCorrections(user_id,subject,question_id)
 WHERE status IN ('pending','processing','review');
CREATE INDEX IF NOT EXISTS qbank_correction_queue ON QuestionCorrections(status,subject,created_at);
CREATE INDEX IF NOT EXISTS qbank_feedback_owner ON SiteFeedback(user_id,created_at);
CREATE INDEX IF NOT EXISTS qbank_feedback_queue ON SiteFeedback(status,created_at);

-- 3. 触发器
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

CREATE TRIGGER IF NOT EXISTS qbank_bank_contribution_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM BankContributions WHERE user_id=OLD.id; END;

CREATE TRIGGER IF NOT EXISTS qbank_bank_contribution_live_user BEFORE INSERT ON BankContributions
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'account not active'); END;

CREATE TRIGGER IF NOT EXISTS qbank_correction_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM QuestionCorrections WHERE user_id=OLD.id; END;

CREATE TRIGGER IF NOT EXISTS qbank_correction_live_user BEFORE INSERT ON QuestionCorrections
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'account not active'); END;

CREATE TRIGGER IF NOT EXISTS qbank_count_anonymous_attempt INSTEAD OF INSERT ON AnonymousAttemptReceipts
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

CREATE TRIGGER IF NOT EXISTS qbank_count_attempt AFTER INSERT ON QuestionAttemptReceipts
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
END;

CREATE TRIGGER IF NOT EXISTS qbank_count_daily_visitor
AFTER INSERT ON SiteDailyVisitors
BEGIN
  INSERT INTO SiteDailyMetrics(day, page_views, unique_visitors)
  VALUES(NEW.day, 0, 1)
  ON CONFLICT(day) DO UPDATE SET unique_visitors=unique_visitors+1;
END;

CREATE TRIGGER IF NOT EXISTS qbank_count_page_view AFTER INSERT ON SitePageViews
BEGIN
  INSERT INTO SiteDailyMetrics(day,page_views) VALUES(NEW.day,1)
  ON CONFLICT(day) DO UPDATE SET page_views=page_views+1;
END;

CREATE TRIGGER IF NOT EXISTS qbank_feedback_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM SiteFeedback WHERE user_id=OLD.id; END;

CREATE TRIGGER IF NOT EXISTS qbank_feedback_live_user BEFORE INSERT ON SiteFeedback
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1)
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'account not active'); END;

CREATE TRIGGER IF NOT EXISTS qbank_live_presence_insert BEFORE INSERT ON UserPresence
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id)
BEGIN SELECT RAISE(ABORT,'account no longer exists'); END;

CREATE TRIGGER IF NOT EXISTS qbank_live_progress_insert BEFORE INSERT ON UserProgress
WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id)
BEGIN SELECT RAISE(ABORT,'account no longer exists'); END;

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

CREATE TRIGGER IF NOT EXISTS qbank_mode_userprogress_insert BEFORE INSERT ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;

CREATE TRIGGER IF NOT EXISTS qbank_mode_userprogress_update BEFORE UPDATE ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
  AND NOT EXISTS(SELECT 1 FROM InternalPrivateBankScrub)
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;

CREATE TRIGGER IF NOT EXISTS qbank_private_bank_correction_live_user
BEFORE INSERT ON PrivateBankCorrections
BEGIN
    SELECT CASE
        WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1) THEN RAISE(ABORT,'unverified account')
        WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL) THEN RAISE(ABORT,'account consent withdrawn')
    END;
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_bank_delete_data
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

CREATE TRIGGER IF NOT EXISTS qbank_private_bank_stats_reset_after_version_update
AFTER UPDATE OF version ON PrivateBanks
WHEN OLD.version<>NEW.version
BEGIN
  DELETE FROM PrivateBankAttemptReceipts WHERE bank_id=NEW.bank_id;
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

CREATE TRIGGER IF NOT EXISTS qbank_private_grant_revoke_sessions
AFTER UPDATE OF revoked_at ON PrivateBankGrants
WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL
BEGIN
  DELETE FROM PrivateBankSessions WHERE user_id=NEW.user_id AND bank_id=NEW.bank_id;
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_progress_refs_after_delete
AFTER DELETE ON UserProgress
BEGIN
  DELETE FROM PrivateBankProgressRefs WHERE user_id=OLD.user_id;
END;

CREATE TRIGGER IF NOT EXISTS qbank_private_progress_refs_after_insert
AFTER INSERT ON UserProgress
BEGIN
  INSERT OR IGNORE INTO PrivateBankProgressRefs(bank_id,user_id)
  SELECT DISTINCT substr(question_id,5,instr(question_id,'-Q')-5), NEW.user_id
  FROM (
    SELECT CAST(j.value AS TEXT) AS question_id
    FROM json_each(CASE WHEN json_valid(NEW.brushed_ids) THEN NEW.brushed_ids ELSE '[]' END) j
    UNION ALL
    SELECT CAST(j.value AS TEXT)
    FROM json_each(CASE WHEN json_valid(NEW.wrong_ids) THEN NEW.wrong_ids ELSE '[]' END) j
    UNION ALL
    SELECT CAST(j.value AS TEXT)
    FROM json_each(CASE WHEN json_valid(NEW.mastered_ids) THEN NEW.mastered_ids ELSE '[]' END) j
    UNION ALL
    SELECT CAST(j.value AS TEXT)
    FROM json_each(CASE WHEN json_valid(NEW.memorized_ids) THEN NEW.memorized_ids ELSE '[]' END) j
    UNION ALL
    SELECT CAST(j.value AS TEXT)
    FROM json_each(CASE WHEN json_valid(NEW.favorite_ids) THEN NEW.favorite_ids ELSE '[]' END) j
    UNION ALL
    SELECT CASE WHEN json_valid(j.value) THEN json_extract(j.value,'$.questionId') END
    FROM json_each(CASE WHEN json_valid(NEW.history) THEN NEW.history ELSE '[]' END) j
  ) ids
  WHERE typeof(question_id)='text'
    AND question_id GLOB 'PRV-*-Q[1-9]*'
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
        SELECT CAST(j.value AS TEXT) AS question_id
        FROM json_each(CASE WHEN json_valid(NEW.brushed_ids) THEN NEW.brushed_ids ELSE '[]' END) j
        UNION ALL
        SELECT CAST(j.value AS TEXT)
        FROM json_each(CASE WHEN json_valid(NEW.wrong_ids) THEN NEW.wrong_ids ELSE '[]' END) j
        UNION ALL
        SELECT CAST(j.value AS TEXT)
        FROM json_each(CASE WHEN json_valid(NEW.mastered_ids) THEN NEW.mastered_ids ELSE '[]' END) j
        UNION ALL
        SELECT CAST(j.value AS TEXT)
        FROM json_each(CASE WHEN json_valid(NEW.memorized_ids) THEN NEW.memorized_ids ELSE '[]' END) j
        UNION ALL
        SELECT CAST(j.value AS TEXT)
        FROM json_each(CASE WHEN json_valid(NEW.favorite_ids) THEN NEW.favorite_ids ELSE '[]' END) j
        UNION ALL
        SELECT CASE WHEN json_valid(j.value) THEN json_extract(j.value,'$.questionId') END
        FROM json_each(CASE WHEN json_valid(NEW.history) THEN NEW.history ELSE '[]' END) j
      ) ids
      WHERE typeof(question_id)='text'
        AND question_id GLOB 'PRV-*-Q[1-9]*'
        AND instr(question_id,'-Q')>5
        AND substr(question_id,instr(question_id,'-Q')+2) NOT GLOB '*[^0-9]*'
    ));
  INSERT OR IGNORE INTO PrivateBankProgressRefs(bank_id,user_id)
  SELECT DISTINCT substr(question_id,5,instr(question_id,'-Q')-5), NEW.user_id
  FROM (
    SELECT CAST(j.value AS TEXT) AS question_id
    FROM json_each(CASE WHEN json_valid(NEW.brushed_ids) THEN NEW.brushed_ids ELSE '[]' END) j
    UNION ALL
    SELECT CAST(j.value AS TEXT)
    FROM json_each(CASE WHEN json_valid(NEW.wrong_ids) THEN NEW.wrong_ids ELSE '[]' END) j
    UNION ALL
    SELECT CAST(j.value AS TEXT)
    FROM json_each(CASE WHEN json_valid(NEW.mastered_ids) THEN NEW.mastered_ids ELSE '[]' END) j
    UNION ALL
    SELECT CAST(j.value AS TEXT)
    FROM json_each(CASE WHEN json_valid(NEW.memorized_ids) THEN NEW.memorized_ids ELSE '[]' END) j
    UNION ALL
    SELECT CAST(j.value AS TEXT)
    FROM json_each(CASE WHEN json_valid(NEW.favorite_ids) THEN NEW.favorite_ids ELSE '[]' END) j
    UNION ALL
    SELECT CASE WHEN json_valid(j.value) THEN json_extract(j.value,'$.questionId') END
    FROM json_each(CASE WHEN json_valid(NEW.history) THEN NEW.history ELSE '[]' END) j
  ) ids
  WHERE typeof(question_id)='text'
    AND question_id GLOB 'PRV-*-Q[1-9]*'
    AND instr(question_id,'-Q')>5
    AND substr(question_id,instr(question_id,'-Q')+2) NOT GLOB '*[^0-9]*';
END;

CREATE TRIGGER IF NOT EXISTS qbank_study_time_account_delete BEFORE DELETE ON Users
BEGIN DELETE FROM StudyTimeDays WHERE user_id=OLD.id; END;

CREATE TRIGGER IF NOT EXISTS qbank_study_time_active_insert BEFORE INSERT ON StudyTimeDays
WHEN NOT EXISTS(SELECT 1 FROM Users u JOIN AccountLearningPreferences p ON p.user_id=u.id WHERE u.id=NEW.user_id AND u.email_verified=1 AND p.mode='cloud')
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'cloud sync not active'); END;

CREATE TRIGGER IF NOT EXISTS qbank_study_time_active_update BEFORE UPDATE ON StudyTimeDays
WHEN NOT EXISTS(SELECT 1 FROM Users u JOIN AccountLearningPreferences p ON p.user_id=u.id WHERE u.id=NEW.user_id AND u.email_verified=1 AND p.mode='cloud')
 OR EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'cloud sync not active'); END;

CREATE TRIGGER IF NOT EXISTS qbank_totals_pv_delete AFTER DELETE ON SiteDailyMetrics
BEGIN UPDATE SiteMetricTotals SET measured_page_views=measured_page_views-OLD.page_views WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS qbank_totals_pv_insert AFTER INSERT ON SiteDailyMetrics
BEGIN UPDATE SiteMetricTotals SET measured_page_views=measured_page_views+NEW.page_views WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS qbank_totals_pv_update AFTER UPDATE OF page_views ON SiteDailyMetrics
WHEN OLD.page_views<>NEW.page_views
BEGIN UPDATE SiteMetricTotals SET measured_page_views=measured_page_views+NEW.page_views-OLD.page_views WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS qbank_totals_user_delete AFTER DELETE ON Users
WHEN OLD.email_verified=1
BEGIN UPDATE SiteMetricTotals SET registered_count=registered_count-1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS qbank_totals_user_insert AFTER INSERT ON Users
WHEN NEW.email_verified=1
BEGIN UPDATE SiteMetricTotals SET registered_count=registered_count+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS qbank_totals_user_update AFTER UPDATE OF email_verified ON Users
WHEN (CASE WHEN OLD.email_verified=1 THEN 1 ELSE 0 END)<>(CASE WHEN NEW.email_verified=1 THEN 1 ELSE 0 END)
BEGIN
  UPDATE SiteMetricTotals SET registered_count=registered_count+
    (CASE WHEN NEW.email_verified=1 THEN 1 ELSE 0 END)-(CASE WHEN OLD.email_verified=1 THEN 1 ELSE 0 END) WHERE id=1;
END;

CREATE TRIGGER IF NOT EXISTS qbank_withdraw_attempt_insert BEFORE INSERT ON QuestionAttemptReceipts
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;

CREATE TRIGGER IF NOT EXISTS qbank_withdraw_learning_insert BEFORE INSERT ON LearningEvents
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;

CREATE TRIGGER IF NOT EXISTS qbank_withdraw_presence_insert BEFORE INSERT ON UserPresence
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;

CREATE TRIGGER IF NOT EXISTS qbank_withdraw_presence_update BEFORE UPDATE ON UserPresence
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;

CREATE TRIGGER IF NOT EXISTS qbank_withdraw_progress_insert BEFORE INSERT ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;

CREATE TRIGGER IF NOT EXISTS qbank_withdraw_progress_update BEFORE UPDATE ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
  AND NOT EXISTS(SELECT 1 FROM InternalPrivateBankScrub)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;

CREATE TRIGGER IF NOT EXISTS qbank_withdraw_site_insert BEFORE INSERT ON SiteSyncState
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;

CREATE TRIGGER IF NOT EXISTS qbank_withdraw_site_update BEFORE UPDATE ON SiteSyncState
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;
