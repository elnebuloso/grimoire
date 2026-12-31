import type { PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { answerQueryForm } from '#lib/server/query-form.js';
import { START_LIST, startSources } from '#lib/server/start-page.js';
import { sourceStats } from '#lib/server/stats.js';
import { listPage, readListParams } from '#lib/list.js';
import { inScope, viewerScope } from '#lib/server/search/query.js';
import { connectTarget } from '#lib/server/connect.js';

export const load: PageServerLoad = ({ url, locals }) => {
	const db = database();
	// The same sources an API key of the user reads; for a visitor the public ones.
	const scope = viewerScope(locals.user ? 'user' : 'visitor');
	const stats = sourceStats(db);
	const readable = stats.filter((source) => inScope(scope, source));
	const searched = readable.filter((source) => source.pages > 0);
	// Every source is listed to anyone, so the scope of the instance shows before logging in; its
	// content is read only within the viewer's scope.
	const sources = startSources(db, stats, scope);
	const params = readListParams(url, START_LIST);
	return {
		sources: listPage(sources, params, START_LIST, 10),
		total: sources.length,
		readable: readable.length,
		searched: searched.length,
		query: searched.length > 0 ? answerQueryForm(db, url, scope, searched) : undefined,
		...connectTarget(url)
	};
};
