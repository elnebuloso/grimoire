import type { LayoutServerLoad } from './$types';
import { DEFAULT_THEME, GRIMOIRE_VERSION, INSTANCE_TITLE, TZ } from '$app/env/private';
import { mayOpen } from '#lib/server/auth/access.js';
import { THEME_COOKIE, themeFrom } from '#lib/theme.js';

export const load: LayoutServerLoad = ({ cookies, locals, depends }) => {
	depends('app:theme');
	const { user } = locals;
	return {
		// The header links only to pages the user may open.
		user: user && {
			name: user.email,
			mayManage: mayOpen(user, '/manage')
		},
		// Every page formats times in it, also after hydration in a browser in another zone.
		timeZone: TZ,
		// What the theme switch shows as picked; the page itself gets it from the server hook.
		theme: themeFrom(cookies.get(THEME_COOKIE), DEFAULT_THEME),
		instanceTitle: INSTANCE_TITLE,
		version: GRIMOIRE_VERSION
	};
};
