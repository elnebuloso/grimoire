<script lang="ts">
	import { resolve } from '$app/paths';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DateTime from '#lib/components/DateTime.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import SourceLabel from '#lib/components/SourceLabel.svelte';
	import { linkFile, MISSING } from '#lib/dead-links.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	type Link = PageProps['data']['links']['rows'][number];

	const HINT: Record<Link['missing'], () => string> = {
		page: m.dead_link_page_hint,
		section: m.dead_link_section_hint,
		outside: m.dead_link_outside_hint
	};

	const UNCHECKED_SHOWN = 5;
	const sourcePage = (id: string) => resolve('/manage/sources/[id]/[[tab=tab]]', { id });
	// What is listed of one source, on all pages.
	const listOf = (id: string) =>
		`${resolve('/manage/dead-links/list')}?${new URLSearchParams({ source: id, search: data.search })}`;
</script>

<PageHead title={m.dead_links()}>{m.dead_links_lead()}</PageHead>

<!-- A long path breaks after a slash first. -->
{#snippet path(text: string)}{#each text.split('/') as part, index (index)}{#if index > 0}/<wbr
			/>{/if}{part}{/each}{/snippet}

{#snippet names(sources: { id: string; name: string }[])}
	{#each sources as { id, name }, index (id)}{index > 0 ? ', ' : ''}<a href={sourcePage(id)}
			>{name}</a
		>{/each}
{/snippet}

{#snippet source(link: Link)}
	{@const label = m.list_copy({ count: data.counts[link.sourceId] })}
	{@const id = String(link.sourceId)}
	<div class="source">
		<SourceLabel name={link.name} slug={link.source} href={sourcePage(id)} />
		{#if data.lastSync[id]}
			<span class="synced"
				>{m.source_last_sync()}: <DateTime
					value={data.lastSync[id]}
					timeZone={data.timeZone}
				/></span
			>
		{/if}
		<div class="copy">
			<CopyButton href={listOf(id)} {label} buttonLabel="{label}: {link.name}" />
		</div>
	</div>
{/snippet}

<section class="sheet only" aria-label={m.dead_links()}>
	<DataTable
		label={m.dead_links()}
		list={data.links}
		key={(link) => link.id}
		search={m.dead_links_search()}
		filters={[{ name: 'source', label: m.source(), options: data.options }]}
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
				<div class="hint">{HINT[link.missing]()}</div>
			</td>
		{/snippet}
		{#snippet empty()}
			<p class="muted">
				{#if data.search}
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
			{#if !data.search && data.source === undefined && data.unchecked.length > 0}
				<div class="muted unchecked">
					{m.dead_links_unchecked({ count: data.unchecked.length })}
					{@render names(data.unchecked.slice(0, UNCHECKED_SHOWN))}
					{#if data.unchecked.length > UNCHECKED_SHOWN}
						<details>
							<summary
								>{m.key_scope_more({ count: data.unchecked.length - UNCHECKED_SHOWN })}</summary
							>
							{@render names(data.unchecked.slice(UNCHECKED_SHOWN))}
						</details>
					{/if}
				</div>
			{/if}
		{/snippet}
	</DataTable>
</section>

<style>
	.source {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s3);
	}
	.copy {
		display: flex;
		flex-direction: row-reverse;
		align-items: center;
		gap: var(--s3);
		/* Here the button keeps its place on a line of its own too, whatever is said beside it. */
		margin-inline-start: auto;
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
	.synced,
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
		overflow-wrap: anywhere;
	}
	.unchecked {
		margin-top: var(--s2);
	}
	/* Else a hint takes the room of the paths. */
	.problem {
		width: 28%;
	}
</style>
