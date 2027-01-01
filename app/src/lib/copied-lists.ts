import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';

/** What came of a question, by the value of the filter that lists it. */
export const MISSED_OUTCOMES: Record<string, () => string> = {
	nothing: m.missed_nothing_found,
	partly: m.missed_answered_partly
};

/**
 * How many entries a copied list holds, for its heading: with a filter also of how many, and what it was
 * filtered by, as the reader does not see the page. Empty filters are left out.
 */
export function listedCount(
	listed: number,
	total: number,
	filters: (string | undefined)[]
): string {
	const set = filters.filter(Boolean).join(', ');
	if (!set) return listed.toLocaleString(getLocale());
	return m.list_filtered({ count: listed, total, filters: set });
}
