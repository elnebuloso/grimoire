import type { Actions, PageServerLoad } from './$types';
import { ENCRYPTION_KEY, SYNC_SCHEDULE } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import { mailer } from '#lib/server/mail/index.js';
import { oidcProviders } from '#lib/server/oidc/index.js';
import { MIN_PASSPHRASE_LENGTH, unreadableTokens } from '#lib/server/instance-export.js';
import { readSettings, saveSettings } from '#lib/server/settings.js';
import { m } from '#lib/paraglide/messages.js';
import type { Forgettable } from '#lib/forms.js';
import { hasPassword } from '#lib/server/auth/auth.js';
import { currentPasswordRefusal } from '#lib/server/current-password-refusal.js';

/** A source whose access token keeps the instance from being exported. */
type Fixable = { id: number; slug: string };

export const load: PageServerLoad = ({ url, locals }) => ({
	settings: readSettings(database()),
	// What the operator set in the environment: shown here, changed there. Of secrets and addresses
	// only whether there are any.
	operator: {
		schedule: SYNC_SCHEDULE,
		now: new Date().toISOString(),
		mail: mailer() !== undefined,
		providers: oidcProviders().map(({ label }) => label)
	},
	minPassphraseLength: MIN_PASSPHRASE_LENGTH,
	// The export asks for the own password.
	hasPassword: hasPassword(database(), locals.user!.id),
	// Set by the export when it refuses; it leads back here.
	exportProblems: url.searchParams
		.getAll('export')
		.map((problem) => exportRefusal(problem, url.searchParams.get('sources') ?? ''))
		.filter((refusal) => refusal !== undefined)
});

// A refusal of the passphrase or the current password marks its field; unreadable tokens are
// fixed on their sources.
function exportRefusal(
	problem: string,
	slugs: string
): (Forgettable & { sources?: Fixable[] }) | undefined {
	if (problem === 'passphrase-too-short') {
		const error = m.export_passphrase_too_short({ min: MIN_PASSPHRASE_LENGTH });
		return { error, field: 'passphrase' };
	}
	if (problem === 'passphrase-mismatch') {
		return { error: m.export_passphrase_mismatch(), field: 'repeat' };
	}
	if (
		problem === 'wrong-current-password' ||
		problem === 'current-password-missing' ||
		problem === 'blocked'
	) {
		return currentPasswordRefusal(problem);
	}
	if (problem === 'unreadable-tokens') {
		// Looked at anew: the way back from a source whose token was fixed leads to the others.
		const sources = unreadableTokens(
			database(),
			ENCRYPTION_KEY.sourceTokens,
			slugs.split(',')
		) satisfies Fixable[];
		if (sources.length > 0) return { error: m.export_unreadable_tokens(), sources };
	}
	return undefined;
}

export const actions = {
	default: async ({ request }) => {
		const data = await request.formData();
		saveSettings(database(), { syncsPaused: data.get('syncsPaused') === 'on' });
		return { saved: true };
	}
} satisfies Actions;
