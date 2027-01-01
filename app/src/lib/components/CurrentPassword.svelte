<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import type { Forgettable } from '#lib/forms.js';
	import TextField from './TextField.svelte';

	/**
	 * Asks for the current password, posted as `current`. An account without one, which logs in
	 * through an identity provider, is told where to set it instead.
	 */
	let {
		hasPassword,
		form,
		noteId,
		error,
		forgotten
	}: {
		hasPassword: boolean;
		/** The ID of the form it belongs to, when it stands outside. */
		form?: string;
		/** The ID of the note that stands in place of the field, for the button it keeps disabled. */
		noteId?: string;
		/** Why the password was refused. */
		error?: string;
		/** After what refusal to offer the way to a new one, on the account page. */
		forgotten?: Forgettable['forgotten'];
	} = $props();
	const forgottenId = $props.id();
</script>

{#if hasPassword}
	<!-- Tells a password manager whose password it is. Nameless, so it is not posted; as
	`defaultValue`, so a reset of the form leaves it. -->
	<input hidden autocomplete="username" defaultValue={page.data.user?.name} {form} />
	<TextField
		label={m.password_current_own()}
		name="current"
		type="password"
		{form}
		required
		autocomplete="current-password"
		value=""
		aria-describedby={forgotten && forgottenId}
		{error}
	/>
	{#if forgotten}
		<p class="forgotten" id={forgottenId}>
			{m.password_forgotten_elsewhere()}
			<!-- In a tab of its own: what the form holds would be gone with the page. -->
			<a href="{resolve('/account')}?forgotten={forgotten}" target="_blank"
				>{m.password_forgotten_link()}</a
			>
		</p>
	{/if}
{:else}
	<p class="notice warn" id={noteId}>
		{m.password_needed()}
		<a href={resolve('/account')}>{m.password_needed_link()}</a>
	</p>
{/if}

<style>
	.forgotten {
		color: var(--muted);
		font-size: var(--fs-3);
	}
</style>
