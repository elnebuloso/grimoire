<script lang="ts">
	import { connectCommand } from '#lib/connect-command.js';
	import { m } from '#lib/paraglide/messages.js';
	import CopyButton from './CopyButton.svelte';

	/** How an agent connects with an API key: the command for Claude Code, and what others need. */
	let {
		origin,
		mcpName,
		apiKey,
		oncopied
	}: {
		origin: string;
		mcpName: string;
		/** The key in the command; without it, a placeholder the reader replaces. */
		apiKey?: string;
		oncopied?: () => void;
	} = $props();

	const PLACEHOLDER = '<YOUR_API_KEY>';
	const command = $derived(connectCommand(origin, mcpName, apiKey ?? PLACEHOLDER));

	/** What opens at the lower edge of a dialog would stay out of sight. */
	const showOpened = (event: Event & { currentTarget: HTMLDetailsElement }) => {
		if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: 'nearest' });
	};
</script>

{#snippet copyable(value: string, label: string, oncopied?: () => void)}
	<div class="copy value"><code>{value}</code><CopyButton {value} {label} {oncopied} /></div>
{/snippet}

<div class="connect">
	<!-- Before the command: with a connection of that name it fails. -->
	<details ontoggle={showOpened}>
		<summary>{m.apikeys_connect_again()}</summary>
		{@render copyable(`claude mcp remove --scope user ${mcpName}`, m.apikeys_connect_remove_copy())}
	</details>
	<p>
		{apiKey
			? m.apikeys_connect_run({ name: mcpName })
			: m.apikeys_connect_run_own({ name: mcpName, placeholder: PLACEHOLDER })}
	</p>
	<pre><code>{command}</code></pre>
	<div class="copy"><CopyButton value={command} label={m.start_connect_copy()} {oncopied} /></div>
	<details ontoggle={showOpened}>
		<summary>{m.apikeys_connect_other()}</summary>
		<p>{m.apikeys_connect_address()}</p>
		{@render copyable(`${origin}/mcp`, m.apikeys_connect_address_copy())}
		<p>{m.apikeys_connect_header()}</p>
		{@render copyable(
			`Authorization: Bearer ${apiKey ?? PLACEHOLDER}`,
			m.apikeys_connect_header_copy(),
			oncopied
		)}
		<p>
			<!-- In a tab of its own: a key shown above would be gone with the page. -->
			<a href="https://elnebuloso.github.io/grimoire/agents/" target="_blank"
				>{m.apikeys_connect_handbook()}</a
			>
		</p>
	</details>
</div>

<style>
	.connect {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--s3);
	}
	.copy {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2) var(--s3);
	}
	summary,
	details p {
		color: var(--muted);
		font-size: var(--fs-3);
	}
	summary {
		padding: 0;
		font-weight: 500;
	}
	details > :not(summary) {
		margin-top: var(--s2);
	}
	/* As wide as in a dialog: on a page the button would stand far from what it copies. */
	.value {
		max-width: 32rem;
	}
	.value code {
		flex: 1 1 16rem;
		font-size: var(--fs-3);
		overflow-wrap: anywhere;
	}
	/* A line of its own that always stands there, so "Copied." moves nothing. */
	.value > :global([role='status']) {
		flex-basis: 100%;
		min-height: 1lh;
	}
</style>
