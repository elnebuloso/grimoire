<script lang="ts">
	/** The symbol of grimoire in the colours of the scheme shown; from 24 px. The name stands beside it. */
	let { size }: { size: number } = $props();
</script>

<svg viewBox="0 0 256 256" width={size} height={size} aria-hidden="true">
	<path
		class="book"
		d="M56 20H224V80H96V200L118 178L140 200V124H224V236H56A24 24 0 0 1 32 212V44A24 24 0 0 1 56 20Z"
	/>
	<path class="ribbon" d="M224 80V124H140V200L118 178L96 200V80Z" />
</svg>

<style>
	svg {
		flex: none;
	}
	.book {
		fill: var(--logo-book);
	}
	.ribbon {
		fill: var(--logo-ribbon);
	}
</style>
