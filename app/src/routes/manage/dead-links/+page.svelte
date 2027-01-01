<script lang="ts">
	import { resolve } from '$app/paths';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DateTime from '#lib/components/DateTime.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import SourceLabel from '#lib/components/SourceLabel.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { FIX, linkFile, MISSING } from '#lib/dead-links.js';
	import { isWebUrl } from '#lib/source-fields.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	type Link = PageProps['data']['links']['rows'][number];

	const UNCHECKED_SHOWN = 5;
	const sourcePage = (id: string) => resolve('/manage/sources/[id]/[[tab=tab]]', { id });
	// What is listed of one source, on all pages.
	const listOf = (id: string) =>
		`${resolve('/manage/dead-links/list')}?${new URLSearchParams({ source: id, search: data.search, problem: data.problem ?? '' })}`;
	const narrowed = $derived(data.search || data.problem);
</script>

<PageHead title={m.dead_links()}
	><p>
		{m.dead_links_lead()}
		<a href="https://elnebuloso.github.io/grimoire/writing/#ids-and-links"
			>{m.dead_links_handbook_link()}</a
		>
	</p></PageHead
>

<!-- A long path breaks after a slash first. -->
{#snippet path(text: string)}{#each text.split('/') as part, index (index)}{#if index > 0}/<wbr
			/>{/if}{part}{/each}{/snippet}

{#snippet names(sources: { id: string; name: string }[])}
	{#each sources as { id, name }, index (id)}{index > 0 ? ', ' : ''}<a href={sourcePage(id)}
			>{name}</a
		>{/each}
{/snippet}

<!-- A source that fails or is paused gets no next sync, which a repaired link waits for. -->
{#snippet synced(id: string, listed = false)}
	{@const { lastSync, state } = data.synced[id]}
	{@const waiting = state === 'error' || state === 'paused'}
	{#if lastSync}
		<div class="fact" title={listed && waiting ? m.dead_links_await_sync() : undefined}>
			{m.source_last_sync()}: <DateTime value={lastSync} timeZone={data.timeZone} />
			{#if waiting}<a class="state" href={sourcePage(id)}><StatusBadge {state} /></a>{#if listed}
					{m.dead_links_await_sync()}{/if}{/if}
		</div>
	{/if}
{/snippet}

{#snippet source(link: Link)}
	{@const label = m.list_copy({ count: data.counts[link.sourceId] })}
	{@const id = String(link.sourceId)}
	{@const repository = data.repositories[id]}
	<div class="source">
		<div class="about">
			<div class="name" title={link.name}>
				<SourceLabel name={link.name} slug={link.source} href={sourcePage(id)} inline />
			</div>
			{@render synced(id, true)}
			{#if repository}
				<div class="fact repository" title="{repository.address} ({repository.branch})">
					<span>{m.source_section_repository()}:</span>
					{#if isWebUrl(repository.address)}<a
							class="address"
							href={repository.address}
							rel="external">{repository.address.replace(/^https?:\/\//, '')}</a
						>{:else}<span class="address">{repository.address}</span>{/if}
					<span class="branch">(<code>{repository.branch}</code>)</span>
				</div>
			{/if}
		</div>
		<div class="copy">
			<CopyButton href={listOf(id)} {label} buttonLabel="{label}: {link.name}" />
		</div>
	</div>
{/snippet}

<section class="sheet only">
	{#if data.unchecked.length > 0}
		<div class="muted">
			{m.dead_links_unchecked({ count: data.unchecked.length })}
			{@render names(data.unchecked.slice(0, UNCHECKED_SHOWN))}
			{#if data.unchecked.length > UNCHECKED_SHOWN}
				<details>
					<summary>{m.key_scope_more({ count: data.unchecked.length - UNCHECKED_SHOWN })}</summary>
					{@render names(data.unchecked.slice(UNCHECKED_SHOWN))}
				</details>
			{/if}
		</div>
	{/if}
	{#if data.problems.length > 0}
		<!-- Of all links, so the table stays where it is when a filter changes. -->
		<dl>
			{#each data.problems as problem (problem)}
				<div>
					<dt>{MISSING[problem]()}</dt>
					<dd>{FIX[problem]()}</dd>
				</div>
			{/each}
		</dl>
	{/if}
	<DataTable
		label={m.dead_links()}
		list={data.links}
		key={(link) => link.id}
		search={m.dead_links_search()}
		filters={[
			{ name: 'source', label: m.source(), options: data.options },
			{
				name: 'problem',
				label: m.dead_link_missing(),
				options: Object.entries(MISSING).map(([value, label]) => ({ value, label: label() }))
			}
		]}
		columns={[
			{ label: m.dead_link_file() },
			{ label: m.dead_link_target() },
			{ label: m.dead_link_missing() }
		]}
		group={{ key: (link) => link.sourceId, head: source, label: (link) => link.name }}
	>
		{#snippet row(link)}
			<th scope="row">
				{#if link.href}<a href={link.href} rel="external"
						><code>{@render path(linkFile(link))}</code></a
					>{:else}<code>{@render path(linkFile(link))}</code>{/if}
				{#if link.includedFile}<div class="included">
						{m.dead_link_included({ file: link.file })}
					</div>{/if}
				{#if link.anchor}<div class="hint">
						{m.dead_link_in_section()} <code>#{link.anchor}</code>
					</div>{/if}
			</th>
			<td><code>{@render path(link.written ?? link.target)}</code></td>
			<td class="problem">
				{MISSING[link.missing]()}
				{#if link.missing === 'outside'}<div class="hint">
						<a
							href="{resolve('/manage/sources/[id]/[[tab=tab]]', {
								id: String(link.sourceId),
								tab: 'settings'
							})}#path"
							aria-label={m.dead_link_widen_path_of({ name: link.name })}
							>{m.dead_link_widen_path()}</a
						>
					</div>{/if}
			</td>
		{/snippet}
		{#snippet empty()}
			<p class="muted">
				{#if data.search}
					<!-- The line above names the source and the problem chosen. -->
					{m.dead_links_no_match({ search: data.search })}
				{:else if data.problem}
					{m.list_no_match()}
				{:else if data.source === undefined}
					{m.dead_links_none()}
				{:else if data.source === null}
					{m.dead_links_no_such_source()}
				{:else if data.source.neverSynced}
					{m.dead_links_never_synced({ name: data.source.name })}
					<a href={sourcePage(data.source.id)}>{m.dead_links_open_source()}</a>
				{:else}
					{m.dead_links_none_in({ name: data.source.name })}
				{/if}
			</p>
			{#if !narrowed && data.source}{@render synced(data.source.id)}{/if}
		{/snippet}
	</DataTable>
</section>

<style>
	.source {
		display: flex;
		align-items: center;
		gap: var(--s3);
	}
	/* One line each, which a message beside the button shortens: wrapped, it would move the table. */
	.about {
		flex: 1;
		/* Else a name of any length widens the table. */
		contain: inline-size;
	}
	.name > :global(.label) {
		display: flex;
		flex-wrap: nowrap;
	}
	.name :global(.name) {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name :global(code) {
		flex: none;
	}
	.copy {
		display: flex;
		flex-direction: row-reverse;
		align-items: center;
		gap: var(--s3);
	}
	.copy :global(button) {
		flex: none;
	}
	.copy :global([role='status']) {
		max-width: 14rem;
	}
	/* Else the section below the file takes the room of the target. */
	th[scope='row'] {
		width: 42%;
		font-weight: 400;
	}
	code {
		font-size: var(--fs-3);
		overflow-wrap: anywhere;
	}
	.included,
	.fact,
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
		overflow-wrap: anywhere;
	}
	/* One width for every problem, or the column moves with what is listed. */
	.problem {
		width: 12rem;
		white-space: nowrap;
	}
	dl {
		display: grid;
		gap: var(--s1);
		color: var(--muted);
		font-size: var(--fs-3);
	}
	dt,
	dd {
		display: inline;
	}
	dt {
		font-weight: 600;
	}
	dt::after {
		content: ':';
	}
	.fact {
		overflow-x: clip;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.state {
		display: inline-flex;
		margin-inline: var(--s1);
	}
	.repository {
		display: flex;
		gap: var(--s1);
	}
	/* A long address gives way first, so the branch stays in view. */
	.repository :is(.address, .branch) {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.repository .branch {
		flex: none;
		max-width: 50%;
	}
</style>
