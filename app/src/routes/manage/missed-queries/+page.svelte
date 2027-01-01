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

	// The start page searches everything the admin may read; the sources asked for narrow nothing.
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
			({key.owner ?? m.apikeys_no_owner()}){/if}
	{/each}
{/snippet}

<!-- To the tab with the short description. -->
{#snippet editLinks(sources: { id?: number; name: string }[])}
	{#each sources as { id, name }, index (index)}{index > 0
			? ', '
			: ''}{#if id === undefined}{name}{:else}<a
				href={resolve('/manage/sources/[id]/[[tab=tab]]', { id: String(id), tab: 'settings' })}
				>{name}</a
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
			{#if data.search && data.queries.total > 1}
				<ConfirmAction
					action="?/removeListed"
					title={m.missed_remove_listed_title({ count: data.queries.total })}
					consequence={m.missed_remove_listed_consequence({ search: short(data.search) })}
					label={m.missed_remove_listed({ count: data.queries.total })}
					confirmLabel={m.missed_remove()}
					success={removedListed}
				>
					<input type="hidden" name="search" value={data.search} />
					<input type="hidden" name="upTo" value={data.upTo} />
				</ConfirmAction>
			{/if}
		{/snippet}
		{#snippet row(query)}
			<th scope="row" class="text">
				<a class="question" href="{resolve('/')}?{tryQuery(query.question)}" title={query.question}
					>{query.question}</a
				>
				{#if query.sources}
					<div class="note">{m.missed_searched()} {query.sources.join(', ')}</div>
					{#if query.readable && query.readable !== 'all'}
						<div class="note">
							{m.missed_key_reads()}
							<KeyScope sources={query.readable} names />
						</div>
					{/if}
				{:else if !query.readable}
					<div class="note">{m.missed_searched()} {m.missed_readable_unknown()}</div>
				{:else if query.readable !== 'all'}
					<div class="note">
						{m.missed_searched_readable()}
						<KeyScope sources={query.readable} names />
					</div>
				{/if}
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
						{@render editLinks(query.otherSources)}{m.missed_found_elsewhere()}
					</div>{/if}
				{#if query.outsideSources}<div class="note">
						{m.missed_found_in()}
						{query.outsideSources.join(', ')}{m.missed_found_outside()}
						{#if query.keys.some((key) => key.owner)}{m.missed_ask_owner()}{/if}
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
				{data.search ? m.list_no_match() : m.missed_none()}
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
</style>
