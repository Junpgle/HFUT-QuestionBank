-- Apply after 0018. Caches public maintainer replies from the linked GitHub Issue for in-site display.
ALTER TABLE SiteFeedback ADD COLUMN replies_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE SiteFeedback ADD COLUMN reply_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE SiteFeedback ADD COLUMN latest_reply_at TEXT;
