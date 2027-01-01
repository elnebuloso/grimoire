import { describe, expect, it } from 'vitest';
import { syncOutcome } from './sync-outcome.js';

describe('syncOutcome', () => {
	const fine = { cancelled: false, error: null };
	const broken = { cancelled: false, error: 'fatal: early EOF' };
	it.each([
		[fine, [], false, 'Docs synced.', false],
		[fine, [], true, 'Docs is saved and synced.', false],
		[fine, ['a', 'b'], false, 'Docs synced. These exclusions match no page: a, b', false],
		[broken, [], false, 'Sync of Docs failed.', true],
		[broken, [], true, 'Docs is saved, but its sync fails.', true],
		// A cancelled sync leaves the error of the one before it.
		[{ ...broken, cancelled: true }, [], false, 'Sync of Docs cancelled.', false]
	])(
		'of %j with the unmatched exclusions %j, saved: %s',
		(status, unmatched, saved, text, failed) => {
			expect(syncOutcome('Docs', status, unmatched, saved)).toEqual({ text, failed });
		}
	);
});
