<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import TextField from './TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { describeRuns } from '#lib/schedule.js';

	/**
	 * A cron schedule with its next runs below it while it is typed, or those of the global default
	 * while it is empty. Further attributes, such as `name`, go on the input.
	 */
	let {
		label,
		value = '',
		globalSchedule,
		timeZone,
		error,
		...input
	}: {
		label: string;
		value?: string;
		globalSchedule: string;
		/** The instance's time zone, which the scheduler reads schedules in. */
		timeZone: string;
		/** Why the schedule was refused, shown below it. */
		error?: string;
	} & HTMLInputAttributes = $props();

	// svelte-ignore state_referenced_locally
	let typed = $state(value);
	const now = new Date();
	const hintId = $props.id();

	const own = $derived(typed.trim() !== '');
	const listed = $derived(describeRuns(own ? typed : globalSchedule, getLocale(), timeZone, now));
</script>

<div class="schedule">
	<TextField
		{label}
		{value}
		mono
		{error}
		aria-describedby={hintId}
		oninput={(event: Event) => (typed = (event.currentTarget as HTMLInputElement).value)}
		{...input}
	/>
	<p class="hint" id={hintId} aria-live="polite">
		{#if !listed}
			{#if !error}{m.schedule_invalid()}{/if}
		{:else if own}
			{m.schedule_next_runs({ zone: timeZone, runs: listed })}
		{:else}
			{m.schedule_global({ schedule: globalSchedule, zone: timeZone, runs: listed })}
		{/if}
	</p>
</div>

<style>
	.schedule {
		display: grid;
		gap: var(--s2);
	}
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
	}
</style>
