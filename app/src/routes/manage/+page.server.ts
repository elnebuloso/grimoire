import type { PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { dashboard } from '#lib/server/admin/status.js';
import { countMissedQueries } from '#lib/server/missed-queries.js';
import { runningSyncs } from '#lib/server/sync/index.js';
import { readSettings } from '#lib/server/settings.js';

export const load: PageServerLoad = () => {
	return {
		...dashboard(database()),
		missedQueries: countMissedQueries(database()),
		syncsPaused: readSettings(database()).syncsPaused,
		syncs: runningSyncs()
	};
};
