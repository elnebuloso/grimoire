<script lang="ts">
	/** Why a field was refused, below it; nothing without a message. The field points here by `id`. */
	let { message, id }: { message?: string; id: string } = $props();
</script>

{#if message}<p role="alert" {id}>{message}</p>{/if}

<style>
	p {
		color: var(--error);
		font-size: var(--fs-5);
		font-weight: 500;
	}
	/* So that the error is not told by its colour alone. */
	p::before {
		content: '! ' / '';
	}
</style>
