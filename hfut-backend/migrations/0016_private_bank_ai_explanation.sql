ALTER TABLE PrivateBanks ADD COLUMN has_ai_explanation INTEGER NOT NULL DEFAULT 0 CHECK(has_ai_explanation IN (0, 1));
