-- Count distinct anonymous browser IDs per China Standard Time day.
-- Existing page-view totals are left untouched; historical unique visitors cannot
-- be reconstructed from the old per-page visit receipts.
ALTER TABLE SiteDailyMetrics ADD COLUMN unique_visitors INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS SiteDailyVisitors (
  day TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  PRIMARY KEY(day, visitor_id)
);

CREATE TRIGGER IF NOT EXISTS qbank_count_daily_visitor
AFTER INSERT ON SiteDailyVisitors
BEGIN
  INSERT INTO SiteDailyMetrics(day, page_views, unique_visitors)
  VALUES(NEW.day, 0, 1)
  ON CONFLICT(day) DO UPDATE SET unique_visitors=unique_visitors+1;
END;
