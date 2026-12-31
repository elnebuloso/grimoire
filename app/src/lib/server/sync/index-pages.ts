import { posix } from 'node:path';
import type { IndexedLink, IndexedPage, SourceIndex } from '../db/sources.ts';
import { chunkPage } from '../parsing/chunk.ts';
import { originOf, type LineRun } from '../parsing/include.ts';
import { resolveLinks } from '../parsing/links.ts';
import { splitCode } from '../parsing/markdown.ts';
import { preprocessPage } from '../parsing/preprocess.ts';
import type { SiteConfig } from '../parsing/site-config.ts';
import { configuredSlugify, pythonMarkdownSlugify, type Slugify } from '../parsing/slugs.ts';
import { SyncFailure } from './failure.ts';

/** A page with its includes resolved, ready to be turned into snippets. */
export interface PreparedPage {
	/** Path relative to the source path, e.g. `deploy.md`. */
	file: string;
	markdown: string;
	/** Where the lines of `markdown` come from; undefined when it is the file as it stands. */
	origins?: LineRun[];
	/** Index of the page in the site's `nav`; undefined when it is not listed there. */
	navPosition?: number;
	includeWarnings: string[];
}

/** What a checkout yields before the expensive part: the pages and the site config. */
export interface PreparedSource {
	pages: PreparedPage[];
	siteConfig?: SiteConfig;
	warnings: string[];
}

export interface PagesToIndex extends PreparedSource {
	/** Path of the source in the repository, normalised, e.g. `docs` or `.`. */
	sourcePath: string;
}

/**
 * Turns prepared pages into snippets and links. The Markdown processing that takes most of a
 * sync; it runs in the indexing child process, which plain Node starts, so it imports only what
 * plain Node can load.
 * A page that cannot be processed is skipped with a warning. When pages were found but none could
 * be processed, it throws instead: an empty index would replace the working one.
 */
export function indexPages(
	job: PagesToIndex,
	onPage: (path: string) => void = () => {}
): Omit<SourceIndex, 'commit'> {
	const warnings = [...job.warnings];
	let slugify: Slugify = pythonMarkdownSlugify;
	if (job.siteConfig) {
		const configured = configuredSlugify(job.siteConfig.settings);
		slugify = configured.slugify;
		if (configured.warning) warnings.push(`${job.siteConfig.file}: ${configured.warning}`);
	}

	const indexed: Omit<IndexedPage, 'searchTexts'>[] = [];
	for (const { file, markdown, navPosition, includeWarnings } of job.pages) {
		warnings.push(...includeWarnings);
		onPage(posix.join(job.sourcePath, file));
		try {
			const metadata = preprocessPage(markdown);
			const chunked = chunkPage(metadata, file, slugify);
			indexed.push({ file, navPosition, metadata, chunked });
		} catch (error) {
			warnings.push(`${posix.join(job.sourcePath, file)}: skipped, ${(error as Error).message}`);
		}
	}

	if (job.pages.length > 0 && indexed.length === 0) {
		throw new SyncFailure('noPage', `no page could be indexed, ${warnings.at(-1)}`);
	}

	const linked = resolveLinks(new Map(indexed.map((page) => [page.file, page.chunked])));
	const pages = indexed.map((page) => {
		const chunked = linked.pages.get(page.file)!;
		const searchTexts = chunked.snippets.map((snippet) => splitCode(snippet.content));
		return { ...page, chunked, searchTexts };
	});
	const originsOf = new Map(job.pages.map(({ file, origins }) => [file, origins]));
	const links = linked.links.map(({ written, ...link }): IndexedLink => {
		if (!written) return link;
		const page = posix.join(job.sourcePath, link.file);
		const origins = originsOf.get(link.file);
		const { path, line } = origins
			? originOf(origins, written.line)
			: { path: page, line: written.line };
		const includedFile = path === page ? undefined : path;
		return { ...link, written: written.written, includedFile, line };
	});
	return { pages, links, warnings };
}
