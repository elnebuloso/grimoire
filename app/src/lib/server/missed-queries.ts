import type { DatabaseSync } from 'node:sqlite';

// Questions can carry internal details, so they are kept only as long as they help.
const KEEP_DAYS = 30;
// An agent stuck in a loop must not fill the disk within those days.
const MAX_ENTRIES = 10_000;

export interface MissedQuery {
	/** The latest ask; stands for all with the same question, sources and readable sources. */
	id: number;
	question: string;
	/** The slugs asked for, sorted; null for a query across all sources. */
	sources: string[] | null;
	/** The slugs the key could read, sorted; null for an entry from before this was recorded. */
	readable: 'all' | string[] | null;
	count: number;
	lastAskedAt: string;
	/** The searched words no source contained when it was last asked; null when it found nothing. */
	unknownWords: string[] | null;
	/** Other readable sources that held those words when it was last asked; null when none did. */
	otherSources: string[] | null;
	/** Sources the key could not read that held them; for admins only. Null when none did. */
	outsideSources: string[] | null;
}

/**
 * Records an agent query that found nothing, or found hits while some of its words occur in no
 * source, and forgets entries past their time.
 */
export function recordMissedQuery(
	db: DatabaseSync,
	query: {
		question: string;
		sources: string[] | null;
		readable: 'all' | string[];
		unknownWords?: string[] | null;
		otherSources?: string[] | null;
		outsideSources?: string[] | null;
	},
	now: Date
) {
	const cutoff = new Date(now.getTime() - KEEP_DAYS * 86_400_000).toISOString();
	db.prepare(
		`INSERT INTO missed_queries (question, sources, readable_sources, unknown_words, other_sources,
			outside_sources, asked_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)`
	).run(
		query.question,
		query.sources ? JSON.stringify([...query.sources].sort()) : null,
		JSON.stringify(query.readable === 'all' ? 'all' : [...query.readable].sort()),
		query.unknownWords ? JSON.stringify(query.unknownWords) : null,
		query.otherSources?.length ? JSON.stringify(query.otherSources) : null,
		query.outsideSources?.length ? JSON.stringify(query.outsideSources) : null,
		now.toISOString()
	);
	db.prepare('DELETE FROM missed_queries WHERE asked_at < ?').run(cutoff);
	db.prepare(
		`DELETE FROM missed_queries WHERE id <= (
			SELECT id FROM missed_queries ORDER BY id DESC LIMIT 1 OFFSET ?)`
	).run(MAX_ENTRIES);
}

/**
 * The recorded questions, each once per set of sources asked for and readable, with how often it
 * was asked, latest first.
 */
export function listMissedQueries(db: DatabaseSync): MissedQuery[] {
	// With max() SQLite takes the bare columns from the row holding the maximum: the latest ask.
	const rows = db
		.prepare(
			`SELECT id, question, sources, readable_sources AS readable, count(*) AS count,
				max(asked_at) AS lastAskedAt, unknown_words AS unknownWords,
				other_sources AS otherSources, outside_sources AS outsideSources
			FROM missed_queries
			GROUP BY question, sources, readable_sources
			ORDER BY lastAskedAt DESC`
		)
		.all() as unknown as (Pick<MissedQuery, 'id' | 'question' | 'count' | 'lastAskedAt'> &
		Record<
			'sources' | 'readable' | 'unknownWords' | 'otherSources' | 'outsideSources',
			string | null
		>)[];
	const parsed = (json: string | null) => (json === null ? null : JSON.parse(json));
	return rows.map((row) => ({
		...row,
		sources: parsed(row.sources),
		readable: parsed(row.readable),
		unknownWords: parsed(row.unknownWords),
		otherSources: parsed(row.otherSources),
		outsideSources: parsed(row.outsideSources)
	}));
}

/** Removes an entry of the list with every ask it counts; false when it is gone already. */
export function removeMissedQuery(db: DatabaseSync, id: number): boolean {
	const entry = db
		.prepare(
			'SELECT question, sources, readable_sources AS readable FROM missed_queries WHERE id = ?'
		)
		.get(id) as { question: string; sources: string | null; readable: string | null } | undefined;
	if (!entry) return false;
	db.prepare(
		'DELETE FROM missed_queries WHERE question = ? AND sources IS ? AND readable_sources IS ?'
	).run(entry.question, entry.sources, entry.readable);
	return true;
}
