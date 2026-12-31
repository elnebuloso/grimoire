import type { ListSpec } from '#lib/list.js';
import { sourceState, type SourceFilter } from '#lib/source-state.js';
import type { Overlap } from '#lib/server/admin/duplicates.js';
import type { SourceStats } from '#lib/server/stats.js';

/** `overlap`: another source holds the same documentation or some of it; only management knows. */
type ListedSource = SourceStats & { overlap?: Overlap };

// Every filter of `SOURCE_FILTERS` must be one of the list; a renamed one fails here.
const filters: Record<SourceFilter | 'visibility', (source: ListedSource) => string> = {
	status: (source) => sourceState(source),
	visibility: (source) => source.visibility,
	warnings: (source) => (source.warnings > 0 ? 'yes' : 'no'),
	overlaps: (source) => (source.overlap ? 'yes' : 'no')
};

/** How every list of sources searches, filters and sorts. */
export const SOURCE_LIST: ListSpec<ListedSource> = {
	search: (source) => `${source.name} ${source.slug} ${source.description}`,
	filters,
	sorts: {
		name: (source) => source.name,
		status: (source) => sourceState(source),
		checked: (source) => source.lastCheck
	}
};
