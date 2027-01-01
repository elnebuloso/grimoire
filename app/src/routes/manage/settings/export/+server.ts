import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ENCRYPTION_KEY, INSTANCE_TITLE, TZ } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import { checkCurrentPassword, SESSION_COOKIE } from '#lib/server/auth/auth.js';
import { migrations } from '#lib/server/db/schema.js';
import { MIN_PASSPHRASE_LENGTH, writeExport } from '#lib/server/instance-export.js';
import { log } from '#lib/server/log.js';
import { slugify } from '#lib/slug.js';
import { dateIn } from '#lib/time-zone.js';

/**
 * Downloads the real state of the instance, encrypted with the passphrase of the form. A refusal
 * leads back to the settings with its codes, all at once for what the form itself lacks; the passphrase is never sent back to be filled in.
 */
export const POST: RequestHandler = async ({ request, locals, cookies, getClientAddress }) => {
	const data = await request.formData();
	const passphrase = String(data.get('passphrase') ?? '');
	const current = String(data.get('current') ?? '');
	const problems: string[] = [];
	if (!current) problems.push('current-password-missing');
	if (passphrase.length < MIN_PASSPHRASE_LENGTH) problems.push('passphrase-too-short');
	else if (passphrase !== String(data.get('repeat') ?? '')) problems.push('passphrase-mismatch');
	if (problems.length > 0) refuse(problems);
	// The file reveals every access token to whoever chose the passphrase: the current password
	// shows that the admin asks for it, not someone who found the session open.
	const checked = await checkCurrentPassword(
		database(),
		getClientAddress(),
		cookies.get(SESSION_COOKIE) ?? '',
		current
	);
	if ('error' in checked) refuse([checked.error]);

	const result = await writeExport(database(), migrations, ENCRYPTION_KEY.sourceTokens, passphrase);
	if ('error' in result) refuse([result.error], result.sources);

	log.info(`instance exported by user ${locals.user!.id}`);
	return new Response(new Uint8Array(result.file), {
		headers: {
			'content-type': 'application/octet-stream',
			'content-disposition': `attachment; filename="${fileName(new Date())}"`,
			'cache-control': 'no-store'
		}
	});
};

function refuse(problems: string[], sources: string[] = []): never {
	const query = new URLSearchParams(problems.map((problem) => ['export', problem]));
	if (sources.length > 0) query.set('sources', sources.join(','));
	redirect(303, `/manage/settings?${query}#export`);
}

// Names the instance and the day, so exports of several instances and days stay apart.
function fileName(now: Date): string {
	return `${slugify(INSTANCE_TITLE) || 'grimoire'}-${dateIn(TZ, now)}.grimoire-export`;
}
