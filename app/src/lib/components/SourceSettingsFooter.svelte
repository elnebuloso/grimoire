<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { Refusal } from '#lib/forms.js';
	import ChoiceField from './ChoiceField.svelte';
	import FormError from './FormError.svelte';
	import Message from './Message.svelte';

	/**
	 * The end of the form `SourceSettingsForm`, apart from it so that it stays in view: what refuses
	 * the form as a whole, and its buttons.
	 */
	let {
		form,
		isNew,
		refusal,
		cancelHref
	}: {
		/** The `id` of the form. */
		form: string;
		isNew: boolean;
		refusal?: Refusal & { overlap?: boolean };
		cancelHref: string;
	} = $props();
</script>

<div class="end">
	{#if refusal?.overlap}
		<p class="notice warn" role="alert" id="overlap-warning">{refusal.error}</p>
		<ChoiceField
			{form}
			name="confirmOverlap"
			label={m.field_confirm_overlap()}
			aria-describedby="overlap-warning"
		/>
	{/if}
	<FormError message={refusal?.field ? undefined : refusal?.error} />
	<Message at="save">
		<button class="primary" {form}>{isNew ? m.source_create() : m.save()}</button>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
		<a class="button" href={cancelHref}>{m.dialog_cancel()}</a>
	</Message>
</div>

<style>
	.end {
		display: grid;
		gap: var(--s3);
	}
</style>
