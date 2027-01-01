<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Why a form was refused, for what concerns no single field: above its button. Nothing is shown
	 * without a message. `id` lets several fields it is about point to it with `aria-describedby`.
	 * `children` go on after the message in the same line, such as links to where it is fixed.
	 */
	let { message, id, children }: { message?: string; id?: string; children?: Snippet } = $props();
</script>

{#if message}<p class="notice alert" role="alert" {id}>
		{message}
		{@render children?.()}
	</p>{/if}
