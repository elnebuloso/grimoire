-- A sync an administrator cancelled. SQLite cannot change a CHECK in place, so the table is built
-- anew.
CREATE TABLE sync_runs_new (
	id INTEGER PRIMARY KEY,
	source_id INTEGER NOT NULL REFERENCES sources (id) ON DELETE CASCADE,
	-- When the first of the counted runs started and the last one finished.
	started_at TEXT NOT NULL,
	finished_at TEXT NOT NULL,
	outcome TEXT NOT NULL CHECK (outcome IN ('unchanged', 'synced', 'failed', 'cancelled')),
	commit_hash TEXT,
	error TEXT,
	runs INTEGER NOT NULL DEFAULT 1,
	error_kind TEXT
) STRICT;
INSERT INTO sync_runs_new (id, source_id, started_at, finished_at, outcome, commit_hash, error, runs,
	error_kind)
SELECT id, source_id, started_at, finished_at, outcome, commit_hash, error, runs, error_kind
FROM sync_runs;
DROP TABLE sync_runs;
ALTER TABLE sync_runs_new RENAME TO sync_runs;
CREATE INDEX sync_runs_source ON sync_runs (source_id, id);

-- The commit whose sync was cancelled, so the schedule does not start it again.
ALTER TABLE sources ADD COLUMN cancelled_commit TEXT;
