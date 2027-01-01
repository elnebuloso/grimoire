<script lang="ts">
	import Outcome from '#lib/components/Outcome.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { errorAmong } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Of one of the two forms; what concerns no field is about the instance.
	const creating = $derived(form?.import ? undefined : form);
	const importing = $derived(form?.import ? form : undefined);
	// Not where the field itself was refused, or where another try cannot help.
	const passwordAgain = $derived(
		creating?.again && !errorAmong(creating.problems) && !errorAmong(creating.problems, 'password')
	);
	const fileAgain = $derived(importing?.again && !errorAmong(importing.problems));
	const passphraseError = $derived(errorAmong(importing?.problems, 'passphrase'));
	// The focus is at the file first: what is wrong with the passphrase is read out with it.
	const fileHint = $derived(
		fileAgain ? `${passphraseError ? 'passphrase-error ' : ''}file-again` : undefined
	);
</script>

<PageHead title={m.setup_title({ name: data.instanceTitle })} namesInstance
	><p>
		{m.setup_intro()}
		<a href="https://elnebuloso.github.io/grimoire/docker/#setup-token" target="_blank"
			>{m.setup_token_handbook()}</a
		>
	</p></PageHead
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
				value={creating?.token ?? ''}
				error={errorAmong(creating?.problems, 'token')}
			/>
			<TextField
				label={m.field_email()}
				name="email"
				type="email"
				required
				autocomplete="username"
				value={form?.email ?? ''}
				error={errorAmong(creating?.problems, 'email')}
			/>
			<div class="stacked">
				<TextField
					label={m.field_new_password()}
					name="password"
					secret="password"
					required
					minlength={data.minPasswordLength}
					aria-describedby={passwordAgain ? 'password-again' : undefined}
					error={errorAmong(creating?.problems, 'password')}
				/>
				{#if passwordAgain}<p class="hint" id="password-again">{m.setup_password_again()}</p>{/if}
			</div>
			{#if errorAmong(creating?.problems)}<Outcome alert>{errorAmong(creating?.problems)}</Outcome
				>{/if}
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
				value={importing?.token ?? ''}
				error={errorAmong(importing?.problems, 'token')}
			/>
			<div class="stacked">
				<TextField
					label={m.setup_import_file()}
					name="file"
					type="file"
					required
					accept=".grimoire-export"
					aria-describedby={fileHint}
					autofocus={fileAgain ? true : undefined}
					error={errorAmong(importing?.problems, 'file')}
				/>
				{#if fileAgain}<p class="hint" id="file-again">{m.setup_import_again()}</p>{/if}
			</div>
			<TextField
				label={m.setup_import_passphrase()}
				name="passphrase"
				secret="passphrase"
				required
				errorId="passphrase-error"
				error={passphraseError}
			/>
			{#if errorAmong(importing?.problems)}<Outcome alert>{errorAmong(importing?.problems)}</Outcome
				>{/if}
			<button class="primary">{m.setup_import_submit()}</button>
		</form>
	</section>
</div>

<style>
	.ways {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--s4) var(--s5);
	}
	/* Title, lead and form of both in the same rows: the fields start at one height. */
	.ways > section {
		grid-row: span 3;
		grid-template-rows: subgrid;
	}
	/* The shorter form does not spread over the height of the other. */
	.ways form {
		align-content: start;
	}
	.stacked {
		display: grid;
		gap: var(--s1);
	}
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
	}
</style>
