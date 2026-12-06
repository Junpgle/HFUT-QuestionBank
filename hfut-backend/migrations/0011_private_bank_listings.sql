-- Public listing is opt-in; trial snapshot is immutable for this bank ID.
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
CREATE INDEX IF NOT EXISTS idx_private_bank_listings_public ON PrivateBankListings(listed,bank_id);
