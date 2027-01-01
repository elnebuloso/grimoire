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
</script>

<div class="connect">
	<p>
		{apiKey
			? m.apikeys_connect_run({ name: mcpName })
			: m.apikeys_connect_run_own({ name: mcpName, placeholder: PLACEHOLDER })}
	</p>
	<pre><code>{command}</code></pre>
	<div class="copy"><CopyButton value={command} label={m.start_connect_copy()} {oncopied} /></div>
	<div class="more">
		<p>
			{m.apikeys_connect_again()}
			<code>claude mcp remove --scope user {mcpName}</code>
		</p>
		<p>
			{m.apikeys_connect_other()}
			<code>{origin}/mcp</code>, <code>Authorization: Bearer {PLACEHOLDER}</code>.
			<!-- In a tab of its own: a key shown above would be gone with the page. -->
			<a href="https://elnebuloso.github.io/grimoire/agents/" target="_blank"
				>{m.apikeys_connect_handbook()}</a
			>
		</p>
	</div>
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
	.more {
		display: grid;
		gap: var(--s2);
		color: var(--muted);
		font-size: var(--fs-3);
		overflow-wrap: anywhere;
	}
	/* On a line of its own before it breaks, or "--scope" splits after its hyphens. */
	.more code {
		display: inline-block;
	}
</style>
