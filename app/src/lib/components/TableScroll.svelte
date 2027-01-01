<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Lets a wide table scroll sideways in place, so the page itself never does; one limited in height
	 * scrolls down too.
	 */
	let { label, children }: { label: string; children: Snippet } = $props();

	// Without JavaScript it stays a tab stop: nothing can tell there whether it scrolls.
	let scrolls = $state(true);
	function watchSize(region: HTMLElement) {
		const observer = new ResizeObserver(() => {
			scrolls =
				region.scrollWidth > region.clientWidth || region.scrollHeight > region.clientHeight;
		});
		observer.observe(region);
		for (const child of region.children) observer.observe(child);
		return () => observer.disconnect();
	}
</script>

<!-- Focusable, so a keyboard can scroll the table where it holds no link; not a stop where nothing scrolls. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class="table-scroll"
	role="region"
	aria-label={label}
	tabindex={scrolls ? 0 : undefined}
	{@attach watchSize}
>
	{@render children()}
</div>
