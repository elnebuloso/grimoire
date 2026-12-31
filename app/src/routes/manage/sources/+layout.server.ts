import type { LayoutServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { sourceOverlaps } from '#lib/server/admin/status.js';
import { readSettings } from '#lib/server/settings.js';
import { sourceStats } from '#lib/server/stats.js';
import { SOURCE_LIST } from '#lib/server/source-list.js';
import { listPage, readListParams } from '#lib/list.js';

export const load: LayoutServerLoad = ({ url }) => {
	const params = readListParams(url, SOURCE_LIST);
	const db = database();
	const overlapping = new Set(
		sourceOverlaps(db).flatMap(({ first, second }) => [first.id, second.id])
	);
	const sources = sourceStats(db).map((source) => ({
		...source,
		overlaps: overlapping.has(source.id)
	}));
	return {
		sources: listPage(sources, params, SOURCE_LIST),
		syncsPaused: readSettings(db).syncsPaused,
		filtered: params.search !== '' || Object.keys(params.filters).length > 0
	};
};
