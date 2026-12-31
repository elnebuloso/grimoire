import type { LayoutServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import type { Overlap } from '#lib/server/admin/duplicates.js';
import { sourceOverlaps } from '#lib/server/admin/status.js';
import { readSettings } from '#lib/server/settings.js';
import { sourceStats } from '#lib/server/stats.js';
import { SOURCE_LIST } from '#lib/server/source-list.js';
import { listPage, readListParams } from '#lib/list.js';

export const load: LayoutServerLoad = ({ url }) => {
	const params = readListParams(url, SOURCE_LIST);
	const db = database();
	const overlaps = new Map<number, Overlap>();
	for (const { kind, first, second } of sourceOverlaps(db))
		for (const { id } of [first, second])
			if (kind === 'duplicate' || !overlaps.has(id)) overlaps.set(id, kind);
	const sources = sourceStats(db).map((source) => ({
		...source,
		overlap: overlaps.get(source.id)
	}));
	return {
		sources: listPage(sources, params, SOURCE_LIST),
		syncsPaused: readSettings(db).syncsPaused,
		filtered: params.search !== '' || Object.keys(params.filters).length > 0
	};
};
