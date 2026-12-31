<script lang="ts">
	/** A source as people know it, by name, with the slug agents use below it. */
	let {
		name,
		slug,
		href,
		inline = false
	}: {
		name: string;
		slug: string;
		href?: string;
		/** The slug behind the name, below it only where both do not fit one line. */
		inline?: boolean;
	} = $props();
</script>

<span class="label" class:inline>
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
	{#if href}<a class="name" {href}>{name}</a>{:else}<span class="name">{name}</span>{/if}
	<code>{slug}</code>
</span>

<style>
	.label {
		display: inline-grid;
		gap: 2px;
	}
	.label.inline {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--s2);
	}
	.name {
		font-weight: 500;
	}
	code {
		color: var(--muted);
		font-size: var(--fs-2);
	}
</style>
