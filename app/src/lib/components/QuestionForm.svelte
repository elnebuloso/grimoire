<script lang="ts">
	import { afterNavigate, beforeNavigate, goto, preloadData } from '$app/navigation';
	import { page } from '$app/state';
	import { errorAttributes, type Refusal, fieldError } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import FieldError from './FieldError.svelte';

	/** The one question of the start page, asked by GET, so its answer has an address. */
	let {
		question,
		refusal,
		sources,
		total,
		publicOnly,
		noteHeight = $bindable(0)
	}: {
		question: string;
		refusal?: Refusal;
		/** How many sources it searches. */
		sources: number;
		/** How many the viewer reads, those without pages too. */
		total: number;
		/** The viewer reads the public ones only. */
		publicOnly: boolean;
		/** How high the note below the form is, which comes and goes. */
		noteHeight?: number;
	} = $props();

	// The search reads no more.
	const MAX_LENGTH = 500;

	const errorId = $props.id();
	// Goes with the first letter typed.
	let shown = $derived(refusal);
	const error = $derived(fieldError(shown, 'q'));
	const scope = $derived(
		sources < total
			? (publicOnly ? m.query_scope_public_some : m.query_scope_some)({
					count: sources,
					total,
					rest: total - sources
				})
			: (publicOnly ? m.query_scope_public : m.query_scope_all)({ count: sources })
	);

	let field = $state<HTMLInputElement>();
	$effect(() => {
		if (!refusal) return;
		field?.focus();
		// For a page without JavaScript. Left there, it draws the focus after every later navigation.
		field?.removeAttribute('autofocus');
	});

	// The field keeps what was typed into it, whatever question the page goes to. One's own question
	// and the list beside it leave the field alone: more may have been typed meanwhile.
	afterNavigate(({ type }) => {
		if (type !== 'link' && type !== 'popstate') return;
		failed = false;
		outdated = false;
		if (field) field.value = question;
	});

	/** The question under way. */
	let asking = $state<string>();
	/** The answer in view belongs to `question`, not to the one asked last. */
	let outdated = $state(false);
	/** The question asked last got no answer. */
	let failed = $state(false);
	// A usual answer is faster: the note does not flicker between two of them.
	const SLOW = 400;
	// Who moves on meanwhile is not called back by the answer; the list beside it is no moving on.
	beforeNavigate(({ type }) => {
		if (type !== 'goto') asking = undefined;
	});

	async function ask(event: SubmitEvent) {
		event.preventDefault();
		if (!field || asking === field.value) return;
		const asked = field.value;
		const url = new URL(page.url.pathname, page.url.href);
		url.searchParams.set('q', asked);
		failed = false;
		asking = asked;
		// Without a question answered, the sources are in view, which are nobody's answer.
		const other = question.trim() !== '' && question.trim() !== asked.trim();
		const slow = setTimeout(() => {
			if (asking === asked) outdated = other;
		}, SLOW);
		try {
			// Loaded first: a navigation that fails gives way to the browser's error page.
			const result = await preloadData(url.href);
			if (asking !== asked) return;
			if (result.type === 'error' || (result.type === 'loaded' && result.status >= 500)) {
				outdated = other;
				failed = true;
				return;
			}
			const again = url.search === page.url.search;
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- this page with another query
			await goto(url, { replace: again, reset: !again });
			if (asking === asked) outdated = false;
			// Asked again, the refusal is the same one as before.
			if (asking === asked && refusal) {
				shown = refusal;
				field?.focus();
			}
		} finally {
			clearTimeout(slow);
			if (asking === asked) asking = undefined;
		}
	}
</script>

<!-- The method is for a question asked before the page is ready, or without JavaScript. -->
<form method="get" role="search" aria-label={m.query_submit()} novalidate onsubmit={ask}>
	<input
		bind:this={field}
		name="q"
		type="search"
		aria-label={m.query_question()}
		placeholder={m.query_placeholder()}
		autocomplete="off"
		defaultValue={question}
		maxlength={MAX_LENGTH}
		oninput={() => (shown = undefined)}
		{...errorAttributes(error, errorId)}
	/>
	<FieldError message={error} id={errorId} />
	<div>
		<div class="bar">
			<span>{scope}</span>
			<button class="primary" aria-busy={asking !== undefined}>{m.query_submit()}</button>
		</div>
		<!-- Present while empty: a live region announces only what is added to one already in the page. -->
		<div class="note" role="status" bind:offsetHeight={noteHeight}>
			{#if failed}<p class="failed">{m.error_server_failed()}</p>{/if}
			{#if outdated}<p>{m.query_outdated({ question: question.trim() })}</p>{/if}
		</div>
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
		padding-bottom: 9px;
		border-color: var(--bookmark);
		border-bottom-width: 3px;
		outline: none;
	}
	form input[type='search'][aria-invalid='true'] {
		border-color: var(--error);
	}
	@media (forced-colors: active) {
		form input[type='search']:focus {
			outline: 2px solid;
		}
	}
	p {
		overflow-wrap: anywhere;
	}
	.note p {
		padding-top: var(--s3);
	}
	.failed {
		color: var(--error);
		font-weight: 500;
	}
	/* So that a failure is not told by its colour alone. */
	.failed::before {
		content: '! ' / '';
	}
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s4);
		color: var(--muted);
	}
</style>
