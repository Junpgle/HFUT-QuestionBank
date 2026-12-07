-- Allow private-bank deletion to scrub stale PRV- IDs from UserProgress even
-- when a user has switched to local mode or withdrawn privacy consent, while
-- continuing to block all ordinary UserProgress updates for those users.
CREATE TABLE IF NOT EXISTS InternalPrivateBankScrub (
  bank_id TEXT PRIMARY KEY
);

DROP TRIGGER IF EXISTS qbank_withdraw_progress_update;
CREATE TRIGGER qbank_withdraw_progress_update BEFORE UPDATE ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals WHERE user_id=NEW.user_id AND resumed_at IS NULL)
  AND NOT EXISTS(SELECT 1 FROM InternalPrivateBankScrub)
BEGIN SELECT RAISE(ABORT,'consent withdrawn'); END;

DROP TRIGGER IF EXISTS qbank_mode_userprogress_update;
CREATE TRIGGER qbank_mode_userprogress_update BEFORE UPDATE ON UserProgress
WHEN EXISTS(SELECT 1 FROM AccountLearningPreferences WHERE user_id=NEW.user_id AND mode='local')
  AND NOT EXISTS(SELECT 1 FROM InternalPrivateBankScrub)
BEGIN SELECT RAISE(ABORT,'cloud synchronization disabled'); END;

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
  DELETE FROM InternalPrivateBankScrub WHERE bank_id=OLD.bank_id;
END;
