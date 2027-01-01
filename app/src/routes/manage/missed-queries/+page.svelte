<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import { resolve } from '$app/paths';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import PageHead from '#lib/components/PageHead.svelte';
	import ActionMenu from '#lib/components/ActionMenu.svelte';
	import ConfirmAction from '#lib/components/ConfirmAction.svelte';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import KeyScope from '#lib/components/KeyScope.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import DateTime from '#lib/components/DateTime.svelte';
	import { MISSED_OUTCOMES, missedFilters } from '#lib/copied-lists.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { ActionResult } from '$app/forms';
	import type { AskingKey } from '#lib/server/missed-queries.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	type Outcome = PageProps['data']['queries']['rows'][number]['outcomes'][number];

	const KEYS_SHOWN = 3;
	const OUTCOMES_SHOWN = 3;
	// Fewer than the five sent: all have to fit one line of the narrowest window.
	const WORDS_BESIDE = 4;
	const FOUND = {
		nothing: m.missed_nothing_found_for,
		similar: m.missed_similar,
		partly: m.missed_partly
	};
	// The other filters, the search and the sort stay.
	const wordQuery = (word?: string) =>
		new URLSearchParams([
			...[...page.url.searchParams].filter(([name]) => name !== 'missing' && name !== 'page'),
			...(word ? [['missing', word]] : [])
		]).toString();
	const tryQuery = (question: string) => new URLSearchParams({ q: question }).toString();
	const isOwn = ({ owner }: AskingKey) => owner !== null && owner === data.user?.name;
	const keyQuery = (key: AskingKey) =>
		new URLSearchParams({
			// The list of all keys searches in name and owner, one behind the other.
			search: isOwn(key) || !key.owner ? key.name : `${key.name} ${key.owner}`
		}).toString();

	// A question has up to 500 characters, too many for a title or a name read aloud.
	const NAME_LENGTH = 80;
	function short(text: string) {
		const characters = [...text];
		if (characters.length <= NAME_LENGTH) return text;
		return `${characters.slice(0, NAME_LENGTH).join('').trimEnd()}…`;
	}

	const filters = $derived(
		[
			...(data.search ? [m.list_filter_search({ search: short(data.search) })] : []),
			...missedFilters(data.outcome, data.missing && short(data.missing))
		].join(', ')
	);
	const removal = $derived(
		[
			// What the entries to remove have in common, as the filters say it.
			m.missed_remove_listed_filters({ filters }),
			...(data.withOthers > 0 ? [m.missed_remove_listed_others({ count: data.withOthers })] : []),
			m.missed_remove_listed_consequence()
		].join(' ')
	);

	const removedListed = (result: ActionResult) =>
		result.type === 'success'
			? m.missed_removed_listed({ count: Number(result.data?.removed) })
			: undefined;

	// Nothing may be left that fits the filters: what remains is shown, in the order chosen.
	function showAll() {
		const sort = page.url.searchParams.get('sort');
		const query = sort ? `?${new URLSearchParams({ sort })}` : '';
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- this page with another query
		return goto(`${resolve('/manage/missed-queries')}${query}`, { replace: true, reset: false });
	}

	// A word chosen in a row may be none of the frequent ones: it takes the room of the fifth.
	const outside = $derived(
		data.words?.some(({ word }) => word === data.missing) ? undefined : data.missing
	);

	let clearWord = $state<HTMLAnchorElement>();
	let sheet = $state<HTMLElement>();
	// The link followed may be gone or far down the last list: on to what undoes it, else to the search.
	afterNavigate(({ from, to, type }) => {
		if (type !== 'link' || from?.url.pathname !== to?.url.pathname) return;
		if (from?.url.searchParams.get('missing') === to?.url.searchParams.get('missing')) return;
		(clearWord ?? sheet?.querySelector<HTMLElement>('[type="search"]'))?.focus();
	});
</script>

{#snippet keys(asking: AskingKey[])}
	{#each asking as key, index (index)}
		{index > 0 ? ', ' : ''}{#if key.revoked}<code>{key.name}</code>
			({m.missed_key_revoked()}){:else}<!-- Only its owner can change a key, and only among their own. --><a
				href="{resolve(isOwn(key) ? '/account/api-keys' : '/manage/api-keys')}?{keyQuery(key)}"
				><code>{key.name}</code></a
			>
			({key.owner ?? m.missed_key_no_owner()}){/if}
	{/each}
{/snippet}

{#snippet sourceLinks(sources: { id?: number; name: string }[], tab: 'settings' | 'pages')}
	{#each sources as { id, name }, index (index)}{index > 0
			? ', '
			: ''}{#if id === undefined}{name}{:else}<a
				href="{resolve('/manage/sources/[id]/[[tab=tab]]', { id: String(id), tab })}{tab ===
				'settings'
					? '#description'
					: ''}">{name}</a
			>{/if}{/each}
{/snippet}

{#snippet wordLinks(words: string[])}
	{#each words as word, index (word)}{index > 0 ? ', ' : ''}<a
			href="{resolve('/manage/missed-queries')}?{wordQuery(word)}"
			aria-label={m.missed_word_filter({ word })}><code>{word}</code></a
		>{/each}
{/snippet}

{#snippet asked({ sources, readable, otherSources, keys: asking }: Outcome)}
	{@const count = asking.length || 1}
	{#if sources}
		<div class="note">
			{m.missed_searched()}
			{#if otherSources}{@render sourceLinks(sources, 'settings')}{:else}{sources
					.map(({ name }) => name)
					.join(', ')}{/if}
		</div>
		{#if readable && readable !== 'all'}
			<div class="note">
				<KeyScope label={m.missed_key_reads({ count })} sources={readable} names />
			</div>
		{/if}
	{:else if !readable}
		<div class="note">{m.missed_searched()} {m.missed_readable_unknown()}</div>
	{:else if readable !== 'all'}
		<div class="note">
			<KeyScope label={m.missed_searched_readable({ count })} sources={readable} names />
		</div>
	{/if}
	{#if asking.length > 0}
		<div class="note">
			{m.missed_asked_with()}
			{@render keys(asking.slice(0, KEYS_SHOWN))}
			{#if asking.length > KEYS_SHOWN}
				<details>
					<summary>{m.key_scope_more({ count: asking.length - KEYS_SHOWN })}</summary>
					{@render keys(asking.slice(KEYS_SHOWN))}
				</details>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet result({
	result: came,
	unknownWords,
	otherSources,
	outsideSources,
	keys: asking
}: Outcome)}
	{@const own = asking.filter(isOwn)}
	{@const others = [...new Set(asking.flatMap((key) => (isOwn(key) ? [] : (key.owner ?? []))))]}
	{FOUND[came]()}
	{@render wordLinks(unknownWords)}
	{#if otherSources}<div class="note">
			{m.missed_found_in()}
			{@render sourceLinks(otherSources, 'settings')}{m.missed_found_elsewhere()}
		</div>{/if}
	{#if outsideSources}<div class="note">
			{m.missed_found_in()}
			{@render sourceLinks(outsideSources, 'pages')}{m.missed_found_outside({
				count: asking.length || 1
			})}
			{#if own.length > 0}<a
					href="{resolve('/account/api-keys')}{own.length === 1
						? `?${keyQuery(own[0])}&${new URLSearchParams({ edit: own[0].name })}`
						: ''}">{m.missed_add_to_own_key({ count: own.length })}</a
				>{/if}
			{#if others.length > 0}{own.length > 0
					? m.missed_ask_other_owner({ count: others.length, owner: others[0] })
					: m.missed_ask_owner({ count: others.length, owner: others[0] })}{/if}
		</div>{/if}
{/snippet}

{#snippet chosenWord(word: string)}
	<a
		class="chosen"
		bind:this={clearWord}
		href="{resolve('/manage/missed-queries')}?{wordQuery()}"
		aria-label={m.missed_word_clear({ word })}
		title={word}><code>{word}</code><X size={16} aria-hidden="true" /></a
	>
{/snippet}

<!-- With what was searched and by which keys: what holds for one of them does not for another. -->
{#snippet results(outcomes: Outcome[])}
	{#each outcomes as outcome, index (index)}
		<li>{@render result(outcome)}{@render asked(outcome)}</li>
	{/each}
{/snippet}

<PageHead title={m.missed_title()}
	><p>
		{m.missed_intro()}
		<a href="https://elnebuloso.github.io/grimoire/admin/#queries-without-results"
			>{m.missed_handbook_link()}</a
		>
	</p></PageHead
>

<section class="sheet only" bind:this={sheet}>
	{#if data.words || data.missing}
		<!-- It stands without such a word too, so the list keeps its place when one is chosen in a row. -->
		<p class="words">
			{#if data.words?.length}<span class="label">{m.missed_words()}</span>{/if}
			{#each outside ? data.words?.slice(0, WORDS_BESIDE) : data.words as { word, count } (word)}
				<span class="word">
					{#if word === data.missing}{@render chosenWord(word)}{:else}<a
							href="{resolve('/manage/missed-queries')}?{wordQuery(word)}"
							aria-label={m.missed_word_filter({ word })}
							title={word}><code>{word}</code></a
						>{/if}
					<span class="count">{count.toLocaleString(getLocale())}</span>
				</span>
			{/each}
			{#if outside}
				<span class="word outside">
					<span class="label">{m.missed_word()}:</span>
					{@render chosenWord(outside)}
				</span>
			{/if}
		</p>
	{/if}
	<DataTable
		label={m.missed_title()}
		list={data.queries}
		key={(query) => query.id}
		search={m.missed_search()}
		filters={[
			{
				name: 'outcome',
				label: m.missed_outcome(),
				options: Object.entries(MISSED_OUTCOMES).map(([value, label]) => ({
					value,
					label: label()
				}))
			}
		]}
		linked={['missing']}
		columns={[
			{ label: m.missed_question(), sort: 'question', hint: m.missed_question_hint() },
			{ label: m.missed_outcome(), hint: m.missed_unknown_words_hint() },
			{ label: m.missed_count(), sort: 'count', numeric: true, descending: true },
			{ label: m.missed_last_asked({ zone: data.timeZone }), sort: 'asked', descending: true },
			{ label: m.users_actions() }
		]}
	>
		{#snippet actions()}
			<CopyButton
				href="{resolve('/manage/missed-queries/list')}{page.url.search}"
				label={m.list_copy({ count: data.queries.total })}
			/>
			{#if filters && data.queries.total > 1}
				<div class="remove">
					<ConfirmAction
						action="?/removeListed"
						title={m.missed_remove_listed_title({ count: data.queries.total })}
						consequence={removal}
						label={m.missed_remove_listed({ count: data.queries.total })}
						confirmLabel={m.missed_remove()}
						danger
						success={removedListed}
						onsuccess={showAll}
					>
						<input type="hidden" name="search" value={data.search} />
						<input type="hidden" name="outcome" value={data.outcome ?? ''} />
						<input type="hidden" name="missing" value={data.missing ?? ''} />
						<input type="hidden" name="upTo" value={data.upTo} />
					</ConfirmAction>
				</div>
			{/if}
		{/snippet}
		{#snippet row(query)}
			{@const several = query.outcomes.length > 1}
			<th scope="row" class="text">
				<a
					class="question"
					href="{resolve('/')}?{tryQuery(query.question)}"
					title={query.question}
					aria-describedby={query.startSearchesMore ? `start-${query.id}` : undefined}
					>{query.question}</a
				>
				{#if !several}{@render asked(query.outcomes[0])}{/if}
				{#if query.startSearchesMore}<div class="note" id="start-{query.id}">
						{m.missed_start_all()}
					</div>{/if}
			</th>
			<td class="text missing">
				{#if several}
					<ul>
						{@render results(query.outcomes.slice(0, OUTCOMES_SHOWN))}
					</ul>
					{#if query.outcomes.length > OUTCOMES_SHOWN}
						<details>
							<summary
								>{m.key_scope_more({ count: query.outcomes.length - OUTCOMES_SHOWN })}</summary
							>
							<ul>
								{@render results(query.outcomes.slice(OUTCOMES_SHOWN))}
							</ul>
						</details>
					{/if}
				{:else}{@render result(query.outcomes[0])}{/if}
			</td>
			<td class="num">{query.count.toLocaleString(getLocale())}</td>
			<td class="when"><DateTime value={query.lastAskedAt} timeZone={data.timeZone} recent /></td>
			<td>
				<ActionMenu label={m.source_actions_named({ name: short(query.question) })}>
					<ConfirmAction
						action="?/remove"
						title={m.missed_remove_title({ question: short(query.question) })}
						consequence={m.missed_remove_consequence()}
						label={m.missed_remove()}
						buttonLabel={m.missed_remove_named({ question: short(query.question) })}
						danger
						success={m.missed_removed()}
					>
						<input type="hidden" name="id" value={query.id} />
					</ConfirmAction>
				</ActionMenu>
			</td>
		{/snippet}
		{#snippet empty()}<p class="muted">
				{filters ? m.list_no_match_filters({ filters }) : m.missed_none()}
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

	/* Else a long question leaves it too little to read: it may hold several outcomes. */
	.missing {
		width: 36%;
	}

	.words {
		display: flex;
		gap: var(--s3);
		min-width: 0;
		min-height: 1lh;
		color: var(--muted);
		white-space: nowrap;
	}
	.words :is(.label, .count) {
		flex: none;
	}
	.count {
		font-variant-numeric: tabular-nums;
	}
	/* A long word gives way, so the line stays one. */
	.word {
		display: flex;
		gap: var(--s1);
		min-width: 0;
	}
	/* The last of the line, so it gives way before the others. */
	.outside {
		flex-shrink: 100;
		min-width: 14rem;
	}
	/* Higher than the line, which it leaves as it is. */
	.words a {
		overflow: hidden;
		min-width: 0;
		padding-block: 6px;
		margin-block: -6px;
		text-overflow: ellipsis;
	}
	.words .chosen {
		display: flex;
		align-items: center;
		gap: var(--s1);
		padding-inline: var(--s2);
		color: var(--ink);
		background: var(--selected);
		border-radius: var(--r-control);
		text-decoration: none;
	}
	.chosen code {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.chosen :global(svg) {
		flex: none;
	}

	/* Else one long question fills the window; its link opens all of it. */
	.question {
		display: -webkit-box;
		width: fit-content;
		min-height: 24px;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 4;
		line-clamp: 4;
	}

	.note {
		color: var(--muted);
		font-size: var(--fs-3);
	}
	ul {
		display: grid;
		gap: var(--s3);
		list-style: none;
	}
	details ul {
		margin-top: var(--s3);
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
		.missing {
			width: 32%;
		}
	}
</style>
