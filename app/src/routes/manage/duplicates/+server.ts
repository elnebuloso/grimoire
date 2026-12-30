import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { RequestHandler } from './$types';

// The page was given up: the overview lists the duplicates. Its address is in bookmarks.
export const GET: RequestHandler = () => redirect(308, resolve('/manage'));
