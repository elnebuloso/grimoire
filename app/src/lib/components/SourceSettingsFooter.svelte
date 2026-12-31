<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { Refusal } from '#lib/forms.js';
	import type { OverlapFix } from '#lib/source-fields.js';
	import ChoiceField from './ChoiceField.svelte';
	import CopyButton from './CopyButton.svelte';
	import FormError from './FormError.svelte';
	import Message from './Message.svelte';

	/**
	 * The end of the form `SourceSettingsForm`, apart from it so that it stays in view: what refuses
	 * the form as a whole, and its buttons.
	 */
	let {
		form,
		step,
		onback,
		refusal,
		cancelHref
	}: {
		/** The `id` of the form. */
		form: string;
		/** The step of a new source; undefined for a saved one. */
		step?: 1 | 2;
		/** Leads from the second step back to the first. */
		onback?: () => void;
		/** `overlapFixes` come with an overlap, which asks for the confirmation box. */
		refusal?: Refusal & { overlapFixes?: OverlapFix[] };
		cancelHref: string;
	} = $props();
</script>

<div class="end">
	{#if refusal?.overlapFixes}
		<div class="notice warn" role="alert">
			<p id="overlap-warning">{refusal.error}</p>
			{#each refusal.overlapFixes as { source, exclusions }, index (index)}
				<p>
					{source ? m.overlap_fix_other({ name: source }) : m.overlap_fix_here()}
				</p>
				<div class="fix">
					<code>{exclusions.join('\n')}</code>
					<CopyButton value={exclusions.join('\n')} label={m.overlap_fix_copy()} />
				</div>
			{/each}
		</div>
		<ChoiceField
			{form}
			name="confirmOverlap"
			label={m.field_confirm_overlap()}
			aria-describedby="overlap-warning"
		/>
	{/if}
	<FormError message={refusal?.field ? undefined : refusal?.error} />
	<Message at="save">
		<button class="primary" {form}
			>{step === 1 ? m.source_next() : step === 2 ? m.source_create() : m.save()}</button
		>
		{#if step === 2}
			<button type="button" onclick={onback}>{m.source_back()}</button>
		{:else}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
			<a class="button" href={cancelHref}>{m.dialog_cancel()}</a>
		{/if}
	</Message>
</div>

<style>
	.end {
		display: grid;
		gap: var(--s3);
	}
	.warn {
		display: grid;
		gap: var(--s2);
	}
	.fix {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2) var(--s3);
	}
	.fix code {
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}
</style>
