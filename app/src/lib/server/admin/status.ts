import { posix } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { grimoireId } from '../grimoire-id';
import { knownFileUrl, repositoryUrl } from '../reading-links';
import { readSnippets, renderSnippet } from '../search/query';
import { sourceStats } from '../stats';
import { errorKind, type SyncErrorKind } from '../sync/error-kind';
import { isWebUrl } from '#lib/source-fields.js';
import { sourceState } from '#lib/source-state.js';
import { findOverlaps, type Overlap } from './duplicates';
import { listSources } from './sources';

export interface PageSummary {
	/** Path relative to the source path, e.g. `deploy.md`. */
	file: string;
	title: string;
	snippets: number;
	tokens: number;
}

export interface SyncHistoryEntry {
	/** When the first of the counted runs started. */
	startedAt: string;
	/** When the last of the counted runs finished. */
	finishedAt: string;
	outcome: 'unchanged' | 'synced' | 'failed' | 'cancelled';
	commit: string | null;
	error: string | null;
	/** What kind of failure `error` is; null without an error. */
	errorKind: SyncErrorKind | null;
	/** How many runs in a row ended like this one. */
	runs: number;
}

export interface DeadLink {
	id: number;
	sourceId: number;
	source: string;
	name: string;
	/** The page holding the link, by its path in the repository. */
	file: string;
	/** Section of that page; null for the part before the first heading. */
	anchor: string | null;
	/** The file the link stands in, when the page includes it: a path in the repository or a URL. */
	includedFile: string | null;
	/** The line in that file, else in the page; null for a link indexed before lines were kept. */
	line: number | null;
	/** The link as it stands in the file; null like `line`. */
	written: string | null;
	/** The file with the link on its Git host, at its line; undefined where the host's addresses are not known. */
	href?: string;
	/** Where the file lies when `href` does not say it: the repository, without credentials, and its branch. */
	repository?: { address: string; branch: string };
	target: string;
	/** `outside`: the link leaves the path of the source, whether or not there is a file. */
	missing: 'page' | 'section' | 'outside';
}

/** The dead links of all sources, or of one, by source and page. */
export function deadLinks(db: DatabaseSync, sourceId?: number): DeadLink[] {
	const rows = db
		.prepare(
			`SELECT links.id, sources.id AS sourceId, sources.slug AS source, sources.name, sources.path,
				sources.git_url AS gitUrl, sources.branch, pages.file, links.anchor, links.target,
				links.written, links.included_file AS includedFile, links.line,
				EXISTS (SELECT 1 FROM live_pages AS targets WHERE targets.source_id = sources.id
					AND targets.file = substr(links.target, 1, instr(links.target || '#', '#') - 1) || '.md'
				) AS pageExists
			FROM links
			JOIN live_pages AS pages ON pages.id = links.page_id
			JOIN sources ON sources.id = pages.source_id
			WHERE links.dead = 1 AND (:source IS NULL OR sources.id = :source)
			ORDER BY sources.slug, pages.file, links.line, links.anchor, links.target`
		)
		.all({ source: sourceId ?? null }) as unknown as (Omit<DeadLink, 'href' | 'missing'> & {
		path: string;
		gitUrl: string;
		branch: string;
		pageExists: number;
	})[];
	return rows.map(({ path, gitUrl, branch, pageExists, ...link }) => {
		const file = posix.join(path, link.file);
		// Stored as written only when it leaves the source, else as the ID of the page it means.
		const outside = link.target.split('#')[0].split('/').includes('..');
		const href = isWebUrl(link.includedFile)
			? link.includedFile
			: knownFileUrl(gitUrl, branch, link.includedFile ?? file, link.line);
		return {
			...link,
			file,
			href,
			repository: href ? undefined : { address: repositoryUrl(gitUrl), branch },
			missing: outside ? 'outside' : pageExists ? 'section' : 'page'
		};
	});
}

export interface SourceStatus {
	lastCheckedAt: string | null;
	lastSyncedAt: string | null;
	/**
	 * The commit the live index was built from, also while the source waits to be indexed again; null
	 * without an index, or when the run that built it is no longer in the history.
	 */
	lastCommit: string | null;
	error: string | null;
	/** What kind of failure `error` is, so the page can name the fix; null without an error. */
	errorKind: SyncErrorKind | null;
	/** Whether the latest sync was cancelled. */
	cancelled: boolean;
	warnings: string[];
	pages: PageSummary[];
	totals: { pages: number; snippets: number; tokens: number };
	/** How many; `deadLinks()` lists them. */
	deadLinks: number;
	/** Newest first. */
	history: SyncHistoryEntry[];
}

/** The parts of a source's state that cost a query each; a page asks for those it shows. */
export interface StatusParts {
	pages: boolean;
	history: boolean;
	deadLinks: boolean;
}

const ALL_PARTS: StatusParts = { pages: true, history: true, deadLinks: true };

/**
 * The sync state of a source, with the `parts` asked for (empty lists and no dead links for the others); undefined
 * when there is no such source.
 */
export function sourceStatus(
	db: DatabaseSync,
	sourceId: number,
	parts: StatusParts = ALL_PARTS
): SourceStatus | undefined {
	// Only a synced run names it: an unchanged one can stand for a cancelled commit that was skipped.
	// One finished before the index went live built an earlier index; the server died before it
	// recorded the later run.
	const source = db
		.prepare(
			`SELECT last_checked_at, last_synced_at, error, error_kind, warnings,
				coalesce(last_commit, (SELECT commit_hash FROM sync_runs
					WHERE source_id = sources.id AND outcome = 'synced' AND finished_at >= last_synced_at
					ORDER BY id DESC LIMIT 1)) AS last_commit,
				(SELECT outcome FROM sync_runs WHERE source_id = sources.id
					ORDER BY id DESC LIMIT 1) AS last_outcome
			FROM sources WHERE id = ?`
		)
		.get(sourceId) as
		| {
				last_checked_at: string | null;
				last_synced_at: string | null;
				last_commit: string | null;
				error: string | null;
				error_kind: SyncErrorKind | null;
				warnings: string;
				last_outcome: string | null;
		  }
		| undefined;
	if (!source) return undefined;
	const pages = !parts.pages
		? []
		: (db
				.prepare(
					`SELECT pages.file, pages.title, count(snippets.id) AS snippets,
				coalesce(sum(snippets.tokens), 0) AS tokens
			FROM live_pages AS pages LEFT JOIN snippets ON snippets.page_id = pages.id
			WHERE pages.source_id = ?
			GROUP BY pages.id ORDER BY pages.file`
				)
				.all(sourceId) as unknown as PageSummary[]);
	const history = !parts.history
		? []
		: (db
				.prepare(
					`SELECT started_at AS startedAt, finished_at AS finishedAt, outcome, commit_hash AS 'commit',
				error, error_kind AS errorKind, runs
			FROM sync_runs WHERE source_id = ? ORDER BY id DESC`
				)
				.all(sourceId) as unknown as SyncHistoryEntry[]);

	return {
		lastCheckedAt: source.last_checked_at,
		lastSyncedAt: source.last_synced_at,
		lastCommit: source.last_commit,
		error: source.error,
		errorKind: errorKind(source.error, source.error_kind),
		cancelled: source.last_outcome === 'cancelled',
		warnings: JSON.parse(source.warnings) as string[],
		pages,
		totals: db
			.prepare(
				`SELECT count(DISTINCT pages.id) AS pages, count(snippets.id) AS snippets,
					coalesce(sum(snippets.tokens), 0) AS tokens
				FROM live_pages AS pages LEFT JOIN snippets ON snippets.page_id = pages.id
				WHERE pages.source_id = ?`
			)
			.get(sourceId) as unknown as SourceStatus['totals'],
		deadLinks: parts.deadLinks ? deadLinks(db, sourceId).length : 0,
		history: history.map((run) => ({
			...run,
			errorKind: errorKind(run.error, run.errorKind)
		}))
	};
}

/** A snippet of a page as the agent operation `read` returns it. */
export interface PreviewSnippet {
	id: string;
	titlePath: string[];
	tokens: number;
	/** The snippet with its `Source:` and `Edit:` lines. */
	markdown: string;
}

/**
 * The snippets of a page in page order: empty for a page without any, undefined when the source
 * has no such page.
 */
export function previewPage(
	db: DatabaseSync,
	source: string,
	file: string
): PreviewSnippet[] | undefined {
	const page = db
		.prepare(
			`SELECT 1 FROM live_pages AS pages
			JOIN sources ON sources.id = pages.source_id
			WHERE sources.slug = ? AND pages.file = ?`
		)
		.get(source, file);
	if (!page) return undefined;
	return readSnippets(db, { source, file }, 'all').map((hit) => ({
		id: grimoireId(hit, hit.anchor),
		titlePath: hit.titlePath,
		tokens: hit.tokens,
		markdown: renderSnippet(hit)
	}));
}

export interface Totals {
	sources: number;
	pages: number;
	snippets: number;
	tokens: number;
	deadLinks: number;
	apiKeys: number;
}

/** The sync state of a source, as the dashboard shows it. */
export interface SourceHealth {
	sourceId: number;
	source: string;
	name: string;
	lastSyncedAt: string | null;
	neverSynced: boolean;
	paused: boolean;
	error: string | null;
	/** As recorded with `error`; null for an error stored before kinds were recorded. */
	errorKind: SyncErrorKind | null;
	/** The first failed run since the last good one; null when none was recorded. */
	failingSince: string | null;
	warnings: string[];
}

/** The sync state of every source, by slug. */
export function sourceHealth(db: DatabaseSync): SourceHealth[] {
	// shortcut: only SYNC_RUNS_KEPT runs are kept, so errors that alternate for long show a later
	// start; store the start with the source if that ever misleads.
	const rows = db
		.prepare(
			`SELECT id AS sourceId, slug AS source, name, last_synced_at AS lastSyncedAt, paused, error,
				error_kind AS errorKind, warnings,
				(SELECT started_at FROM sync_runs
					WHERE source_id = sources.id AND outcome = 'failed' AND id > coalesce(
						(SELECT max(id) FROM sync_runs
							WHERE source_id = sources.id AND outcome IN ('synced', 'unchanged')), 0)
					ORDER BY id LIMIT 1) AS failingSince
			FROM sources
			ORDER BY slug`
		)
		.all() as unknown as (Omit<SourceHealth, 'neverSynced' | 'paused' | 'warnings'> & {
		paused: number;
		warnings: string;
	})[];
	return rows.map((row) => ({
		...row,
		neverSynced: row.lastSyncedAt === null,
		paused: row.paused === 1,
		warnings: JSON.parse(row.warnings) as string[]
	}));
}

/** A source as a problem names it. */
export interface SourceRef {
	sourceId: number;
	source: string;
	name: string;
}

/** One problem of one source, as the dashboard lists it under "needs attention". */
export type Problem = SourceRef &
	(
		| {
				kind: 'error';
				error: string;
				errorKind: SyncErrorKind;
				neverSynced: boolean;
				paused: boolean;
				failingSince: string | null;
		  }
		| { kind: 'duplicate'; overlap: Overlap; other: SourceRef }
		| { kind: 'warnings'; count: number; warnings: string[] }
		| { kind: 'deadLinks'; count: number }
		| { kind: 'paused'; neverSynced: boolean }
		| { kind: 'neverSynced' }
	);

/** The kinds of problem in the order the dashboard shows their groups, the most pressing first. */
export const PROBLEM_KINDS: Problem['kind'][] = [
	'error',
	'duplicate',
	'warnings',
	'deadLinks',
	'paused',
	'neverSynced'
];

/** How many problems of a kind the dashboard shows; the rest is behind "show all". */
export const SHOWN_PER_GROUP = 5;

/** How many warnings of a source the dashboard shows; its status lists them all. */
const WARNINGS_PER_SOURCE = 3;

/** The problems of one kind: how many there are, and the first of them. */
export interface ProblemGroup {
	kind: Problem['kind'];
	total: number;
	shown: Problem[];
}

type Named = { id: number; slug: string; name: string };
type Pair = { kind: Overlap; first: Named; second: Named };

/**
 * The problems of the given sources, one per source and kind, a pair of duplicates once. A sync
 * error already explains why a source never synced, and so does paused polling.
 */
export function problems(
	sources: (SourceHealth & { deadLinks: number })[],
	pairs: Pair[]
): Problem[] {
	const found: Problem[] = [];
	for (const health of sources) {
		const of = { sourceId: health.sourceId, source: health.source, name: health.name };
		if (health.error !== null) {
			found.push({
				...of,
				kind: 'error',
				error: health.error,
				errorKind: errorKind(health.error, health.errorKind)!,
				neverSynced: health.neverSynced,
				paused: health.paused,
				failingSince: health.failingSince
			});
		}
		if (health.warnings.length > 0) {
			found.push({
				...of,
				kind: 'warnings',
				count: health.warnings.length,
				warnings: health.warnings.slice(0, WARNINGS_PER_SOURCE)
			});
		}
		if (health.deadLinks > 0) found.push({ ...of, kind: 'deadLinks', count: health.deadLinks });
		// As the source list sorts it into its state filter, so a group counts what "show all" lists.
		const state = sourceState({
			error: health.error !== null,
			paused: health.paused,
			lastSync: health.lastSyncedAt
		});
		if (state === 'paused') found.push({ ...of, kind: 'paused', neverSynced: health.neverSynced });
		if (state === 'never') found.push({ ...of, kind: 'neverSynced' });
	}
	for (const { kind, first, second } of pairs) {
		found.push({ ...sourceRef(first), kind: 'duplicate', overlap: kind, other: sourceRef(second) });
	}
	return found;
}

/** Its sync fails and never succeeded, so agents get nothing from it. */
const servesNothing = (problem: Problem) => problem.kind === 'error' && problem.neverSynced;

/**
 * `found` by kind in the order of `PROBLEM_KINDS`, each by source name, errors of sources that serve
 * nothing first; empty kinds left out.
 */
export function groupProblems(found: Problem[]): ProblemGroup[] {
	return PROBLEM_KINDS.flatMap((kind) => {
		const ofKind = found
			.filter((problem) => problem.kind === kind)
			.toSorted(
				(a, b) =>
					Number(servesNothing(b)) - Number(servesNothing(a)) ||
					a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
			);
		return ofKind.length === 0
			? []
			: [
					{
						kind,
						total: ofKind.length,
						shown: ofKind.slice(0, SHOWN_PER_GROUP)
					}
				];
	});
}

function sourceRef(source: Named): SourceRef {
	return { sourceId: source.id, source: source.slug, name: source.name };
}

export interface Dashboard {
	totals: Totals;
	attention: ProblemGroup[];
	/** The latest sync run of any source; null while none was ever run. */
	lastCheck: string | null;
	/** How many sources were never synced, whatever the reason. */
	neverSynced: number;
}

/** Every pair of sources that hold the same documentation, or some of it. */
export function sourceOverlaps(db: DatabaseSync) {
	return findOverlaps(listSources(db));
}

/** The overview of every source and key for the admins. */
export function dashboard(db: DatabaseSync): Dashboard {
	const sources = sourceStats(db);
	const sum = (figure: 'pages' | 'snippets' | 'tokens' | 'deadLinks') =>
		sources.reduce((total, source) => total + source[figure], 0);
	const { apiKeys } = db.prepare('SELECT count(*) AS apiKeys FROM api_keys').get() as {
		apiKeys: number;
	};
	const deadLinksOf = new Map(sources.map((source) => [source.id, source.deadLinks]));
	const health = sourceHealth(db).map((health) => ({
		...health,
		deadLinks: deadLinksOf.get(health.sourceId) ?? 0
	}));
	return {
		totals: {
			sources: sources.length,
			pages: sum('pages'),
			snippets: sum('snippets'),
			tokens: sum('tokens'),
			deadLinks: sum('deadLinks'),
			apiKeys
		},
		attention: groupProblems(problems(health, sourceOverlaps(db))),
		lastCheck: sources.reduce<string | null>(
			(latest, { lastCheck }) =>
				lastCheck && (!latest || lastCheck > latest) ? lastCheck : latest,
			null
		),
		neverSynced: sources.filter(({ lastSync }) => lastSync === null).length
	};
}

/** The sources that hold the same documentation as the given one, or some of it. */
export function overlapsOf(
	db: DatabaseSync,
	sourceId: number
): { overlap: Overlap; other: SourceRef }[] {
	return sourceOverlaps(db).flatMap(({ kind, first, second }) => {
		if (first.id === sourceId) return [{ overlap: kind, other: sourceRef(second) }];
		if (second.id === sourceId) return [{ overlap: kind, other: sourceRef(first) }];
		return [];
	});
}

/** How many sources have a sync error, which the management navigation shows on every page. */
export function countFailedSources(db: DatabaseSync): number {
	const { count } = db
		.prepare('SELECT count(*) AS count FROM sources WHERE error IS NOT NULL')
		.get() as { count: number };
	return count;
}
