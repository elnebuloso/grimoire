import type { PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { dashboard } from '#lib/server/admin/status.js';
import { listSources } from '#lib/server/admin/sources.js';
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
		syncing: listSources(database())
			.filter(({ id }) => id in syncs)
			.map(({ id, name }) => ({ id, name }))
	};
};
