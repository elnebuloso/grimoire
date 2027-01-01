<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PageHead from '#lib/components/PageHead.svelte';
	import ActionMenu from '#lib/components/ActionMenu.svelte';
	import ConfirmAction from '#lib/components/ConfirmAction.svelte';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import KeyScope from '#lib/components/KeyScope.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import DateTime from '#lib/components/DateTime.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { ActionResult } from '$app/forms';
	import type { AskingKey } from '#lib/server/missed-queries.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const KEYS_SHOWN = 3;
	const tryQuery = (question: string) => new URLSearchParams({ q: question }).toString();
	const keyList = ({ name, owner }: AskingKey) =>
		// The list of keys searches in name and owner, one behind the other.
		new URLSearchParams({ search: owner ? `${name} ${owner}` : name }).toString();

	// A question has up to 500 characters, too many for a title or a name read aloud.
	const NAME_LENGTH = 80;
	function short(text: string) {
		const characters = [...text];
		if (characters.length <= NAME_LENGTH) return text;
		return `${characters.slice(0, NAME_LENGTH).join('').trimEnd()}…`;
	}

	const OUTCOMES: Record<string, () => string> = {
		nothing: m.missed_nothing_found,
		partly: m.missed_answered_partly
	};
	// What the entries to remove have in common, as the filters say it.
	const listed = $derived.by(() => {
		const search = short(data.search);
		if (!data.outcome) return m.missed_remove_listed_search({ search });
		const outcome = OUTCOMES[data.outcome]?.() ?? data.outcome;
		return data.search
			? m.missed_remove_listed_both({ search, outcome })
			: m.missed_remove_listed_outcome({ outcome });
	});

	const removedListed = (result: ActionResult) =>
		result.type === 'success'
			? m.missed_removed_listed({ count: Number(result.data?.removed) })
			: undefined;
</script>

{#snippet keys(asking: AskingKey[])}
	{#each asking as key, index (index)}
		{index > 0 ? ', ' : ''}{#if key.revoked}<code>{key.name}</code>
			({m.missed_key_revoked()}){:else}<a href="{resolve('/manage/api-keys')}?{keyList(key)}"
				><code>{key.name}</code></a
			>
			({key.owner ?? m.missed_key_no_owner()}){/if}
	{/each}
{/snippet}

{#snippet sourceLinks(sources: { id?: number; name: string }[], toDescription = false)}
	{#each sources as { id, name }, index (index)}{index > 0
			? ', '
			: ''}{#if id === undefined}{name}{:else}<a
				href="{resolve('/manage/sources/[id]/[[tab=tab]]', {
					id: String(id),
					tab: toDescription ? 'settings' : undefined
				})}{toDescription ? '#description' : ''}">{name}</a
			>{/if}{/each}
{/snippet}

<PageHead title={m.missed_title()}
	><p>
		{m.missed_intro()}
		<a href="https://elnebuloso.github.io/grimoire/admin/#queries-without-results"
			>{m.missed_handbook_link()}</a
		>
	</p></PageHead
>

<section class="sheet only" aria-label={m.missed_title()}>
	<DataTable
		label={m.missed_title()}
		list={data.queries}
		key={(query) => query.id}
		search={m.missed_search()}
		filters={[
			{
				name: 'outcome',
				label: m.missed_outcome(),
				options: Object.entries(OUTCOMES).map(([value, label]) => ({ value, label: label() }))
			}
		]}
		columns={[
			{ label: m.missed_question(), sort: 'question', hint: m.missed_question_hint() },
			{ label: m.missed_unknown_words(), hint: m.missed_unknown_words_hint() },
			{ label: m.missed_count(), sort: 'count', numeric: true, descending: true },
			{ label: m.missed_last_asked(), sort: 'asked', descending: true },
			{ label: m.users_actions() }
		]}
	>
		{#snippet actions()}
			<CopyButton
				href="{resolve('/manage/missed-queries/list')}{page.url.search}"
				label={m.list_copy({ count: data.queries.total })}
			/>
			{#if (data.search || data.outcome) && data.queries.total > 1}
				<div class="remove">
					<ConfirmAction
						action="?/removeListed"
						title={m.missed_remove_listed_title({ count: data.queries.total })}
						consequence="{listed} {m.missed_remove_listed_consequence()}"
						label={m.missed_remove_listed({ count: data.queries.total })}
						confirmLabel={m.missed_remove()}
						success={removedListed}
					>
						<input type="hidden" name="search" value={data.search} />
						<input type="hidden" name="outcome" value={data.outcome ?? ''} />
						<input type="hidden" name="upTo" value={data.upTo} />
					</ConfirmAction>
				</div>
			{/if}
		{/snippet}
		{#snippet row(query)}
			{@const keyCount = query.keys.length || 1}
			{@const owners = new Set(query.keys.flatMap(({ owner }) => owner ?? [])).size}
			{@const narrowed = query.sources !== null || query.readable !== 'all'}
			<th scope="row" class="text">
				<a
					class="question"
					href="{resolve('/')}?{tryQuery(query.question)}"
					title={query.question}
					aria-describedby={narrowed ? `start-${query.id}` : undefined}>{query.question}</a
				>
				{#if query.sources}
					<div class="note">{m.missed_searched()} {query.sources.join(', ')}</div>
					{#if query.readable && query.readable !== 'all'}
						<div class="note">
							<KeyScope
								label={m.missed_key_reads({ count: keyCount })}
								sources={query.readable}
								names
							/>
						</div>
					{/if}
				{:else if !query.readable}
					<div class="note">{m.missed_searched()} {m.missed_readable_unknown()}</div>
				{:else if query.readable !== 'all'}
					<div class="note">
						<KeyScope
							label={m.missed_searched_readable({ count: keyCount })}
							sources={query.readable}
							names
						/>
					</div>
				{/if}
				{#if narrowed}<div class="note" id="start-{query.id}">{m.missed_start_all()}</div>{/if}
				{#if query.keys.length > 0}
					<div class="note">
						{m.missed_asked_with()}
						{@render keys(query.keys.slice(0, KEYS_SHOWN))}
						{#if query.keys.length > KEYS_SHOWN}
							<details>
								<summary>{m.key_scope_more({ count: query.keys.length - KEYS_SHOWN })}</summary>
								{@render keys(query.keys.slice(KEYS_SHOWN))}
							</details>
						{/if}
					</div>
				{/if}
			</th>
			<td class="text missing">
				{#if query.unknownWords}{m.missed_partly()}
					<code>{query.unknownWords.join(', ')}</code>{:else}{m.missed_nothing_found()}{/if}
				{#if query.otherSources}<div class="note">
						{m.missed_found_in()}
						{@render sourceLinks(query.otherSources, true)}{m.missed_found_elsewhere()}
					</div>{/if}
				{#if query.outsideSources}<div class="note">
						{m.missed_found_in()}
						{@render sourceLinks(query.outsideSources)}{m.missed_found_outside({ count: keyCount })}
						{#if owners > 0}{m.missed_ask_owner({ count: owners })}{/if}
					</div>{/if}
			</td>
			<td class="num">{query.count}</td>
			<td class="when"><DateTime value={query.lastAskedAt} timeZone={data.timeZone} short /></td>
			<td>
				<ActionMenu label={m.source_actions_named({ name: short(query.question) })}>
					<ConfirmAction
						action="?/remove"
						title={m.missed_remove_title({ question: short(query.question) })}
						consequence={m.missed_remove_consequence()}
						label={m.missed_remove()}
						buttonLabel={m.missed_remove_named({ question: short(query.question) })}
						success={m.missed_removed()}
					>
						<input type="hidden" name="id" value={query.id} />
					</ConfirmAction>
				</ActionMenu>
			</td>
		{/snippet}
		{#snippet empty()}<p class="muted">
				{data.search || data.outcome ? m.list_no_match() : m.missed_none()}
			</p>{/snippet}
	</DataTable>
</section>

<style>
	/* The name of the search has to fit its field. */
	.sheet {
		--search-width: 22rem;
	}
	/* A question may hold a word without a place to break, such as a checksum. */
	.text {
		overflow-wrap: anywhere;
	}

	/* Else a long question leaves it too little to read. */
	.missing {
		width: 28%;
	}

	/* Else one long question fills the window; its link opens all of it. */
	.question {
		display: -webkit-box;
		width: fit-content;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 4;
		line-clamp: 4;
	}

	.note {
		color: var(--muted);
		font-size: var(--fs-3);
	}
	.note code {
		font-size: var(--fs-2);
	}

	.when {
		color: var(--muted);
		white-space: nowrap;
	}

	/* At the far end and without an edge: no twin of the button that copies. */
	.remove {
		margin-inline-start: auto;
	}
	.remove :global(form > button:not(:hover)) {
		border-color: transparent;
	}

	/* The room goes to the question: the headings wrap, and the time stands below its date. */
	@media (max-width: 77.5rem) {
		.sheet :global(thead th),
		.when {
			white-space: normal;
		}
		.sheet :global(thead th:nth-child(n + 3)) {
			width: 1px;
		}
	}
</style>
