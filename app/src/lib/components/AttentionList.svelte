<script lang="ts">
	import { resolve } from '$app/paths';
	import SourceLabel from './SourceLabel.svelte';
	import SyncError from './SyncError.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { sourceAddress, sourceListAddress } from '#lib/source-address.js';
	import { sourceFilterQuery } from '#lib/source-state.js';
	import { SYNC_FIX, SYNC_FIX_ACTION, SYNC_FIX_FIELD } from '#lib/sync-fix.js';
	import { formatDateTime } from '#lib/time-zone.js';
	import type { Problem, ProblemGroup } from '#lib/server/admin/status.js';

	/** The problems of sources by kind, each group with its first entries; only sync errors in red. */
	let { groups, timeZone }: { groups: ProblemGroup[]; timeZone: string } = $props();

	const HEADING: Record<Problem['kind'], (count: { count: number }) => string> = {
		error: m.attention_group_error,
		duplicate: m.attention_group_duplicate,
		warnings: m.attention_group_warnings,
		deadLinks: m.attention_group_dead_links,
		paused: m.attention_group_paused,
		neverSynced: m.attention_group_never_synced
	};

	const list = (query: string) => ({ searchParams: new URLSearchParams(query) });
	/** The list that opens behind a source: the one of what is left to do. */
	const LIST: Record<Problem['kind'], ReturnType<typeof list>> = {
		error: list(sourceFilterQuery('status', 'error')),
		duplicate: list(sourceFilterQuery('overlaps', 'yes')),
		warnings: list(sourceFilterQuery('warnings', 'yes')),
		deadLinks: list(''),
		paused: list(sourceFilterQuery('status', 'paused')),
		neverSynced: list(sourceFilterQuery('status', 'never'))
	};

	// A sync error opens the source where it is corrected, everything else on its status.
	const open = (kind: Problem['kind'], sourceId: number) =>
		sourceAddress(LIST[kind], sourceId, { tab: kind === 'error' ? 'settings' : undefined });

	const count = (value: number) => value.toLocaleString(getLocale());
</script>

<div class="groups">
	{#each groups as group (group.kind)}
		<section class="group" aria-labelledby="attention-{group.kind}">
			<h3 id="attention-{group.kind}">{HEADING[group.kind]({ count: group.total })}</h3>
			{#if group.kind === 'paused'}<p class="muted">{m.attention_paused_hint()}</p>{/if}
			<ul class="attention">
				{#each group.shown as item (item.kind === 'duplicate' ? `${item.sourceId}-${item.other.sourceId}` : item.sourceId)}
					<li class:error={item.kind === 'error'}>
						<SourceLabel
							inline
							name={item.name}
							slug={item.source}
							href={open(item.kind, item.sourceId)}
						/>
						{#if item.kind === 'error'}
							<p class="reason"><SyncError error={item.error} kind={item.errorKind} /></p>
							<p>
								{item.neverSynced ? m.source_failing_nothing() : m.source_failing_served()}
								{#if item.failingSince}{m.attention_failing_since({
										time: formatDateTime(item.failingSince, getLocale(), timeZone)
									})}{/if}
								{#if item.paused}{m.source_polling_paused()}{/if}
							</p>
							<p class="muted">{SYNC_FIX[item.errorKind]()}</p>
							{@const action = SYNC_FIX_ACTION[item.errorKind]()}
							<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
							<a
								class="button"
								href={sourceAddress(LIST.error, item.sourceId, {
									tab: 'settings',
									field: SYNC_FIX_FIELD[item.errorKind]
								})}
								aria-label="{action}: {item.name}">{action}</a
							>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						{:else if item.kind === 'duplicate'}
							<p>
								{item.overlap === 'duplicate'
									? m.attention_duplicate_of()
									: m.attention_overlaps_with()}
								<SourceLabel
									inline
									name={item.other.name}
									slug={item.other.source}
									href={open(item.kind, item.other.sourceId)}
								/>
							</p>
						{:else if item.kind === 'warnings'}
							<p>{m.admin_sync_warnings({ count: item.count })}</p>
							<ul>
								{#each item.warnings as warning, index (index)}<li>
										<code>{warning}</code>
									</li>{/each}
							</ul>
							{#if item.count > item.warnings.length}
								{@const more = m.key_scope_more({
									count: count(item.count - item.warnings.length)
								})}
								<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved in open() -->
								<p>
									<a href={open(item.kind, item.sourceId)} aria-label="{more}: {item.name}"
										>{more}</a
									>
								</p>
								<!-- eslint-enable svelte/no-navigation-without-resolve -->
							{/if}
						{:else if item.kind === 'deadLinks'}
							<p>
								<a href="{resolve('/manage/dead-links')}?source={item.sourceId}"
									>{m.admin_dead_links({ count: item.count })}</a
								>
							</p>
						{:else if item.kind === 'paused' && item.neverSynced}
							<p>{m.source_failing_nothing()}</p>
						{/if}
					</li>
				{/each}
			</ul>
			{#if group.total > group.shown.length}
				{#if group.kind === 'deadLinks'}
					<a
						class="all"
						href={resolve('/manage/dead-links')}
						aria-describedby="attention-{group.kind}">{m.attention_show_all_dead_links()}</a
					>
				{:else}
					<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved in sourceListAddress() -->
					<a
						class="all"
						href={sourceListAddress(LIST[group.kind])}
						aria-describedby="attention-{group.kind}"
						><!-- The filter lists the sources, not their pairs. -->{group.kind === 'duplicate'
							? m.attention_show_all_duplicates()
							: m.attention_show_all({ count: count(group.total) })}</a
					>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				{/if}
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
	.attention p {
		margin-top: var(--s1);
	}
	/* Why, what agents get and the fix are three things, not lines of one text. */
	.error p + p {
		margin-top: var(--s2);
	}
	/* So that an error is not told by its colour alone. */
	.reason::before {
		content: '! ' / '';
		font-weight: 600;
		color: var(--error);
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
