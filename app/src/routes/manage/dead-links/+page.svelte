<script lang="ts">
	import { resolve } from '$app/paths';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import SourceLabel from '#lib/components/SourceLabel.svelte';
	import { linkFile, MISSING } from '#lib/dead-links.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	type Link = PageProps['data']['links']['rows'][number];
</script>

<PageHead title={m.dead_links()}>{m.dead_links_lead()}</PageHead>

{#if data.ofOneSource}
	<p><a href={resolve('/manage/dead-links')}>{m.dead_links_all_sources()}</a></p>
{/if}

{#snippet source(link: Link)}
	{@const { total, text } = data.sources[link.sourceId]}
	<div class="source">
		<SourceLabel
			name={link.name}
			slug={link.source}
			href={resolve('/manage/sources/[id]/[[tab=tab]]', {
				id: String(link.sourceId),
				tab: 'settings'
			})}
		/>
		<div class="copy">
			<CopyButton value={text} label={m.dead_links_copy({ count: total })} />
		</div>
	</div>
{/snippet}

<section class="sheet only" aria-label={m.dead_links()}>
	<DataTable
		label={m.dead_links()}
		list={data.links}
		key={(link) => link.id}
		search={m.dead_links_search()}
		columns={[
			{ label: m.dead_link_file() },
			{ label: m.dead_link_target() },
			{ label: m.dead_link_missing() }
		]}
		group={{ key: (link) => link.sourceId, head: source }}
	>
		{#snippet row(link)}
			<th scope="row">
				{#if link.href}<a href={link.href} rel="external"><code>{linkFile(link)}</code></a
					>{:else}<code>{linkFile(link)}</code>{/if}
				{#if link.includedFile}<div class="included">
						{m.dead_link_included({ file: link.file })}
					</div>{/if}
				{#if link.anchor}<code class="section">#{link.anchor}</code>{/if}
			</th>
			<td><code>{link.written ?? link.target}</code></td>
			<td>{MISSING[link.missing]()}</td>
		{/snippet}
		{#snippet empty()}
			<p class="muted">
				{data.searched
					? m.list_no_match()
					: data.ofOneSource
						? m.dead_links_none_here()
						: m.dead_links_none()}
			</p>
		{/snippet}
	</DataTable>
</section>

<style>
	.source {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3);
	}
	.copy {
		display: flex;
		flex-direction: row-reverse;
		align-items: center;
		gap: var(--s3);
	}
	th[scope='row'] {
		font-weight: 400;
	}
	code {
		font-size: var(--fs-3);
		overflow-wrap: anywhere;
	}
	.included {
		color: var(--muted);
		font-size: var(--fs-3);
		overflow-wrap: anywhere;
	}
	.section {
		display: block;
		color: var(--muted);
	}
</style>
