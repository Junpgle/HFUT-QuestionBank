-- 安全加固与查询性能索引（全部幂等，可安全重复执行）
CREATE TABLE IF NOT EXISTS EmailVerificationRate (
    email_hash TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_question_stats_error_count ON QuestionStats(error_count DESC);
CREATE INDEX IF NOT EXISTS idx_comments_uid_created ON Comments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_explanations_uid_created ON Explanations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_page_views_day ON SitePageViews(day);
CREATE INDEX IF NOT EXISTS idx_private_bank_attempts_covering ON PrivateBankAttemptReceipts(bank_id, question_id, is_correct, user_hash);

CREATE TRIGGER IF NOT EXISTS qbank_private_bank_correction_live_user
BEFORE INSERT ON PrivateBankCorrections
BEGIN
    SELECT CASE
        WHEN NOT EXISTS(SELECT 1 FROM Users WHERE id=NEW.user_id AND email_verified=1) THEN RAISE(ABORT,'unverified account')
        WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL) THEN RAISE(ABORT,'account consent withdrawn')
    END;
END;
