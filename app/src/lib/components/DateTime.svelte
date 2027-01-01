<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { formatDateTime, formatRecentDateTime, formatShortDateTime } from '#lib/time-zone.js';

	let {
		value,
		timeZone,
		short = false,
		recent = false
	}: {
		value: string;
		timeZone: string;
		/** Date and time in the short form of the locale, without the zone, for a column whose head names it. */
		short?: boolean;
		/** Day, month and time without year and zone, for a column of the last weeks whose head names the zone. */
		recent?: boolean;
	} = $props();
</script>

<time datetime={value}
	>{(recent ? formatRecentDateTime : short ? formatShortDateTime : formatDateTime)(
		value,
		getLocale(),
		timeZone
	)}</time
>
