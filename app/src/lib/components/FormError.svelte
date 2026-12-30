<script lang="ts">
	/**
	 * Why a form was refused, for what concerns no single field: above its button. Nothing is shown
	 * without a message. `id` lets several fields it is about point to it with `aria-describedby`.
	 */
	let { message, id }: { message?: string; id?: string } = $props();
</script>

{#if message}<p class="notice alert" role="alert" {id}>{message}</p>{/if}

<style>
	/* So that the error is not told by its colour alone. */
	p::before {
		content: '! ' / '';
	}
</style>
