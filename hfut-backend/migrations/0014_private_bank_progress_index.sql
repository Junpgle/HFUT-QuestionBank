-- Maintain a bank-scoped index of users whose legacy progress snapshot references a private bank.
-- Deletion then visits only affected UserProgress rows instead of scanning every account's JSON.
CREATE TABLE IF NOT EXISTS PrivateBankProgressRefs (
  bank_id TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  PRIMARY KEY (bank_id, user_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS idx_private_bank_progress_refs_user
  ON PrivateBankProgressRefs(user_id);

CREATE TABLE IF NOT EXISTS InternalPrivateBankScrub (
  bank_id TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS PrivateBankProgressIndexState (
  id INTEGER PRIMARY KEY CHECK(id=1),
  backfilled_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Backfill once for existing snapshots. json_each decodes escaped JSON strings such as \u0050.
INSERT OR IGNORE INTO PrivateBankProgressRefs(bank_id,user_id)
SELECT DISTINCT
  substr(question_id,5,instr(question_id,'-Q')-5) AS bank_id,
  user_id
FROM (
  SELECT user_id, CAST(j.value AS TEXT) AS question_id
  FROM UserProgress up, json_each(CASE WHEN json_valid(up.brushed_ids) THEN up.brushed_ids ELSE '[]' END) j
  UNION ALL
  SELECT user_id, CAST(j.value AS TEXT)
  FROM UserProgress up, json_each(CASE WHEN json_valid(up.wrong_ids) THEN up.wrong_ids ELSE '[]' END) j
  UNION ALL
  SELECT user_id, CAST(j.value AS TEXT)
  FROM UserProgress up, json_each(CASE WHEN json_valid(up.mastered_ids) THEN up.mastered_ids ELSE '[]' END) j
  UNION ALL
  SELECT user_id, CAST(j.value AS TEXT)
  FROM UserProgress up, json_each(CASE WHEN json_valid(up.memorized_ids) THEN up.memorized_ids ELSE '[]' END) j
  UNION ALL
  SELECT user_id, CAST(j.value AS TEXT)
  FROM UserProgress up, json_each(CASE WHEN json_valid(up.favorite_ids) THEN up.favorite_ids ELSE '[]' END) j
  UNION ALL
  SELECT user_id,
         CASE WHEN json_valid(j.value) THEN json_extract(j.value,'$.questionId') END
  FROM UserProgress up, json_each(CASE WHEN json_valid(up.history) THEN up.history ELSE '[]' END) j
) ids
WHERE NOT EXISTS (SELECT 1 FROM PrivateBankProgressIndexState WHERE id=1)
  AND typeof(question_id)='text'
  AND question_id GLOB 'PRV-*-Q[1-9]*'
  AND instr(question_id,'-Q')>5
  AND substr(question_id,instr(question_id,'-Q')+2) NOT GLOB '*[^0-9]*';
INSERT OR IGNORE INTO PrivateBankProgressIndexState(id) VALUES(1);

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

CREATE TRIGGER IF NOT EXISTS qbank_private_progress_refs_after_delete
AFTER DELETE ON UserProgress
BEGIN
  DELETE FROM PrivateBankProgressRefs WHERE user_id=OLD.user_id;
END;

-- Replace the previous all-user JSON scan with an indexed lookup by bank_id.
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
