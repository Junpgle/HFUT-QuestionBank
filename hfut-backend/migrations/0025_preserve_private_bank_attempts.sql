-- Preserve historical private-bank attempt receipts across versions.
-- The upload API now removes only receipts for changed/removed question IDs.
DROP TRIGGER IF EXISTS qbank_private_bank_stats_reset_after_version_update;
