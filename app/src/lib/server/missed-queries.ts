import type { DatabaseSync } from 'node:sqlite';
import { MISSED_OUTCOMES } from '#lib/copied-lists.js';
import { matchesSearch, type ListSpec } from '#lib/list.js';
import { m } from '#lib/paraglide/messages.js';
import { searchedWords } from '#lib/server/search/query.js';

// Questions can carry internal details, so they are kept only as long as they help.
const KEEP_DAYS = 30;
// An agent stuck in a loop must not fill the disk within those days.
const MAX_ENTRIES = 10_000;
// What makes asks one question; case and the closing mark are spelling. Only ASCII letters fold.
const QUESTION = "lower(rtrim(question, ' ?!.'))";
// As many as fit one line beside the side menu.
const FREQUENT_WORDS = 5;

/** What one or more keys got for a question, with the sources they asked. */
export interface MissedOutcome {
	/** `similar` when every word was missing, so all hits are for other words the search took instead. */
	result: 'nothing' | 'similar' | 'partly';
	/** The slugs asked for, sorted; null for a query across all sources. */
	sources: string[] | null;
	/** The slugs the keys could read, sorted; null for asks from before this was recorded. */
	readable: 'all' | string[] | null;
	/** The searched words no source contained when it was last asked: all of them when it found nothing. */
	unknownWords: string[];
	/** Other readable sources that held those words when it was last asked; null when none did. */
	otherSources: string[] | null;
	/** Sources the keys could not read that held them; for admins only. Null when none did. */
	outsideSources: string[] | null;
	/** The keys it was asked with, by name; empty for asks from before this was recorded. */
	keys: AskingKey[];
}

export interface MissedQuery {
	/** The latest ask; stands for all with the same question but for case and closing mark. */
	id: number;
	question: string;
	/** How often it was asked, whatever came of it. */
	count: number;
	lastAskedAt: string;
	/** What came of it, each once, the latest first; several where it hung on what was searched. */
	outcomes: MissedOutcome[];
}

export interface AskingKey {
	name: string;
	/** The email address of the owner; null for a key of nobody and for a revoked one. */
	owner: string | null;
	revoked: boolean;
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
		keyId?: number;
	},
	now: Date
) {
	const cutoff = new Date(now.getTime() - KEEP_DAYS * 86_400_000).toISOString();
	db.prepare(
		`INSERT INTO missed_queries (question, sources, readable_sources, unknown_words, other_sources,
			outside_sources, api_key_id, api_key_name, asked_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT name FROM api_keys WHERE id = ?), ?)`
	).run(
		query.question,
		query.sources ? JSON.stringify([...query.sources].sort()) : null,
		JSON.stringify(query.readable === 'all' ? 'all' : [...query.readable].sort()),
		query.unknownWords ? JSON.stringify(query.unknownWords) : null,
		query.otherSources?.length ? JSON.stringify(query.otherSources) : null,
		query.outsideSources?.length ? JSON.stringify(query.outsideSources) : null,
		query.keyId ?? null,
		query.keyId ?? null,
		now.toISOString()
	);
	db.prepare('DELETE FROM missed_queries WHERE asked_at < ?').run(cutoff);
	db.prepare(
		`DELETE FROM missed_queries WHERE id <= (
			SELECT id FROM missed_queries ORDER BY id DESC LIMIT 1 OFFSET ?)`
	).run(MAX_ENTRIES);
}

/** The recorded questions, each once, with how often it was asked and what came of it, latest first. */
export function listMissedQueries(db: DatabaseSync): MissedQuery[] {
	// With max() SQLite takes the bare columns from the row holding the maximum: the latest ask.
	// `|| ''` makes each key a plain string; whether SQLite still knows it as JSON depends on its plan.
	const rows = db
		.prepare(
			`SELECT missed_queries.id, question, ${QUESTION} AS entry, sources,
				readable_sources AS readable, count(*) AS count,
				max(asked_at) AS lastAskedAt, unknown_words AS unknownWords,
				other_sources AS otherSources, outside_sources AS outsideSources,
				json_group_array(DISTINCT json_object('name', api_key_name, 'owner', users.email,
					'revoked', json(iif(api_key_id IS NULL, 'true', 'false'))) || '')
					FILTER (WHERE api_key_name IS NOT NULL) AS keys
			FROM missed_queries
			LEFT JOIN api_keys ON api_keys.id = api_key_id
			LEFT JOIN users ON users.id = api_keys.owner_id
			GROUP BY entry, sources, readable_sources
			ORDER BY lastAskedAt DESC`
		)
		.all() as unknown as ScopeRow[];
	return [...Map.groupBy(rows, (row) => row.entry).values()].map((scopes) => {
		const [{ id, question, lastAskedAt }] = scopes;
		// What the keys could read says something only where it changed what they got.
		const outcomes = Map.groupBy(scopes, (row) =>
			JSON.stringify([
				row.unknownWords,
				row.otherSources,
				row.outsideSources,
				row.readable === null
			])
		);
		return {
			id,
			question,
			count: scopes.reduce((sum, row) => sum + row.count, 0),
			lastAskedAt,
			outcomes: [...outcomes.values()].map(outcomeOf)
		};
	});
}

/** How many questions `listMissedQueries` lists. */
export function countMissedQueries(db: DatabaseSync): number {
	const { count } = db
		.prepare(`SELECT count(DISTINCT ${QUESTION}) AS count FROM missed_queries`)
		.get() as { count: number };
	return count;
}

/** The asks of a question with the same sources asked for and readable; the lists as JSON. */
interface ScopeRow {
	id: number;
	question: string;
	entry: string;
	count: number;
	lastAskedAt: string;
	sources: string | null;
	readable: string | null;
	unknownWords: string | null;
	otherSources: string | null;
	outsideSources: string | null;
	keys: string;
}

function resultOf(question: string, unknownWords: string[] | null): MissedOutcome['result'] {
	if (!unknownWords) return 'nothing';
	return searchedWords(question).every((word) => unknownWords.includes(word))
		? 'similar'
		: 'partly';
}

/** What came of asks that all got the same, with everything they searched between them. */
function outcomeOf(rows: ScopeRow[]): MissedOutcome {
	const parsed = <T>(json: string | null): T | null => (json === null ? null : JSON.parse(json));
	const union = (lists: string[][]) => [...new Set(lists.flat())].sort();
	const scopes = rows.map((row) => ({
		sources: parsed<string[]>(row.sources),
		readable: parsed<'all' | string[]>(row.readable)
	}));
	const searched = scopes.map(({ sources, readable }) => sources ?? readable);
	const lists = searched.filter(Array.isArray);
	const readables = scopes.map(({ readable }) => readable);
	const readable = readables.includes('all')
		? 'all'
		: readables.includes(null)
			? null
			: union(readables.filter(Array.isArray));
	// One that searched everything makes what the others searched tell nothing.
	const everywhere =
		lists.length < searched.length || scopes.every(({ sources }) => sources === null);
	const unknownWords = parsed<string[]>(rows[0].unknownWords);
	return {
		result: resultOf(rows[0].question, unknownWords),
		sources: everywhere ? null : union(lists),
		readable,
		// A search finds whatever holds one of its words, so without a hit each of them is missing.
		unknownWords: unknownWords ?? searchedWords(rows[0].question),
		otherSources: parsed(rows[0].otherSources),
		outsideSources: parsed(rows[0].outsideSources),
		keys: union(rows.map((row) => JSON.parse(row.keys) as string[]))
			.map((key) => JSON.parse(key) as AskingKey)
			.sort((a, b) => a.name.localeCompare(b.name))
	};
}

/** The words missing in the most of these questions, at least two, with how many; the most frequent first. */
export function frequentWords(queries: MissedQuery[]): { word: string; count: number }[] {
	const counts = new Map<string, number>();
	for (const { outcomes } of queries) {
		for (const word of new Set(outcomes.flatMap(({ unknownWords }) => unknownWords)))
			counts.set(word, (counts.get(word) ?? 0) + 1);
	}
	return [...counts]
		.filter(([, count]) => count > 1)
		.sort(([, a], [, b]) => b - a)
		.slice(0, FREQUENT_WORDS)
		.map(([word, count]) => ({ word, count }));
}

/** Removes the questions with these IDs, as `listMissedQueries` gives them, with every ask they count. */
export function removeMissedQueries(db: DatabaseSync, ids: number[]) {
	db.prepare(
		`DELETE FROM missed_queries WHERE ${QUESTION} IN (
			SELECT ${QUESTION} FROM missed_queries WHERE id IN (SELECT value FROM json_each(?)))`
	).run(JSON.stringify(ids));
}

/** Names sources by their slugs; a slug from before a rename or a deletion stands for itself. */
export function sourceNames(db: DatabaseSync): (slug: string) => string {
	const sources = db.prepare('SELECT slug, name FROM sources').all() as unknown as {
		slug: string;
		name: string;
	}[];
	const names = new Map(sources.map(({ slug, name }) => [slug, name]));
	return (slug) => names.get(slug) ?? slug;
}

// Line by line, so no word is found across two of them.
function shownText({ question, outcomes }: MissedQuery, nameOf: (slug: string) => string) {
	return [
		question,
		...outcomes.flatMap(
			({ result, sources, readable, unknownWords, otherSources, outsideSources }) => {
				const slugs = [
					sources,
					readable === 'all' ? null : readable,
					otherSources,
					outsideSources
				].flatMap((list) => list ?? []);
				return [MISSED_OUTCOMES[result](), ...unknownWords, ...slugs, ...slugs.map(nameOf)];
			}
		)
	];
}

const keyText = ({ outcomes }: MissedQuery) =>
	outcomes.flatMap(({ keys }) =>
		keys.flatMap(({ name, owner, revoked }) => [
			name,
			revoked ? m.missed_key_revoked() : (owner ?? m.missed_key_no_owner())
		])
	);

/** Whether `search` finds the question only with the help of a key or its owner. */
export function foundByKey(
	query: MissedQuery,
	search: string,
	nameOf: (slug: string) => string
): boolean {
	return !matchesSearch(shownText(query, nameOf).join('\n'), search);
}

/** How the list is searched, filtered and sorted; the search finds what a row shows, sources by slug too. */
export function queryList(nameOf: (slug: string) => string): ListSpec<MissedQuery> {
	return {
		search: (query) => [...shownText(query, nameOf), ...keyText(query)].join('\n'),
		filters: {
			outcome: (query) => query.outcomes.map(({ result }) => result),
			missing: (query) => query.outcomes.flatMap(({ unknownWords }) => unknownWords)
		},
		sorts: {
			question: (query) => query.question,
			count: (query) => query.count,
			asked: (query) => query.lastAskedAt
		},
		defaultSort: '-asked'
	};
}
