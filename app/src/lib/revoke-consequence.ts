import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { ApiKey } from '#lib/server/api-keys.js';
import { formatDateTime } from './time-zone.js';

/** What revoking a key means, with how much it is used: that tells whether an agent still needs it. */
export function revokeConsequence(
	key: Pick<ApiKey, 'lastUsedAt' | 'requests'>,
	timeZone: string
): string {
	if (!key.lastUsedAt) return m.apikeys_revoke_unused();
	const locale = getLocale();
	const total = key.requests.reduce((sum, day) => sum + day.requests, 0);
	return m.apikeys_revoke_used({
		date: formatDateTime(key.lastUsedAt, locale, timeZone),
		count: total.toLocaleString(locale)
	});
}
