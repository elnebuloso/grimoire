import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad, RequestEvent } from './$types';
import { ENCRYPTION_KEY, GIT_ALLOWED_HOSTS } from '$app/env/private';
import type { Refusal } from '#lib/forms.js';
import { database } from '#lib/server/db/index.js';
import { migrations } from '#lib/server/db/schema.js';
import {
	checkAdminAccount,
	checkSetupToken,
	login,
	looksLikeEmail,
	MIN_PASSWORD_LENGTH,
	normalizeEmail,
	setupAdmin,
	SESSION_COOKIE,
	sessionCookieOptions
} from '#lib/server/auth/auth.js';
import { authRefusal } from '#lib/server/auth/auth-messages.js';
import { importExport, type ImportProblem } from '#lib/server/instance-import.js';
import { log } from '#lib/server/log.js';
import { connectionPolicy, refusedSources } from '#lib/server/sync/connection-policy.js';
import { m } from '#lib/paraglide/messages.js';

// A plain form needs no JavaScript; hydrating it would reset what was typed before it finished.
export const csr = false;

// The access hook decides; thrown here, the error renders in the layout.
export const load: PageServerLoad = ({ locals }) => {
	if (locals.accessDenied) error(404, m.error_setup_done(), { gone: 'setup' });
	return { minPasswordLength: MIN_PASSWORD_LENGTH };
};

/**
 * The token for the page that sent it, so that it need not be copied from the log again. Only for
 * the right one; the page that holds it is kept nowhere.
 */
function acceptedToken(token: string, setHeaders: RequestEvent['setHeaders']): string {
	setHeaders({ 'cache-control': 'no-store' });
	return token;
}

// The field a refusal concerns, marked on the page; none when it is about the instance.
const IMPORT_REFUSALS: Record<ImportProblem, { message: () => string; field?: string }> = {
	'instance-not-empty': { message: () => m.import_instance_not_empty() },
	'not-an-export': { message: () => m.import_not_an_export(), field: 'file' },
	'newer-format': { message: () => m.import_newer_version(), field: 'file' },
	'newer-schema': { message: () => m.import_newer_version(), field: 'file' },
	'wrong-passphrase-or-damaged': { message: () => m.import_wrong_passphrase(), field: 'passphrase' }
};

export const actions = {
	create: async ({ request, cookies, getClientAddress, setHeaders }) => {
		const data = await request.formData();
		const form = {
			token: String(data.get('token') ?? '').trim(),
			email: String(data.get('email') ?? ''),
			password: String(data.get('password') ?? '')
		};
		const db = database();
		const wrongToken = checkSetupToken(db, form.token);
		const refuse = (problems: Refusal[]) => {
			const token = wrongToken ? undefined : acceptedToken(form.token, setHeaders);
			// A password is not sent back.
			return fail(400, { problems, token, email: form.email, again: form.password !== '' });
		};
		// Everything the form lacks at once.
		const problems: Refusal[] = [];
		if (wrongToken) problems.push(authRefusal(wrongToken.error));
		if (!looksLikeEmail(normalizeEmail(form.email))) problems.push(authRefusal('email-invalid'));
		if (form.password.length < MIN_PASSWORD_LENGTH) {
			problems.push(authRefusal('password-too-short'));
		}
		if (problems.length > 0) return refuse(problems);
		const refused = await setupAdmin(db, form);
		if (refused) return refuse([authRefusal(refused.error)]);
		const result = await login(db, getClientAddress(), form);
		if ('session' in result) cookies.set(SESSION_COOKIE, result.session, sessionCookieOptions);
		redirect(303, '/manage?welcome');
	},

	// Instead of the first admin: the admins of the export log in with their own accounts.
	import: async ({ request, setHeaders }) => {
		const data = await request.formData();
		const db = database();
		const sentToken = String(data.get('token') ?? '').trim();
		const passphrase = String(data.get('passphrase') ?? '');
		const sentFile = data.get('file');
		const file = sentFile instanceof File && sentFile.size > 0 ? sentFile : undefined;
		const wrongToken = checkSetupToken(db, sentToken);
		const refuse = (problems: Refusal[]) => {
			const token = wrongToken ? undefined : acceptedToken(sentToken, setHeaders);
			// A browser fills in no file again, and a passphrase is not sent back.
			const again = Boolean(file || passphrase);
			return fail(400, { problems, token, import: true, again });
		};
		const problems: Refusal[] = [];
		if (wrongToken) problems.push(authRefusal(wrongToken.error));
		if (!file) problems.push({ error: m.import_no_file(), field: 'file' });
		if (!passphrase) problems.push({ error: m.import_no_passphrase(), field: 'passphrase' });
		if (!file || problems.length > 0) return refuse(problems);
		const result = await importExport(
			db,
			Buffer.from(await file.arrayBuffer()),
			passphrase,
			migrations,
			ENCRYPTION_KEY.sourceTokens
		);
		if ('error' in result) {
			const { message, field } = IMPORT_REFUSALS[result.error];
			return refuse([{ error: message(), field }]);
		}
		checkAdminAccount(db);
		log.info(`export imported on the setup page: ${result.users} users, ${result.sources} sources`);
		const unreachable = await refusedSources(db, connectionPolicy(GIT_ALLOWED_HOSTS));
		for (const { slug, reason } of unreachable) {
			log.warn(`imported source ${slug} cannot sync: ${reason}`);
		}
		const named = unreachable.map(({ slug }) => `&refused=${encodeURIComponent(slug)}`).join('');
		redirect(303, `/login?imported${named}`);
	}
} satisfies Actions;
