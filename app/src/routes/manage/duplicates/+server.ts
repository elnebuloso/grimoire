import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { sourceFilterQuery } from '#lib/source-state.js';
import type { RequestHandler } from './$types';

// The page was given up for a filter of the source list. Its address is in bookmarks.
export const GET: RequestHandler = () =>
	redirect(308, resolve('/manage/sources') + sourceFilterQuery('overlaps', 'yes'));
