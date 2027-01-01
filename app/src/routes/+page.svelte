<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import QueryAnswer from '#lib/components/QueryAnswer.svelte';
	import QuestionForm from '#lib/components/QuestionForm.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { connectCommand } from '#lib/connect-command.js';
	import { loginReturningTo } from '#lib/login-address.js';
	import { VISIBILITY_LABEL } from '#lib/visibility-label.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const visitor = $derived(!data.user);
	// Back to the question after the login.
	const loginHref = $derived(loginReturningTo(page.url));
	const asked = $derived(data.query?.answer ? data.query.question.trim() : '');
	const command = $derived(connectCommand(data.origin, data.mcpName, null));

	let askHeight = $state(0);
	let noteHeight = $state(0);
	// Without the note: the field and its button stay where they are when it comes.
	const stickyHeight = $derived(askHeight - noteHeight);

	// The link back to the sources goes with the answer, and the focus with it.
	let sourcesHeading = $state<HTMLHeadingElement>();
	afterNavigate(({ from, to }) => {
		if (from?.url.pathname !== to?.url.pathname) return;
		if (from?.url.searchParams.has('q') && !to?.url.searchParams.has('q'))
			sourcesHeading?.focus({ preventScroll: true });
	});
</script>

<div class="start">
	<div
		class="ask"
		bind:offsetHeight={askHeight}
		style:--ask-height={askHeight ? `${stickyHeight}px` : undefined}
	>
		{#snippet lead()}<p>{m.start_lead()}</p>{/snippet}
		<PageHead
			title={m.start_question()}
			documentTitle={asked || data.instanceTitle}
			namesInstance={!asked}
			children={visitor && data.query ? lead : undefined}
		/>
		{#if data.query}
			<QuestionForm
				question={data.query.question}
				refusal={data.query.refusal}
				sources={data.searched}
				total={data.readable}
				publicOnly={visitor}
				bind:noteHeight
			/>
		{:else if data.total > 0}
			<p class="muted">
				{data.readable === 0 ? m.start_nothing_public() : m.start_no_pages()}
				{#if data.total > data.readable}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
					<a href={loginHref} data-sveltekit-reload>{m.query_log_in()}</a>
				{:else if data.user?.mayManage}
					<a href={resolve('/manage/sources')}>{m.start_no_pages_manage()}</a>
				{/if}
			</p>
		{/if}

		{#if data.query || (data.user && data.total > 0)}
			<section class="connect" aria-labelledby="connect">
				<h2 id="connect">{m.start_connect_heading()}</h2>
				{#if data.user}
					<p>{m.start_connect_user()}</p>
					<p>
						<a class="button" href="{resolve('/account/api-keys')}?new"
							>{m.apikeys_welcome_action()}</a
						>
					</p>
				{:else}
					<!-- The public sources need no key, so the command works as it stands. -->
					<p>{m.start_connect_visitor()}</p>
					<pre><code>{command}</code></pre>
					<div class="copy"><CopyButton value={command} label={m.start_connect_copy()} /></div>
				{/if}
				<p>
					{m.start_connect_other()}
					<a href="https://elnebuloso.github.io/grimoire/agents/"
						>{m.start_connect_handbook_link()}</a
					>
				</p>
			</section>
		{/if}
	</div>

	<div class="found">
		{#if data.query?.answer}
			<QueryAnswer
				question={data.query.question}
				answer={data.query.answer}
				showAllHref={resolve('/')}
				publicOnly={visitor && data.total > data.readable ? { loginHref } : undefined}
			/>
		{:else}
			<h2 tabindex="-1" bind:this={sourcesHeading}>{m.sources()}</h2>
			<DataTable
				label={m.sources_table()}
				list={data.sources}
				key={(source) => source.id}
				search={data.total > 0 ? m.start_filter() : undefined}
				columns={[
					{ label: m.source(), sort: 'name' },
					{ label: m.visibility(), hint: visitor ? m.start_internal_hint() : undefined },
					{ label: m.pages(), sort: 'pages', numeric: true, descending: true }
				]}
			>
				{#snippet row(source)}
					<th scope="row">
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- outside this site -->
						{#if source.href}<a href={source.href} rel="external">{source.name}</a
							>{:else}{source.name}{/if}
						{#if source.description}<p class="muted">{source.description}</p>{/if}
					</th>
					<td>{VISIBILITY_LABEL[source.visibility]()}</td>
					<td class="num">{source.pages.toLocaleString(getLocale())}</td>
				{/snippet}
				{#snippet empty()}
					{#if data.total > 0}
						<p class="muted">{m.list_no_match()}</p>
					{:else if data.user?.mayManage}
						<EmptyState
							text={m.overview_no_sources()}
							action={{
								href: resolve('/manage/sources/[id]/[[tab=tab]]', { id: 'new' }),
								label: m.source_new()
							}}
						/>
					{:else}
						<p class="muted">{m.start_no_sources()}</p>
					{/if}
				{/snippet}
			</DataTable>
		{/if}
	</div>
</div>

<style>
	.start,
	.ask,
	.found,
	.connect {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--s5);
	}
	.start {
		gap: var(--s7) calc(var(--s7) + var(--s5));
	}
	.found {
		--search-width: 100%;
	}
	.ask :global(h1) {
		font-size: var(--fs-question);
		font-weight: 500;
		line-height: 1.1;
		letter-spacing: -0.025em;
		text-wrap: balance;
	}
	.ask :global(.lead) {
		margin-top: var(--s2);
	}
	.found h2:focus {
		outline: none;
	}
	.connect {
		gap: var(--s3);
		margin-top: var(--s6);
		color: var(--muted);
	}
	.copy {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2) var(--s3);
	}
	.connect h2,
	.connect pre {
		color: var(--ink);
	}
	th {
		font-weight: 500;
	}
	th p {
		font-weight: 400;
	}
	@media (min-width: 64rem) {
		.start {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			align-items: start;
			padding-top: var(--s6);
		}
		/* The question stays in view while one reads. A column higher than the window scrolls until its
		lower end is in view. */
		.ask {
			position: sticky;
			top: min(calc(var(--head) + 2 * var(--s6)), calc(100vh - var(--ask-height, 0px) - var(--s5)));
		}
	}
</style>
