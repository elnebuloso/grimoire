import type { PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { dashboard, sourceHealth } from '#lib/server/admin/status.js';
import { runningSyncs } from '#lib/server/sync/index.js';
import { readSettings } from '#lib/server/settings.js';

export const load: PageServerLoad = () => {
	const { totals, attention } = dashboard(database());
	const syncs = runningSyncs();
	return {
		totals,
		attention,
		syncsPaused: readSettings(database()).syncsPaused,
		syncs,
		// By name; a source deleted while it syncs has none.
		syncing: sourceHealth(database())
			.filter(({ sourceId }) => sourceId in syncs)
			.map(({ sourceId, name, error }) => ({ id: sourceId, name, failed: error !== null }))
	};
};
