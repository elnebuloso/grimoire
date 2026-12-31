<script lang="ts">
	import { resolve } from '$app/paths';
	import DeadLinkList from '#lib/components/DeadLinkList.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import SourceLabel from '#lib/components/SourceLabel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHead title={m.dead_links()}>{m.dead_links_lead()}</PageHead>

{#if data.filtered}
	<p><a href={resolve('/manage/dead-links')}>{m.dead_links_all_sources()}</a></p>
{/if}
{#if data.groups.length === 0}
	<p class="muted">{data.filtered ? m.dead_links_none_here() : m.dead_links_none()}</p>
{:else}
	<div class:pair={!data.filtered}>
		{#each data.groups as group (group.sourceId)}
			<section class="sheet" aria-labelledby="source-{group.sourceId}">
				<h2 id="source-{group.sourceId}">
					<SourceLabel
						name={group.name}
						slug={group.source}
						href={resolve('/manage/sources/[id]/[[tab=tab]]', { id: String(group.sourceId) })}
					/>
				</h2>
				<DeadLinkList links={group.links} source={{ id: group.sourceId, path: group.path }} />
				{#if group.total > group.links.length}
					<p>
						<a href="{resolve('/manage/dead-links')}?source={group.sourceId}"
							>{m.dead_links_more({ count: group.total - group.links.length })}</a
						>
					</p>
				{/if}
			</section>
		{/each}
	</div>
{/if}

<style>
	/* The overview links here by source; the heading should not land flush at the top. */
	h2 {
		scroll-margin-top: var(--s5);
	}
	.pair {
		display: grid;
		gap: var(--s5);
		align-items: start;
	}
	@media (min-width: 64rem) {
		.pair {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
