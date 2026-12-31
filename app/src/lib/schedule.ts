import { Cron } from 'croner';

/**
 * The next `count` runs of a cron schedule after `after`, read in `timeZone`, as the sync
 * scheduler plans them; undefined while the expression is not a valid five-field schedule or
 * never runs.
 */
export function upcomingRuns(
	expression: string,
	timeZone: string,
	after: Date,
	count = 3
): Date[] | undefined {
	try {
		const runs = new Cron(expression.trim(), { mode: '5-part', timezone: timeZone }).nextRuns(
			count,
			after
		);
		return runs.length > 0 ? runs : undefined;
	} catch {
		return undefined;
	}
}

/** The next runs of a schedule as text in the time zone of the instance; undefined as above. */
export function describeRuns(
	expression: string,
	locale: string,
	timeZone: string,
	after: Date
): string | undefined {
	const format = new Intl.DateTimeFormat(locale, {
		timeZone,
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	});
	return upcomingRuns(expression, timeZone, after)
		?.map((run) => format.format(run))
		.join(' · ');
}
