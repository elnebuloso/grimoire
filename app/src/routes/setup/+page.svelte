<script lang="ts">
	import FormError from '#lib/components/FormError.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Of one of the two forms; what concerns no field is about the instance.
	const creating = $derived(form?.import ? undefined : form);
	const importing = $derived(form?.import ? form : undefined);
</script>

<PageHead title={m.setup_title({ name: data.instanceTitle })} namesInstance
	><p>{m.setup_intro()}</p></PageHead
>

<div class="ways">
	<section class="sheet" aria-labelledby="new-title">
		<h2 id="new-title">{m.setup_new_title()}</h2>
		<p class="muted">{m.setup_new_lead()}</p>
		<form method="post" action="?/create" novalidate>
			<TextField
				label={m.setup_token()}
				name="token"
				required
				autocomplete="off"
				mono
				error={fieldError(creating, 'token')}
			/>
			<TextField
				label={m.field_email()}
				name="email"
				type="email"
				required
				autocomplete="username"
				value={form?.email ?? ''}
				error={fieldError(creating, 'email')}
			/>
			<TextField
				label={m.field_new_password()}
				name="password"
				type="password"
				required
				minlength={data.minPasswordLength}
				autocomplete="new-password"
				error={fieldError(creating, 'password')}
			/>
			<FormError message={creating?.field ? undefined : creating?.error} />
			<button class="primary">{m.setup_submit()}</button>
		</form>
	</section>

	<section class="sheet" aria-labelledby="import-title">
		<h2 id="import-title">{m.setup_import_title()}</h2>
		<p class="muted">{m.setup_import_lead()}</p>
		<form method="post" action="?/import" enctype="multipart/form-data" novalidate>
			<TextField
				label={m.setup_token()}
				name="token"
				required
				autocomplete="off"
				mono
				error={fieldError(importing, 'token')}
			/>
			<TextField
				label={m.setup_import_file()}
				name="file"
				type="file"
				required
				accept=".grimoire-export"
				error={fieldError(importing, 'file')}
			/>
			<TextField
				label={m.setup_import_passphrase()}
				name="passphrase"
				type="password"
				required
				autocomplete="off"
				error={fieldError(importing, 'passphrase')}
			/>
			<FormError message={importing?.field ? undefined : importing?.error} />
			<button class="primary">{m.setup_import_submit()}</button>
		</form>
	</section>
</div>

<style>
	.ways {
		display: grid;
		grid-template-columns: 1fr 1fr;
		align-items: start;
		gap: var(--s5);
	}
</style>
