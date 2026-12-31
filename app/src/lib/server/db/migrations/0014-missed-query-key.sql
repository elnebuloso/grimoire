-- The key a question was asked with. Its name stays once it is revoked, its owner does not: no
-- person is named beside a question longer than their key exists. NULL: recorded before this was
-- kept.
ALTER TABLE missed_queries ADD COLUMN api_key_id INTEGER REFERENCES api_keys (id) ON DELETE SET NULL;
ALTER TABLE missed_queries ADD COLUMN api_key_name TEXT;
