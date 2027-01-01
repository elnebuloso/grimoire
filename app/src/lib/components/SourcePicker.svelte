<script lang="ts">
	import { tick } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import SourceLabel from './SourceLabel.svelte';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * Picks sources out of hundreds by search: the matches below the field, the chosen ones gathered
	 * below them, so the field keeps its place. The form receives the chosen slugs under `name`.
	 * Further attributes, such as `aria-invalid`, go on the search field.
	 */
	let {
		sources,
		selected = [],
		name = 'sources',
		label,
		onpick,
		...search
	}: {
		/** `empty` ones have no pages yet: they are marked, and can be chosen all the same. */
		sources: { slug: string; name: string; empty?: boolean }[];
		selected?: string[];
		name?: string;
		/** What the choice is for, e.g. "Only these sources". */
		label: string;
		/** Called with every change of the choice. */
		onpick?: () => void;
	} & HTMLInputAttributes = $props();

	/** More matches than this ask for a narrower search instead of a list to scroll. */
	const MATCHES_SHOWN = 8;

	// Starts from `selected`; the picker owns the choice from then on.
	// svelte-ignore state_referenced_locally
	let chosen = $state([...selected]);
	let query = $state('');

	const byslug = $derived(new Map(sources.map((source) => [source.slug, source])));
	const matches = $derived.by(() => {
		const needle = query.trim().toLocaleLowerCase();
		return sources.filter(
			(source) => !needle || `${source.name} ${source.slug}`.toLocaleLowerCase().includes(needle)
		);
	});

	const many = $derived(sources.length > MATCHES_SHOWN);
	// With few sources their boxes say it all, but one deleted meanwhile has no box to untick.
	const gathered = $derived(
		chosen.length > 0 && (many || chosen.some((slug) => !byslug.has(slug)))
	);

	const status = $derived.by(() => {
		if (matches.length === 0) return m.picker_no_match();
		if (matches.length <= MATCHES_SHOWN) return '';
		return m.picker_more({ shown: MATCHES_SHOWN, count: matches.length });
	});

	const noteOf = (source?: { empty?: boolean }) =>
		source?.empty ? m.picker_no_pages() : undefined;

	function toggle(slug: string, on: boolean) {
		chosen = on ? [...chosen, slug] : chosen.filter((other) => other !== slug);
		onpick?.();
	}

	let picker = $state<HTMLDivElement>();

	/** Removes a chosen source and its button with it: the focus goes to the next one. */
	async function remove(slug: string) {
		const index = chosen.indexOf(slug);
		toggle(slug, false);
		await tick();
		const buttons = [...(picker?.querySelectorAll<HTMLElement>('.remove') ?? [])];
		const next = buttons[index] ?? buttons.at(-1);
		(next ?? picker?.querySelector<HTMLElement>('input[type="search"]'))?.focus();
	}
</script>

<div class="picker" bind:this={picker} role="group" aria-label={label}>
	{#each chosen as slug (slug)}<input type="hidden" {name} value={slug} />{/each}
	<input
		type="search"
		aria-label={m.picker_search()}
		placeholder={m.picker_search()}
		autocomplete="off"
		bind:value={query}
		onkeydown={(event) => {
			// Enter in the search would submit the whole form.
			if (event.key === 'Enter') event.preventDefault();
		}}
		{...search}
	/>
	<div class="results" class:many>
		{#if matches.length > 0}
			<ul class="matches" aria-label={m.picker_matches()}>
				{#each matches.slice(0, MATCHES_SHOWN) as source (source.slug)}
					<li>
						<label>
							<input
								type="checkbox"
								checked={chosen.includes(source.slug)}
								onchange={(event) => toggle(source.slug, event.currentTarget.checked)}
							/>
							<SourceLabel name={source.name} slug={source.slug} note={noteOf(source)} />
						</label>
					</li>
				{/each}
			</ul>
		{/if}
		<!-- Present while empty: a live region announces only what is added to one already in the page. -->
		<p class="muted" class:sr-only={!status} role="status">{status}</p>
	</div>
	{#if gathered}
		<ul class="chosen" aria-label={m.picker_chosen({ count: chosen.length })}>
			{#each chosen as slug (slug)}
				{@const source = byslug.get(slug)}
				<li>
					<SourceLabel name={source?.name ?? slug} {slug} note={noteOf(source)} />
					<button
						type="button"
						class="remove"
						aria-label={m.picker_remove({ name: source?.name ?? slug })}
						onclick={() => remove(slug)}>×</button
					>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.picker {
		display: grid;
		gap: var(--s3);
	}
	.results {
		display: grid;
		gap: var(--s3);
		align-content: start;
	}
	/* Room for eight matches and the line below them, so nothing moves while the filter narrows them. */
	.many {
		min-height: 27.5rem;
	}
	ul {
		display: grid;
		gap: var(--s2);
		list-style: none;
	}
	.chosen {
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
	}
	.chosen li {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--s2);
		padding: var(--s2) var(--s3);
		background: var(--selected);
		border-radius: var(--r-control);
		overflow-wrap: anywhere;
	}
	.remove {
		flex: none;
		min-width: 34px;
		min-height: 34px;
		padding: 0;
	}
	label {
		display: flex;
		align-items: flex-start;
		gap: var(--s3);
		font-weight: 400;
		cursor: pointer;
	}
	label input {
		flex: none;
		margin-top: 3px;
	}
</style>
