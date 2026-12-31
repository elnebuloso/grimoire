<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHead from '#lib/components/PageHead.svelte';
	import ActionMenu from '#lib/components/ActionMenu.svelte';
	import ConfirmAction from '#lib/components/ConfirmAction.svelte';
	import KeyScope from '#lib/components/KeyScope.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import DateTime from '#lib/components/DateTime.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { AskingKey } from '#lib/server/missed-queries.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// The start page searches everything the admin may read; the sources asked for narrow nothing.
	const KEYS_SHOWN = 3;
	const tryQuery = (question: string) => new URLSearchParams({ q: question }).toString();
	const keyList = ({ name, owner }: AskingKey) =>
		new URLSearchParams({ search: name, ...(owner && { owner }) }).toString();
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

<PageHead title={m.missed_title()}><p>{m.missed_intro()}</p></PageHead>

<section class="sheet only" aria-label={m.missed_title()}>
	<DataTable
		label={m.missed_title()}
		list={data.queries}
		key={(query) => query.id}
		search={m.missed_search()}
		columns={[
			{ label: m.missed_question(), sort: 'question', hint: m.missed_question_hint() },
			{ label: m.missed_unknown_words(), hint: m.missed_unknown_words_hint() },
			{ label: m.missed_count(), sort: 'count', numeric: true },
			{ label: m.missed_last_asked(), sort: 'asked' },
			{ label: m.users_actions() }
		]}
	>
		{#snippet row(query)}
			<td>
				<a href="{resolve('/')}?{tryQuery(query.question)}">{query.question}</a>
				<div class="note">
					{m.missed_searched()}
					{#if query.sources}
						{query.sources.join(', ')}
						{#if query.readable && query.readable !== 'all'}
							<div>{m.missed_key_reads()} <KeyScope sources={query.readable} names /></div>
						{/if}
					{:else if query.readable === 'all'}
						{m.missed_all_sources()}
					{:else if query.readable}
						<KeyScope sources={query.readable} names />
						<div>{m.missed_all_readable()}</div>
					{:else}
						{m.missed_readable_unknown()}
					{/if}
				</div>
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
			</td>
			<td>
				{#if query.unknownWords}<code>{query.unknownWords.join(', ')}</code>{:else}<span
						class="muted">{m.missed_nothing_found()}</span
					>{/if}
				{#if query.otherSources}<div class="note">
						{m.missed_found_elsewhere({ sources: query.otherSources.join(', ') })}
					</div>{/if}
				{#if query.outsideSources}<div class="note">
						{m.missed_found_outside({ sources: query.outsideSources.join(', ') })}
					</div>{/if}
			</td>
			<td class="num">{query.count}</td>
			<td class="when"><DateTime value={query.lastAskedAt} timeZone={data.timeZone} short /></td>
			<td>
				<ActionMenu label={m.source_actions_named({ name: query.question })}>
					<ConfirmAction
						action="?/remove"
						title={m.missed_remove_title({ question: query.question })}
						consequence={m.missed_remove_consequence()}
						label={m.missed_remove()}
						buttonLabel={m.missed_remove_named({ question: query.question })}
						success={m.missed_removed()}
					>
						<input type="hidden" name="id" value={query.id} />
					</ConfirmAction>
				</ActionMenu>
			</td>
		{/snippet}
		{#snippet empty()}<p class="muted">
				{data.filtered ? m.list_no_match() : m.missed_none()}
			</p>{/snippet}
	</DataTable>
</section>

<style>
	.note {
		color: var(--muted);
		font-size: var(--fs-3);
	}

	.when {
		color: var(--muted);
		white-space: nowrap;
	}
</style>
