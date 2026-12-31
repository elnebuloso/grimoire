import type { PageServerLoad } from './$types';
import { runningSyncs } from '#lib/server/sync/index.js';

// Here and in the page of a source, not in the layout, which does not load again between them.
export const load: PageServerLoad = () => ({ syncs: runningSyncs() });
