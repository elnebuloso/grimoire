import type { DatabaseSync } from 'node:sqlite';
import { posix } from 'node:path';
import type { RootContent } from 'mdast';
import { visit } from 'unist-util-visit';
import type { SourceScope } from './api-keys';
import { querySources } from './agent/operations';
import type { SnippetHit } from './search/query';
import { grimoireId } from './grimoire-id';
import { parseMarkdown } from './parsing/markdown';
import { documentationUrl, repositoryFileUrl } from './reading-links';
import { m } from '#lib/paraglide/messages.js';
import type { Refusal } from '#lib/forms.js';

/** Where a hit stands. */
export interface QueryFormPlace {
	/** The titles down to the section, without the source. */
	titlePath: string[];
	/** The name of its source. */
	source: string;
	/** The section on the documentation site, or the file in the repository. */
	href: string;
	onSite: boolean;
}

/** A hit as the page shows it: to read, and where to read on. */
export interface QueryFormHit extends QueryFormPlace {
	/** Its grimoire ID, with the number of its part where a section was split. */
	id: string;
	content: RootContent[];
}

export interface QueryFormAnswer {
	hits: QueryFormHit[];
	/** The sections that did not fit into the answer. */
	skipped: QueryFormPlace[];
	/** Words of the question that no searched source contains. */
	unknown: {
		word: string;
		/** What was searched instead: another word, or the beginning of longer ones, ending in `*`. */
		searchedAs?: string;
	}[];
	/** Words of a long question that were not searched. */
	leftOut: string[];
	/** The answer exactly as an agent gets it. */
	raw: string;
}

export interface QueryFormState {
	question: string;
	/** Why the question was not asked. */
	refusal?: Refusal;
	answer?: QueryFormAnswer;
}

/** What the answer names of a source besides the hit itself. */
export type AnswerSource = { slug: string; name: string; docsUrl: string | null };

/** How the last title of a part of a split section ends, such as " (2/12)". */
const PART = / \(\d+\/\d+\)$/;

/**
 * The question of `?q=`, answered like the agent operation `query` across all of `scope`, without
 * recording one that found nothing. No `q` means nothing was asked yet.
 */
export function answerQueryForm(
	db: DatabaseSync,
	url: URL,
	scope: SourceScope,
	sources: AnswerSource[]
): QueryFormState {
	const question = url.searchParams.get('q');
	if (question === null) return { question: '' };
	if (!question.trim())
		return { question, refusal: { error: m.query_error_question(), field: 'q' } };

	const result = querySources(db, { query: question }, scope);
	const bySlug = new Map(sources.map((source) => [source.slug, source]));
	const place = (hit: SnippetHit) => placeOf(hit, bySlug.get(hit.source));
	return {
		question,
		answer: {
			hits: inReadingOrder(result.hits).map((hit) => ({
				...place(hit),
				id: idOf(hit),
				content: contentOf(hit)
			})),
			// One entry stands for all parts of a split section, so it names none of them.
			skipped: result.skipped.map((hit) => {
				const { titlePath, ...rest } = place(hit);
				const title = titlePath.pop() ?? '';
				titlePath.push(hit.parts > 1 ? title.replace(PART, '') : title);
				return { ...rest, titlePath };
			}),
			unknown: result.unknown.map((word) => ({ word, searchedAs: result.corrections.get(word) })),
			leftOut: result.leftOut,
			raw: result.markdown
		}
	};
}

/** The parts of a split section, which share one ID, in their order where the best of them stands. */
function inReadingOrder(hits: SnippetHit[]): SnippetHit[] {
	const id = (hit: SnippetHit) => grimoireId(hit, hit.anchor);
	// Their last titles differ in the number only, such as "(2/12)".
	const title = (hit: SnippetHit) => hit.titlePath.at(-1) ?? '';
	const order = [...new Set(hits.map(id))];
	return hits.toSorted(
		(a, b) =>
			order.indexOf(id(a)) - order.indexOf(id(b)) ||
			title(a).localeCompare(title(b), 'en', { numeric: true })
	);
}

/** The parts of a split section share one grimoire ID. */
function idOf(hit: SnippetHit): string {
	const part = hit.parts > 1 ? (PART.exec(hit.titlePath.at(-1) ?? '')?.[0] ?? '') : '';
	return grimoireId(hit, hit.anchor) + part;
}

function contentOf(hit: SnippetHit): RootContent[] {
	const tree = parseMarkdown(hit.content);
	// Where a node stood in the text is of no use to the page, and longer than the text.
	visit(tree, (node) => void delete node.position);
	return tree.children;
}

function placeOf(hit: SnippetHit, source: AnswerSource | undefined): QueryFormPlace {
	const docsUrl = source?.docsUrl;
	return {
		titlePath: hit.titlePath.slice(1),
		source: source?.name ?? hit.source,
		href: docsUrl
			? documentationUrl(docsUrl, hit.file, hit.anchor)
			: repositoryFileUrl(hit.gitUrl, hit.branch, posix.join(hit.path, hit.file)),
		onSite: Boolean(docsUrl)
	};
}
