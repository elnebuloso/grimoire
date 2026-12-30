import type { DatabaseSync } from 'node:sqlite';
import type { ListSpec } from '#lib/list.js';
import type { Visibility } from '#lib/source-fields.js';
import { repositoryUrl } from './reading-links';
import type { SourceScope } from './api-keys';
import { inScope } from './search/query';
import type { SourceStats } from './stats';

/** What the start page tells anyone about a source: nothing on how it is doing. */
export interface StartSource {
	id: number;
	name: string;
	description: string;
	visibility: Visibility;
	pages: number;
	/** Its documentation site, or its repository; null for a visitor to an internal source. */
	href: string | null;
}

export const START_LIST: ListSpec<StartSource> = {
	search: (source) => `${source.name} ${source.description}`,
	sorts: { name: (source) => source.name, pages: (source) => source.pages }
};

export function startSources(
	db: DatabaseSync,
	stats: SourceStats[],
	scope: SourceScope
): StartSource[] {
	const gitUrls = new Map(
		(
			db.prepare('SELECT id, git_url AS gitUrl FROM sources').all() as {
				id: number;
				gitUrl: string;
			}[]
		).map(({ id, gitUrl }) => [id, gitUrl])
	);
	return stats.map((source) => ({
		id: source.id,
		name: source.name,
		description: source.description,
		visibility: source.visibility,
		pages: source.pages,
		href: inScope(scope, source)
			? (source.docsUrl ?? repositoryUrl(gitUrls.get(source.id) ?? ''))
			: null
	}));
}
