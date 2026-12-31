<script lang="ts">
	import type { Snippet } from 'svelte';

	/** One part of a long form that opens and closes; closed, it names what is set in it. */
	let {
		title,
		value,
		lead,
		open = $bindable(false),
		children
	}: {
		title: string;
		/** What is set, in a few words. */
		value?: string;
		/** What the part is for. */
		lead?: string;
		open?: boolean;
		children: Snippet;
	} = $props();
</script>

<details bind:open>
	<summary>
		<span>{title}</span>
		{#if value && !open}<span class="value">{value}</span>{/if}
	</summary>
	<div class="fields">
		{#if lead}<p class="muted">{lead}</p>{/if}
		{@render children()}
	</div>
</details>

<style>
	details {
		border-bottom: 1px solid var(--line);
	}
	summary {
		display: flex;
		align-items: center;
		gap: var(--s3);
		width: auto;
		padding: var(--s3) 0;
		list-style: none;
	}
	/* The arrow points right while closed, down while open. */
	summary::before {
		content: '';
		flex: none;
		width: 8px;
		height: 8px;
		margin-inline: 2px;
		border: solid var(--muted);
		border-width: 0 2px 2px 0;
		rotate: -45deg;
	}
	details[open] > summary::before {
		rotate: 45deg;
	}
	.value {
		min-width: 0;
		margin-inline-start: auto;
		overflow: hidden;
		color: var(--muted);
		font-weight: 400;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	summary span:first-child {
		flex: none;
		font-size: var(--fs-7);
	}
	.fields {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--s4);
		padding: var(--s1) 0 var(--s5);
	}
</style>
