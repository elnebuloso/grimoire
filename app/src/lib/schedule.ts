import { Cron } from 'croner';
import { dateIn } from './time-zone';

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

/**
 * The next runs of a schedule as text in the time zone of the instance; undefined as above. Each is
 * in one piece and names its day only when it is not that of the run before.
 */
export function describeRuns(
	expression: string,
	locale: string,
	timeZone: string,
	after: Date
): string | undefined {
	// "1:50 PM", but "01:50" on a clock of 24 hours.
	const { hour12 } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions();
	const time = { timeZone, hour: hour12 ? 'numeric' : '2-digit', minute: '2-digit' } as const;
	const format = new Intl.DateTimeFormat(locale, time);
	const formatWithDay = new Intl.DateTimeFormat(locale, {
		...time,
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});
	const sameDay = (run: Date, other?: Date) =>
		other !== undefined && dateIn(timeZone, run) === dateIn(timeZone, other);
	return upcomingRuns(expression, timeZone, after)
		?.map((run, index, runs) =>
			(sameDay(run, runs[index - 1]) ? format : formatWithDay).format(run).replaceAll(' ', '\u00A0')
		)
		.join(' · ');
}
