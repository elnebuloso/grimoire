<script lang="ts">
	import ActionMenu from '#lib/components/ActionMenu.svelte';
	import ConfirmAction from '#lib/components/ConfirmAction.svelte';
	import DateTime from '#lib/components/DateTime.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import RequestsPerDay from '#lib/components/RequestsPerDay.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import KeyScope from '#lib/components/KeyScope.svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { formatDate } from '#lib/time-zone.js';
	import { revokeConsequence } from '#lib/revoke-consequence.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHead title={m.api_keys_all()}>
	<p>
		{m.apikeys_admin_lead()}
		<a href={resolve('/account/api-keys')}>{m.apikeys_admin_own()}</a>
	</p>
	<p>{m.apikeys_admin_machines()}</p>
</PageHead>

{#if data.owner}
	<p class="notice" role="status">
		{m.apikeys_owner_filter({ owner: data.owner })}
		<a href={resolve('/manage/api-keys')}>{m.apikeys_owner_filter_all()}</a>
	</p>
{/if}

<section class="sheet" aria-label={m.api_keys_all()}>
	<DataTable
		label={m.api_keys_all()}
		list={data.keys}
		key={(key) => key.id}
		search={m.apikeys_search()}
		columns={[
			{ label: m.apikeys_name_and_owner(), sort: 'name' },
			{ label: m.sources() },
			{ label: m.apikeys_valid_until_heading(), sort: 'validUntil' },
			{ label: m.apikeys_last_used_heading(), sort: 'used' },
			{ label: m.requests_count() },
			{ label: m.users_actions() }
		]}
	>
		{#snippet row(key)}
			<th scope="row">
				<code>{key.name}</code>
				<div class="owner">
					{#if key.owner}
						<a href="{resolve('/manage/users')}?search={encodeURIComponent(key.owner)}"
							>{key.owner}</a
						>
					{:else}{m.apikeys_no_owner()}{/if}
				</div>
			</th>
			<td>
				<KeyScope sources={key.sources} />
			</td>
			<td class:expired={key.expired}>
				{#if !key.validUntil}
					{m.apikeys_no_expiry()}
				{:else}
					{formatDate(key.validUntil, getLocale())}
					{#if key.expired}<br />{m.apikeys_expired_short()}{/if}
				{/if}
			</td>
			<td>
				{#if key.lastUsedAt}<DateTime
						value={key.lastUsedAt}
						timeZone={data.timeZone}
						short
					/>{:else}{m.apikeys_never_used()}{/if}
			</td>
			<td><RequestsPerDay days={key.requests} /></td>
			<td class="action">
				<ActionMenu label={m.source_actions_named({ name: key.name })}>
					<ConfirmAction
						action="?/revoke"
						title={m.apikeys_revoke_title({ name: key.name })}
						consequence={`${key.owner ? m.apikeys_revoke_owner({ owner: key.owner }) : m.apikeys_revoke_no_owner()} ${revokeConsequence(key, data.timeZone)}`}
						danger
						label={m.apikeys_revoke()}
						buttonLabel={m.apikeys_revoke_named({ name: key.name })}
						success={m.apikeys_revoked({ name: key.name })}
					>
						<input type="hidden" name="id" value={key.id} />
					</ConfirmAction>
				</ActionMenu>
			</td>
		{/snippet}
		{#snippet empty()}<p class="muted">
				{data.filtered ? m.list_no_match() : m.apikeys_none()}
			</p>{/snippet}
	</DataTable>
</section>

<style>
	.action {
		text-align: end;
	}
	.owner {
		font-size: var(--fs-3);
		font-weight: 400;
	}
	.expired {
		color: var(--error);
		font-weight: 500;
	}
</style>
