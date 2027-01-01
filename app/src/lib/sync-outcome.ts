import { m } from '#lib/paraglide/messages.js';

/**
 * What to say about the sync of `name` that just ended, by the state it left. `saved`: in place of
 * the message that the source was saved, which it then repeats.
 */
export function syncOutcome(
	name: string,
	status: { cancelled: boolean; error: string | null },
	unmatchedExclusions: string[],
	saved = false
): { text: string; failed: boolean } {
	if (status.cancelled) return { text: m.source_sync_cancelled({ name }), failed: false };
	if (status.error) {
		const text = saved ? m.source_saved_sync_failed({ name }) : m.source_sync_failed({ name });
		return { text, failed: true };
	}
	if (unmatchedExclusions.length > 0) {
		const exclusions = unmatchedExclusions.join(', ');
		return { text: m.source_sync_done_unmatched({ name, exclusions }), failed: false };
	}
	const text = saved ? m.source_saved_synced({ name }) : m.source_sync_done({ name });
	return { text, failed: false };
}
