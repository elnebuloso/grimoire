import { m } from '#lib/paraglide/messages.js';
import type { ApiKey } from '#lib/server/api-keys.js';
import { dateIn } from '#lib/time-zone.js';

const SOON_DAYS = 14;
// As far back as the requests of a key are counted.
const UNUSED_DAYS = 90;

/** Why a key wants looking after; the values of the filter `status`. */
const KEY_STATUSES = {
	expired: m.apikeys_status_expired,
	soon: m.apikeys_status_soon,
	unused: m.apikeys_status_unused
};
type KeyStatus = keyof typeof KEY_STATUSES;

/** The days from one calendar date to another, both `YYYY-MM-DD`. */
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/** Whether the last day of a key has passed or is near; undefined for neither. Both are `YYYY-MM-DD`. */
export function expiryStatus(
	validUntil: string | null,
	today: string
): 'expired' | 'soon' | undefined {
	if (validUntil === null) return undefined;
	const daysLeft = daysBetween(today, validUntil);
	if (daysLeft < 0) return 'expired';
	return daysLeft <= SOON_DAYS ? 'soon' : undefined;
}

/** Everything a key wants looking after for: an expired one may be unused as well. */
export function keyStatuses(
	{ validUntil, lastUsedAt }: Pick<ApiKey, 'validUntil' | 'lastUsedAt'>,
	today: string,
	timeZone: string
): KeyStatus[] {
	const expiry = expiryStatus(validUntil, today);
	const unused =
		lastUsedAt === null ||
		daysBetween(dateIn(timeZone, new Date(lastUsedAt)), today) >= UNUSED_DAYS;
	return [...(expiry ? [expiry] : []), ...(unused ? (['unused'] as const) : [])];
}

/** The select beside the search of a list of keys. */
export const keyStatusFilter = () => ({
	name: 'status',
	label: m.source_status(),
	options: Object.entries(KEY_STATUSES).map(([value, label]) => ({ value, label: label() }))
});
