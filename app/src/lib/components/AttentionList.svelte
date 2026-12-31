<script lang="ts">
	import { resolve } from '$app/paths';
	import SourceLabel from './SourceLabel.svelte';
	import SyncError from './SyncError.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { sourceFilterQuery } from '#lib/source-state.js';
	import { SYNC_FIX, SYNC_FIX_ACTION } from '#lib/sync-fix.js';
	import type { Problem, ProblemGroup } from '#lib/server/admin/status.js';

	/** The problems of sources by kind, each group with its first entries; only sync errors in red. */
	let { groups }: { groups: ProblemGroup[] } = $props();

	const HEADING: Record<Problem['kind'], (count: { count: number }) => string> = {
		error: m.attention_group_error,
		duplicate: m.attention_group_duplicate,
		warnings: m.attention_group_warnings,
		deadLinks: m.attention_group_dead_links,
		paused: m.attention_group_paused,
		neverSynced: m.attention_group_never_synced
	};

	const sources = resolve('/manage/sources');
	const ALL: Record<Problem['kind'], string> = {
		error: `${sources}${sourceFilterQuery('status', 'error')}`,
		duplicate: `${sources}${sourceFilterQuery('overlaps', 'yes')}`,
		warnings: `${sources}${sourceFilterQuery('warnings', 'yes')}`,
		deadLinks: resolve('/manage/dead-links'),
		paused: `${sources}${sourceFilterQuery('status', 'paused')}`,
		neverSynced: `${sources}${sourceFilterQuery('status', 'never')}`
	};

	// A sync error opens the source where it is corrected, everything else on its status.
	const open = (sourceId: number, kind?: Problem['kind']) =>
		resolve('/manage/sources/[id]/[[tab=tab]]', {
			id: String(sourceId),
			tab: kind === 'error' ? 'settings' : undefined
		});
</script>

<div class="groups">
	{#each groups as group (group.kind)}
		<section class="group" aria-labelledby="attention-{group.kind}">
			<h3 id="attention-{group.kind}">{HEADING[group.kind]({ count: group.total })}</h3>
			<ul class="attention">
				<!-- By index: a source that overlaps several others is listed once for each. -->
				{#each group.shown as item, index (index)}
					<li class:error={item.kind === 'error'}>
						<SourceLabel
							name={item.name}
							slug={item.source}
							href={open(item.sourceId, item.kind)}
						/>
						{#if item.kind === 'error'}
							<p class="error"><SyncError error={item.error} kind={item.errorKind} /></p>
							<p class="fix">{SYNC_FIX[item.errorKind]()}</p>
							{@const action = SYNC_FIX_ACTION[item.errorKind]()}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in open() -->
							<a
								class="button"
								href={open(item.sourceId, item.kind)}
								aria-label="{action}: {item.name}">{action}</a
							>
						{:else if item.kind === 'duplicate'}
							– {item.overlap === 'duplicate'
								? m.attention_duplicate_of()
								: m.attention_overlaps_with()}
							<SourceLabel
								name={item.other.name}
								slug={item.other.source}
								href={open(item.other.sourceId)}
							/>
						{:else if item.kind === 'warnings'}
							– {item.warnings.length === 1
								? m.admin_sync_warning()
								: m.admin_sync_warnings({ count: item.warnings.length })}
							<ul>
								{#each item.warnings as warning, index (index)}<li>
										<code>{warning}</code>
									</li>{/each}
							</ul>
						{:else if item.kind === 'deadLinks'}
							–
							<a href="{resolve('/manage/dead-links')}?source={item.sourceId}"
								>{item.count === 1
									? m.admin_dead_link()
									: m.admin_dead_links({ count: item.count })}</a
							>
						{:else if item.kind === 'paused'}
							– {item.neverSynced
								? m.admin_polling_paused_never_synced()
								: m.admin_polling_paused()}
						{:else}
							– {m.admin_never_synced()}
						{/if}
					</li>
				{/each}
			</ul>
			{#if group.total > group.shown.length}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
				<a class="all" href={ALL[group.kind]} aria-describedby="attention-{group.kind}"
					><!-- The filter lists the sources, not their pairs. -->{group.kind === 'duplicate'
						? m.attention_show_all_duplicates()
						: m.attention_show_all({ count: group.total })}</a
				>
			{/if}
		</section>
	{/each}
</div>

<style>
	.groups {
		display: grid;
		gap: var(--s5);
	}
	.group {
		display: grid;
		gap: var(--s2);
	}
	.attention {
		display: grid;
		gap: var(--s2);
		list-style: none;
	}
	.attention > li {
		padding: var(--s2) 0 var(--s2) var(--s4);
		border-inline-start: 3px solid var(--line);
		overflow-wrap: anywhere;
	}
	.attention > li.error {
		border-color: var(--error);
	}
	/* Warnings of a source: one step quieter than the source they belong to. */
	.attention ul {
		display: grid;
		gap: var(--s1);
		margin-top: var(--s2);
		list-style: none;
	}
	.attention ul li {
		padding-inline-start: var(--s3);
		border-inline-start: 1px solid var(--line);
		color: var(--muted);
	}
	.error {
		margin-top: var(--s1);
	}
	.fix {
		margin-top: var(--s1);
		color: var(--muted);
	}
	.button {
		margin-top: var(--s3);
	}
	.attention code {
		font-size: var(--fs-3);
	}
	.all {
		justify-self: start;
	}
</style>
