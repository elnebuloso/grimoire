/**
 * Checks the time zone of the instance (`TZ`), an IANA name such as `Europe/Berlin`, and returns
 * its canonical spelling; `UTC` when it is not set. Node itself treats an unknown `TZ` as UTC
 * without a word, so the check goes through `Intl`, which rejects it.
 */
export function parseTimeZone(value: string | undefined): string {
	if (!value) return 'UTC';
	try {
		return new Intl.DateTimeFormat('en', { timeZone: value }).resolvedOptions().timeZone;
	} catch {
		throw new Error(
			`TZ "${value}" is not a known time zone; use an IANA name such as Europe/Berlin`
		);
	}
}

/**
 * A stored timestamp as the UI shows it: in the time zone of the instance, not the browser's, so
 * the server and the hydrated page render the same text.
 *
 * The format per language comes from CLDR through `Intl` and is deliberately not configurable: a
 * format editor, let alone one per language, would cost more upkeep than it brings. Should a real
 * need come up, it becomes a language-independent switch in the settings, such as `hourCycle`,
 * passed on to `Intl.DateTimeFormat` here, never a format string.
 */
export function formatDateTime(iso: string, locale: string, timeZone: string): string {
	return withWholeTime(
		new Intl.DateTimeFormat(locale, {
			timeZone,
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit',
			timeZoneName: 'short'
		}),
		iso
	);
}

/** Formats `iso` so that no narrow cell parts the time from its "AM" or its zone. */
function withWholeTime(format: Intl.DateTimeFormat, iso: string): string {
	return format
		.formatToParts(new Date(iso))
		.map(({ value }, index, parts) =>
			['dayPeriod', 'timeZoneName'].includes(parts[index + 1]?.type) ? '\u00A0' : value
		)
		.join('');
}

/** A `formatDateTime` for a narrow cell: it breaks only between the date and the time. */
export function formatDateTimeInCell(iso: string, locale: string, timeZone: string): string {
	return formatDateTime(iso, locale, timeZone).replace(/ (?=.* )/g, '\u00A0');
}

/** A stored calendar date, `YYYY-MM-DD`, as `formatDateTimeInCell` writes the date, in one piece. */
export function formatDateInCell(date: string, locale: string): string {
	return new Intl.DateTimeFormat(locale, {
		timeZone: 'UTC',
		year: 'numeric',
		month: 'short',
		day: 'numeric'
	})
		.format(new Date(`${date}T00:00:00Z`))
		.replaceAll(' ', '\u00A0');
}

/** A shorter `formatDateTime` without the zone, for columns whose head names the zone. */
export function formatShortDateTime(iso: string, locale: string, timeZone: string): string {
	return new Intl.DateTimeFormat(locale, {
		timeZone,
		dateStyle: 'short',
		timeStyle: 'short'
	}).format(new Date(iso));
}

/** A `formatDateTime` without year and zone, for times of the last weeks below a head that names the zone. */
export function formatRecentDateTime(iso: string, locale: string, timeZone: string): string {
	return withWholeTime(
		new Intl.DateTimeFormat(locale, {
			timeZone,
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		}),
		iso
	);
}

/** The calendar date, `YYYY-MM-DD`, of an instant in a time zone. */
export function dateIn(timeZone: string, instant: Date): string {
	// en-CA writes dates as YYYY-MM-DD.
	return new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(instant);
}

/** A stored calendar date, `YYYY-MM-DD`, as the UI shows it; the date has no time zone. */
export function formatDate(date: string, locale: string): string {
	return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'medium' }).format(
		new Date(`${date}T00:00:00Z`)
	);
}
