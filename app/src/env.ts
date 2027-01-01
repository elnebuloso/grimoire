import { defineEnvVars } from '@sveltejs/kit/env';
import { building } from '$app/env';
import { parseEncryptionKey } from '#lib/server/secret-encryption.js';
import { parseSchedule } from '#lib/server/sync/schedule.js';
import { parseAllowedOrigins } from '#lib/server/sync/url-include.js';
import { parseAllowedHosts } from '#lib/server/sync/connection-policy.js';
import { oneOf, parseLogFormat, parseLogLevel } from '#lib/server/log.js';
import { THEMES } from '#lib/theme.js';
import { parseTimeZone } from '#lib/time-zone.js';
import { parseBaseUrl, parseSmtpPort } from '#lib/server/mail/smtp.js';
// Not from Paraglide's runtime, which is generated later than this file is read in a fresh clone.
import { locales } from '../project.inlang/settings.json';

export const variables = defineEnvVars({
	DATABASE_PATH: {
		description: 'Path of the SQLite file; the schema is created on first start',
		// Required when the server starts, not while the image is built.
		schema: (value) => {
			if (!value && !building) throw new Error('path of the SQLite file is required');
			return value ?? '';
		}
	},
	MIGRATE_ONLY: {
		description:
			'With `true`, migrate the database and exit without serving, e.g. in an init container',
		schema: (value) => value === 'true'
	},
	ENCRYPTION_KEY: {
		description:
			'Key encrypting the Git access tokens of sources and the secrets forms carry between requests; 32 bytes, base64',
		schema: (value) =>
			building
				? {
						sourceTokens: Buffer.alloc(0),
						formSecrets: Buffer.alloc(0),
						oidcFlows: Buffer.alloc(0)
					}
				: parseEncryptionKey(value)
	},
	SYNC_SCHEDULE: {
		description:
			'When sources without their own schedule are checked for new commits: cron expression with five fields, in the time zone `TZ`; default every 5 minutes',
		schema: (value) => parseSchedule(value || '*/5 * * * *')
	},
	INDEXING_DEADLINE_MINUTES: {
		description:
			'How long indexing one source may take before its sync fails, in whole minutes up to 1440; default 10',
		schema: (value) => {
			const minutes = Number(value || '10');
			if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
				throw new Error(
					`INDEXING_DEADLINE_MINUTES must be whole minutes from 1 to 1440, got "${value}"`
				);
			}
			return minutes;
		}
	},
	TZ: {
		description:
			'Time zone of the instance, an IANA name such as `Europe/Berlin`: schedules run and the UI shows times in it; default UTC',
		schema: parseTimeZone
	},
	INCLUDE_URL_ALLOW: {
		description:
			'Origins pages may include files from by URL (`url_download` of pymdownx.snippets), `https://` only, separated by commas; empty: none',
		schema: parseAllowedOrigins
	},
	GIT_ALLOWED_HOSTS: {
		description:
			'Git hosts the server may reach although they are not public, such as an internal GitLab: exact host names, separated by commas; still `https` only; empty: public hosts only',
		schema: parseAllowedHosts
	},
	LOG_FORMAT: {
		description:
			'`ecs` writes one JSON object per line in the Elastic Common Schema, `pretty` readable text for local development; default `ecs`',
		schema: parseLogFormat
	},
	SMTP_HOST: {
		description:
			'SMTP server grimoire sends mail through, such as password reset links; empty: no mail is sent and the functions that need it are not offered',
		schema: (value) => value ?? ''
	},
	SMTP_PORT: {
		description:
			'Port of the SMTP server; 465 uses TLS from the start, others STARTTLS; default 587',
		schema: parseSmtpPort
	},
	SMTP_ALLOW_PLAINTEXT: {
		description:
			'With `true`, send without TLS when the SMTP server offers no STARTTLS, such as a local mail catcher; otherwise such a server gets no mail',
		schema: (value) => value === 'true'
	},
	SMTP_USER: {
		description: 'User name at the SMTP server; empty: send without logging in',
		schema: (value) => value ?? ''
	},
	SMTP_PASSWORD: {
		description: 'Password of `SMTP_USER`',
		schema: (value) => value ?? ''
	},
	SMTP_FROM: {
		description:
			'Sender address of the mails, such as `grimoire <grimoire@example.com>`; required with `SMTP_HOST`',
		schema: (value) => value ?? ''
	},
	BASE_URL: {
		description:
			'Where grimoire is reached, such as `https://grimoire.example.com`; absolute links (mails, start page, `llms.txt`) point there, else to the address of the request; required with `SMTP_HOST`',
		schema: parseBaseUrl
	},
	OIDC_PROVIDERS: {
		description:
			'Keys of the identity providers users may log in with, such as `gitlab entra`; each needs `OIDC_<KEY>_ISSUER`, `_CLIENT_ID` and `_CLIENT_SECRET` and takes `_LABEL`, `_ALLOWED_DOMAINS` and `_REQUIRED_CLAIMS`, read from the environment of the process; requires `BASE_URL`; empty: none',
		schema: (value) => value ?? ''
	},
	GRIMOIRE_VERSION: {
		description:
			'Release version of grimoire; the image sets it, operators leave it alone; default `0.0.0` in development',
		schema: (value) => value?.trim() || '0.0.0'
	},
	INSTANCE_NAME: {
		description:
			'Name agents see: MCP server, agent instructions, the server name in `claude mcp add`; default `grimoire`',
		schema: (value) => value?.trim() || 'grimoire'
	},
	INSTANCE_TITLE: {
		description:
			'Title the instance shows to people: page titles, start page heading, mails; default `grimoire`',
		schema: (value) => value?.trim() || 'grimoire'
	},
	DEFAULT_LANGUAGE: {
		description:
			'Language of a browser in which none was picked: `en` or `de`; empty: the language the browser asks for, else English',
		schema: (value) => (value ? oneOf('DEFAULT_LANGUAGE', value, locales) : '')
	},
	DEFAULT_THEME: {
		description:
			'Colour scheme of a browser in which none was picked: `system`, `light` or `dark`; default `system`',
		schema: (value) => oneOf('DEFAULT_THEME', value || 'system', THEMES)
	},
	LOG_LEVEL: {
		description: 'Lowest level that is written: `error`, `warn`, `info` or `debug`; default `info`',
		schema: parseLogLevel
	}
});
