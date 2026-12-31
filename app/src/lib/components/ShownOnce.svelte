<script lang="ts">
	import CopyButton from './CopyButton.svelte';

	/** A secret shown only once, such as a new API key or an invitation link, to select or copy. */
	let {
		value,
		copyLabel,
		main = false,
		oncopied
	}: {
		value: string;
		copyLabel: string;
		/** Copying it is the main action where it stands. */
		main?: boolean;
		oncopied?: () => void;
	} = $props();
</script>

<!-- Sunk in a well, dashed: it is not stored anywhere it could be shown again. -->
<div class="secret">
	<output>{value}</output>
	<CopyButton {value} label={copyLabel} {main} {oncopied} />
</div>

<style>
	.secret {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s3);
	}
	output {
		flex: 1 1 18rem;
		padding: var(--s3);
		font-family: var(--mono);
		font-size: var(--fs-5);
		background: var(--field);
		border: 1px solid var(--edge);
		border-radius: var(--r-control);
		overflow-wrap: anywhere;
		user-select: all;
	}
</style>
