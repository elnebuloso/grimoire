-- What the key of a query could read: '"all"', or its slugs as a sorted JSON array, the public
-- sources included. NULL: recorded before this was kept.
ALTER TABLE missed_queries ADD COLUMN readable_sources TEXT CHECK (json_valid(readable_sources));
-- Sources the key could not read that hold the missing words, as a JSON array; only for the admins,
-- the agent is never told. NULL: none.
ALTER TABLE missed_queries ADD COLUMN outside_sources TEXT CHECK (json_valid(outside_sources));
