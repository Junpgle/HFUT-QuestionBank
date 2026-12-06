-- Reduce read amplification; apply before deploying the new Worker.
CREATE INDEX IF NOT EXISTS idx_learning_events_subject ON LearningEvents(subject);
CREATE INDEX IF NOT EXISTS idx_user_presence_last_seen ON UserPresence(last_seen);
CREATE INDEX IF NOT EXISTS idx_private_bank_sessions_bank_user ON PrivateBankSessions(bank_id,user_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_sessions_user ON PrivateBankSessions(user_id);
CREATE INDEX IF NOT EXISTS idx_private_bank_grants_invite ON PrivateBankGrants(invite_id);

-- Shared across Worker isolates: exact counters maintained transactionally by SQLite.
CREATE TABLE IF NOT EXISTS SiteMetricTotals (
  id INTEGER PRIMARY KEY CHECK(id=1),
  registered_count INTEGER NOT NULL DEFAULT 0,
  measured_page_views INTEGER NOT NULL DEFAULT 0,
  online_count INTEGER NOT NULL DEFAULT 0,
  online_refreshed_at INTEGER NOT NULL DEFAULT 0
);
-- Backfill existing data; rerunning repairs counters without double-counting.
INSERT INTO SiteMetricTotals(id,registered_count,measured_page_views)
VALUES(1,(SELECT COUNT(*) FROM Users WHERE email_verified=1),
         (SELECT COALESCE(SUM(page_views),0) FROM SiteDailyMetrics))
ON CONFLICT(id) DO UPDATE SET registered_count=excluded.registered_count,
 measured_page_views=excluded.measured_page_views;

CREATE TRIGGER IF NOT EXISTS qbank_totals_user_insert AFTER INSERT ON Users
WHEN NEW.email_verified=1
BEGIN UPDATE SiteMetricTotals SET registered_count=registered_count+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS qbank_totals_user_update AFTER UPDATE OF email_verified ON Users
WHEN (CASE WHEN OLD.email_verified=1 THEN 1 ELSE 0 END)<>(CASE WHEN NEW.email_verified=1 THEN 1 ELSE 0 END)
BEGIN
  UPDATE SiteMetricTotals SET registered_count=registered_count+
    (CASE WHEN NEW.email_verified=1 THEN 1 ELSE 0 END)-(CASE WHEN OLD.email_verified=1 THEN 1 ELSE 0 END) WHERE id=1;
END;
CREATE TRIGGER IF NOT EXISTS qbank_totals_user_delete AFTER DELETE ON Users
WHEN OLD.email_verified=1
BEGIN UPDATE SiteMetricTotals SET registered_count=registered_count-1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS qbank_totals_pv_insert AFTER INSERT ON SiteDailyMetrics
BEGIN UPDATE SiteMetricTotals SET measured_page_views=measured_page_views+NEW.page_views WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS qbank_totals_pv_update AFTER UPDATE OF page_views ON SiteDailyMetrics
WHEN OLD.page_views<>NEW.page_views
BEGIN UPDATE SiteMetricTotals SET measured_page_views=measured_page_views+NEW.page_views-OLD.page_views WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS qbank_totals_pv_delete AFTER DELETE ON SiteDailyMetrics
BEGIN UPDATE SiteMetricTotals SET measured_page_views=measured_page_views-OLD.page_views WHERE id=1; END;

-- Keep deletion cleanup for all accounts, including historical or ungranted progress.
-- CASE short-circuits json_each for unrelated rows; escaped Unicode IDs still take the exact path.
DROP TRIGGER IF EXISTS qbank_private_bank_delete_data;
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
  WHERE CASE WHEN (
    instr(COALESCE(UserProgress.brushed_ids,''),'PRV-'||OLD.bank_id||'-Q')>0 OR instr(COALESCE(UserProgress.brushed_ids,''),char(92)||'u')>0
    OR instr(COALESCE(UserProgress.wrong_ids,''),'PRV-'||OLD.bank_id||'-Q')>0 OR instr(COALESCE(UserProgress.wrong_ids,''),char(92)||'u')>0
    OR instr(COALESCE(UserProgress.mastered_ids,''),'PRV-'||OLD.bank_id||'-Q')>0 OR instr(COALESCE(UserProgress.mastered_ids,''),char(92)||'u')>0
    OR instr(COALESCE(UserProgress.memorized_ids,''),'PRV-'||OLD.bank_id||'-Q')>0 OR instr(COALESCE(UserProgress.memorized_ids,''),char(92)||'u')>0
    OR instr(COALESCE(UserProgress.favorite_ids,''),'PRV-'||OLD.bank_id||'-Q')>0 OR instr(COALESCE(UserProgress.favorite_ids,''),char(92)||'u')>0
    OR instr(COALESCE(UserProgress.history,''),'PRV-'||OLD.bank_id||'-Q')>0 OR instr(COALESCE(UserProgress.history,''),char(92)||'u')>0
  ) THEN (
    EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.brushed_ids) THEN UserProgress.brushed_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.wrong_ids) THEN UserProgress.wrong_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.mastered_ids) THEN UserProgress.mastered_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.memorized_ids) THEN UserProgress.memorized_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.favorite_ids) THEN UserProgress.favorite_ids ELSE '[]' END) WHERE substr(CAST(value AS TEXT),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
    OR EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(UserProgress.history) THEN UserProgress.history ELSE '[]' END) WHERE substr(COALESCE(json_extract(value,'$.questionId'),''),1,length('PRV-'||OLD.bank_id||'-Q'))='PRV-'||OLD.bank_id||'-Q')
  ) ELSE 0 END;
END;
