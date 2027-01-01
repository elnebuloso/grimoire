<script lang="ts">
	/** A source as people know it, by name, with the slug agents use below it. */
	let {
		name,
		slug,
		href,
		note,
		inline = false
	}: {
		name: string;
		slug: string;
		href?: string;
		/** What to know about it, behind the slug. */
		note?: string;
		/** The slug behind the name, below it only where both do not fit one line. */
		inline?: boolean;
	} = $props();
</script>

<span class="label" class:inline>
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
	{#if href}<a class="name" {href}>{name}</a>{:else}<span class="name">{name}</span>{/if}
	{#if note}<span class="noted"><code>{slug}</code> <span>{note}</span></span>
	{:else}<code>{slug}</code>{/if}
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
	.noted {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--s2);
		color: var(--muted);
		font-size: var(--fs-2);
	}
	code {
		color: var(--muted);
		font-size: var(--fs-2);
	}
</style>
