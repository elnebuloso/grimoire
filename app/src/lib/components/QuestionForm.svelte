<script lang="ts">
	import { errorAttributes, type Refusal, fieldError } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import FieldError from './FieldError.svelte';

	/** The one question of the start page, asked by GET, so its answer has an address. */
	let {
		question,
		refusal,
		sources,
		publicOnly
	}: {
		question: string;
		refusal?: Refusal;
		/** How many sources it searches. */
		sources: number;
		/** The viewer reads the public ones only. */
		publicOnly: boolean;
	} = $props();

	const errorId = $props.id();
	const error = $derived(fieldError(refusal, 'q'));
	const scope = $derived(
		publicOnly
			? sources === 1
				? m.query_scope_public_one()
				: m.query_scope_public({ count: sources })
			: sources === 1
				? m.query_scope_all_one()
				: m.query_scope_all({ count: sources })
	);

	let field = $state<HTMLInputElement>();
	$effect(() => {
		if (refusal) field?.focus();
	});
</script>

<form method="get" role="search" novalidate>
	<input
		bind:this={field}
		name="q"
		type="search"
		aria-label={m.query_question()}
		placeholder={m.query_placeholder()}
		autocomplete="off"
		defaultValue={question}
		{...errorAttributes(error, errorId)}
	/>
	<FieldError message={error} id={errorId} />
	<div class="bar">
		<span>{scope}</span>
		<button class="primary">{m.query_submit()}</button>
	</div>
</form>

<style>
	form {
		gap: var(--s3);
	}
	/* No box, only a line; coral while one types, as nowhere else but at the bookmark. */
	form input[type='search'] {
		padding: 10px 0;
		background: none;
		border: 0;
		border-bottom: 2px solid var(--edge);
		border-radius: 0;
		box-shadow: none;
		font-size: var(--fs-question-field);
	}
	form input[type='search']:focus {
		border-color: var(--bookmark);
		outline: none;
	}
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s4);
		color: var(--muted);
	}
</style>
