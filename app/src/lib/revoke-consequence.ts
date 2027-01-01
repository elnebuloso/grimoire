import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { ApiKey } from '#lib/server/api-keys.js';
import { formatDateTime } from './time-zone.js';

/** What revoking a key means, with how much it is used: that tells whether an agent still needs it. */
export function revokeConsequence(
	key: Pick<ApiKey, 'lastUsedAt' | 'requests'> & { expired: boolean },
	timeZone: string
): string {
	if (!key.lastUsedAt) return `${m.apikeys_revoke_unused()} ${m.apikeys_revoke_final()}`;
	const locale = getLocale();
	const total = key.requests.reduce((sum, day) => sum + day.requests, 0);
	const used = m.apikeys_revoke_used({
		date: formatDateTime(key.lastUsedAt, locale, timeZone),
		count: total
	});
	// An expired key gives no access that could be lost.
	const access = key.expired ? [] : [m.apikeys_revoke_loses_access()];
	return [used, ...access, m.apikeys_revoke_final()].join(' ');
}
