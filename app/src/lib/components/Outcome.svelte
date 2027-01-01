<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * What came of the last step, on a page that arrives with it already there, as the pages of
	 * getting in do. A live region in a new page is not announced, so it takes the focus: `autofocus`
	 * works without JavaScript. One per page. `alert` for an error.
	 */
	let { alert = false, children }: { alert?: boolean; children: Snippet } = $props();
</script>

<p
	class="notice"
	class:alert
	role={alert ? 'alert' : 'status'}
	tabindex="-1"
	{...{ autofocus: true }}
>
	{@render children()}
</p>

<style>
	/* It may name an address of any length. */
	p {
		overflow-wrap: anywhere;
	}
	/* Focused to start reading here, not to be used. */
	p:focus {
		outline: none;
	}
</style>
