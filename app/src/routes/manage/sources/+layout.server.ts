import type { LayoutServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { sourceStats } from '#lib/server/stats.js';
import { SOURCE_LIST } from '#lib/server/source-list.js';
import { syncPending } from '#lib/server/sync/index.js';
import { listPage, readListParams } from '#lib/list.js';

export const load: LayoutServerLoad = ({ url, depends }) => {
	depends('app:sources');
	const params = readListParams(url, SOURCE_LIST);
	const list = listPage(sourceStats(database()), params, SOURCE_LIST);
	return {
		sources: {
			...list,
			rows: list.rows.map((source) => ({ ...source, syncing: syncPending(source.id) }))
		},
		filtered: params.search !== '' || Object.keys(params.filters).length > 0
	};
};
