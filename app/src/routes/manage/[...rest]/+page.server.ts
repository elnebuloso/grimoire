import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// An address below /manage without a page: matched here, its error keeps the menus of the area.
export const load: PageServerLoad = () => error(404);
