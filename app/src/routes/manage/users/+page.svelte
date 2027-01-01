<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { enhance, type ActionResult, type SubmitFunction } from '$app/forms';
	import { beforeNavigate, goto, invalidateAll } from '$app/navigation';
	import ActionMenu from '#lib/components/ActionMenu.svelte';
	import ConfirmAction from '#lib/components/ConfirmAction.svelte';
	import ChoiceField from '#lib/components/ChoiceField.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import CurrentPassword from '#lib/components/CurrentPassword.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import FormError from '#lib/components/FormError.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import ShownOnce from '#lib/components/ShownOnce.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError, submitWithMessage, type RefusalData } from '#lib/forms.js';
	import { message, say, type MessageLink } from '#lib/message.svelte.js';
	import { formatDateInCell, formatDateTimeInCell } from '#lib/time-zone.js';
	import {
		canLogIn,
		deleteConsequence,
		demoteConsequence,
		passwordLinkTexts,
		unlinkConsequence
	} from '#lib/user-actions.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Row = PageProps['data']['users']['rows'][number];
	type UserRow = Extract<Row, { kind: 'user' }>;
	type InvitationRow = Extract<Row, { kind: 'invitation' }>;

	const isAdmin = (user: { roles: string[] }) => user.roles.includes('admin');
	const ago = (days: number) =>
		new Intl.RelativeTimeFormat(getLocale(), { numeric: 'auto' }).format(-days, 'day');
	/** "gestern eingeladen" starts with the day. */
	const capitalized = (text: string) =>
		text.charAt(0).toLocaleUpperCase(getLocale()) + text.slice(1);

	/** Names who sent an invitation for an admin, as its role hangs on them. */
	function openText({ daysAgo, role, roleLapsed, invitedBy }: InvitationRow) {
		const when = ago(daysAgo);
		return role === 'admin' && !roleLapsed && invitedBy
			? m.invitations_open_by({ when, email: invitedBy })
			: m.invitations_open({ when });
	}
	/** Why an invitation no longer gives the admin role, and what to do. */
	function lapsedText({ invitedBy }: InvitationRow) {
		const reason = invitedBy
			? m.invitations_role_lapsed_by({ email: invitedBy })
			: m.invitations_role_lapsed_nameless();
		const remedy = data.mailConfigured
			? m.invitations_role_lapsed_mailed()
			: m.invitations_role_lapsed_unmailed();
		return `${reason} ${remedy}`;
	}

	const day = (date: string) => formatDateInCell(date, getLocale());

	/** What an action answers: the link was mailed, or is to be passed on and shown only now. */
	type Delivered = {
		email: string;
		/** Of an invitation. */ role?: 'admin' | 'user';
		/** It took the place of an expired one as an admin. */
		replacesAdmin?: boolean;
	} & ({ sent: true } | { link: string; mailFailed?: boolean });
	type LinkKind = 'password' | 'invitation';
	interface ShownLink {
		kind: LinkKind;
		email: string;
		role?: 'admin' | 'user';
		replacesAdmin?: boolean;
		link: string;
		mailFailed?: boolean;
		copied: boolean;
	}

	const mailed = (result: ActionResult, field: 'passwordLink' | 'invited') => {
		const answer = result.type === 'success' ? (result.data?.[field] as Delivered) : undefined;
		return answer && 'sent' in answer ? answer : undefined;
	};
	const passwordLinkSent = (result: ActionResult) => {
		const answer = mailed(result, 'passwordLink');
		return answer && m.password_link_sent({ email: answer.email });
	};
	/** Names the role: an expired invitation replaced by a new one does not keep its own. */
	const roleSaid = ({ role = 'user', replacesAdmin }: Pick<Delivered, 'role' | 'replacesAdmin'>) =>
		replacesAdmin ? 'lowered' : role;
	const sentText = (answer: Delivered) =>
		m.invite_sent({ email: answer.email, role: roleSaid(answer) });
	const invitationSent = (result: ActionResult) => {
		const answer = mailed(result, 'invited');
		return answer && sentText(answer);
	};

	const noAnswerText = (email: string) =>
		data.mailConfigured
			? m.link_error_no_answer_mailed({ email })
			: m.link_error_no_answer_unmailed();

	const noMatch = $derived.by(() => {
		const { search } = data;
		if (!search) return m.list_no_match();
		const filtered = ['role', 'state', 'email'].some((name) => page.url.searchParams.get(name));
		return filtered ? m.users_no_match_filtered({ search }) : m.users_no_match({ search });
	});

	// Links of the actions in the list, the newest first. Not in `form`, which every navigation
	// clears, such as a search.
	let links = $state<ShownLink[]>([]);

	/** Drops the link for `email`, which no longer works. */
	function dropLink(kind: LinkKind, email: string) {
		links = links.filter((shown) => shown.kind !== kind || shown.email !== email);
	}

	/** Takes the answer to a new link: it voids the one before, mailed or not. */
	function showLink(kind: LinkKind, answer: Delivered) {
		dropLink(kind, answer.email);
		if ('link' in answer) links = [{ kind, ...answer, copied: false }, ...links];
	}

	const resent = (result: ActionResult) => {
		if (result.type === 'success') showLink('invitation', result.data?.invited);
	};

	/** Takes a link off the page; the button pressed for it goes with it. */
	async function dismiss(shown: ShownLink) {
		links = links.filter((other) => other !== shown);
		await tick();
		document.querySelector('h1')?.focus();
	}

	function noteOf({ kind, email, mailFailed }: Omit<ShownLink, 'copied'>) {
		if (kind === 'password') {
			return mailFailed ? m.password_link_mail_failed({ email }) : m.password_link_only({ email });
		}
		return mailFailed ? m.invite_mail_failed({ email }) : m.invite_link_only({ email });
	}

	// Its note is above the button that takes the focus, and would stay below the top menu.
	const intoView = (element: HTMLElement) => element.scrollIntoView({ block: 'nearest' });

	// Asks before a link not copied yet is lost, in the dialog and on the page.
	let askClose = $state(false);
	/** Whose links would be lost, and whether by leaving the page. */
	let asked = $state<{ emails: string[]; leaving: boolean }>({ emails: [], leaving: false });
	let closeAnyway = () => {};
	function ask(shown: { email: string }[], close: () => void, leaving = false) {
		asked = { emails: shown.map(({ email }) => email), leaving };
		closeAnyway = close;
		askClose = true;
	}

	// Each opening starts a fresh form.
	let opened = $state(0);
	let inviting = $state(false);
	let inviteButton = $state<HTMLButtonElement>();
	/** `listed` is the address of a row that stands in the way. */
	let inviteRefusal = $state<RefusalData>();
	let inviteAdmin = $state(false);
	let inviteEmail = $state('');
	/** What the address field holds by now. */
	let typedEmail = $state('');
	const replacesAdmin = $derived(
		!inviteAdmin && data.expiredAdmins.includes(typedEmail.trim().toLowerCase())
	);
	let invited = $state<Omit<ShownLink, 'kind'>>();
	/** An invitation is being created: it may exist already, so the dialog waits for the answer. */
	let busy = $state(false);
	// The list lacks a new invitation, or one that may exist although no answer came.
	let listStale = false;

	function openInvite(email = '') {
		if (!busy) {
			inviteEmail = typedEmail = email;
			inviteRefusal = undefined;
			inviteAdmin = false;
			invited = undefined;
			opened++;
		}
		inviting = true;
	}

	let wasInviting = false;
	$effect(() => {
		if (wasInviting && !inviting) void afterInvite();
		wasInviting = inviting;
	});

	async function afterInvite() {
		const created = invited;
		// The link leaves the page with its dialog.
		invited = undefined;
		await keepFocus();
		if (listStale) {
			// A server out of reach would replace the page by the error page.
			const answer = await fetch(page.url.href, { method: 'HEAD' }).catch(() => undefined);
			if (answer?.ok) {
				listStale = false;
				await invalidateAll();
			}
		}
		if (created) {
			const { email } = created;
			await sayInvited(m.invitations_link_created({ email, role: roleSaid(created) }), email);
		}
	}

	/** Closed after the question, the dialog gives the focus to a button that is gone with it. */
	async function keepFocus() {
		await tick();
		const focused = document.activeElement;
		// A button in the closed dialog keeps the focus until the browser next renders.
		if (focused && focused !== document.body && focused.checkVisibility()) return;
		inviteButton?.focus();
	}

	/** Says what became of an invitation, with the way to its row where the list does not show it. */
	async function sayInvited(text: string, email: string) {
		await tick();
		say(text, { link: linkTo(email) });
	}
	/** The way to the row of `email`, where the list does not show it. */
	function linkTo(email: string): MessageLink | undefined {
		unlisted = email;
		return isListed(email) ? undefined : { href: rowOf(email), label: m.apikeys_created_show() };
	}
	/** An invitation that is gone as its address has an account: leads there. */
	const accountLink = ({ account, email }: RefusalData) =>
		account ? linkTo(String(email)) : undefined;
	const isListed = (email: string) => data.users.rows.some((row) => row.email === email);
	const rowOf = (email: string) => `${resolve('/manage/users')}?${new URLSearchParams({ email })}`;

	// The address the message links to. Once its row is listed, the link leads nowhere.
	let unlisted = $state('');
	$effect(() => {
		if (message.current?.link && isListed(unlisted)) void dropRowLink(message.current);
	});
	async function dropRowLink({ text, failed }: { text: string; failed: boolean }) {
		say(text, { failed });
		await tick();
		if (document.activeElement === document.body) document.querySelector('h1')?.focus();
	}

	/** Whether the dialog may close: a link not copied yet would be lost, so that is asked first. */
	function mayCloseInvite(): boolean {
		if (busy) return false;
		if (invited && !invited.copied) ask([invited], () => (inviting = false));
		return !askClose;
	}
	const closeInvite = () => {
		if (mayCloseInvite()) inviting = false;
	};

	beforeNavigate((navigation) => {
		const inDialog = invited?.copied === false ? invited : undefined;
		const uncopied = links.filter((shown) => !shown.copied);
		if (!busy && !inDialog && uncopied.length === 0) return;
		// Search, filters, sorting and paging stay on this page, and the links with them.
		if (navigation.from?.route.id === navigation.to?.route.id) return;
		navigation.cancel();
		// Closing the browser tab or loading another site: only the browser itself can ask.
		if (busy || navigation.type === 'leave') return;
		if (inDialog) return ask([inDialog], () => (inviting = false));
		const leave = () => {
			links = [];
			if (navigation.type === 'popstate') history.go(navigation.delta);
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- where the user was going
			else if (navigation.to) void goto(navigation.to.url);
		};
		ask(uncopied, leave, true);
	});

	// Mailed, the invitation reports on the page and the dialog closes; a link to pass on stays in
	// the dialog, shown only now.
	const sendInvite = submitWithMessage({
		noAnswer: m.invite_error_no_answer(),
		onfailure: (answer) => (inviteRefusal = answer),
		onsuccess: async (result) => {
			inviting = false;
			const answer = mailed(result, 'invited');
			if (!answer) return;
			dropLink('invitation', answer.email);
			await sayInvited(sentText(answer), answer.email);
		}
	});
	const invite: SubmitFunction = (input) => {
		if (busy) return input.cancel();
		const done = sendInvite(input);
		if (typeof done !== 'function') return;
		busy = true;
		return async (output) => {
			const { result } = output;
			busy = false;
			// A browser may close a dialog in spite of `cancel`.
			inviting = true;
			listStale ||= result.type === 'error';
			const answer = result.type === 'success' ? (result.data?.invited as Delivered) : undefined;
			if (!answer || 'sent' in answer) return done(output);
			// The list waits until the dialog closes: a refresh that fails would replace the page, and
			// the link with it.
			listStale = true;
			dropLink('invitation', answer.email);
			output.formElement.closest('dialog')?.scrollTo(0, 0);
			invited = { ...answer, copied: false };
		};
	};
</script>

{#snippet userCells(user: UserRow)}
	{@const own = user.id === data.me}
	<th scope="row"
		>{user.email}{#if own}&nbsp;<span class="note">{m.users_you()}</span>{/if}</th
	>
	<td class="role">{isAdmin(user) ? m.users_role_admin() : m.users_role_user()}</td>
	<td class="login">
		{#if !canLogIn(user)}
			<p class="attention">{m.users_state_no_login()}</p>
			{#if user.passwordLinkUntil}
				<p class="note">
					{m.users_sign_in_none_link({
						date: formatDateTimeInCell(user.passwordLinkUntil, getLocale(), data.timeZone)
					})}
				</p>
			{:else if !own}<p class="note">{m.users_sign_in_none_hint()}</p>{/if}
		{/if}
		<ul class="sign-in">
			{#if user.hasPassword}<li>{m.users_sign_in_password()}</li>{/if}
			{#each user.links as link (link.issuer)}
				<li>
					{#if link.configured}{link.label}{:else}
						<span class="host" title={link.issuer}>{link.label}</span>
						<span class="muted">{m.account_provider_unconfigured()}</span>
					{/if}
				</li>
			{/each}
		</ul>
	</td>
	<td class="num">
		{#if user.keys > 0}
			<a
				href="{resolve('/manage/api-keys')}?owner={encodeURIComponent(user.email)}"
				aria-label={m.users_keys_count({ count: user.keys, email: user.email })}>{user.keys}</a
			>
		{:else}<span class="muted">0</span>{/if}
	</td>
	<td class="action">
		<ActionMenu label={m.users_actions_named({ email: user.email })}>
			{#if own}<a href={resolve('/account')}>{m.users_own_account()}</a>{/if}
			{#if own && data.lastAdmin}
				<button type="button" aria-disabled="true" aria-describedby="last-admin"
					>{m.users_give_up()}</button
				>
				<p class="note reason" id="last-admin">{m.users_give_up_last()}</p>
			{:else if isAdmin(user)}
				<ConfirmAction
					action="?/demote"
					title={own ? m.users_give_up_title() : m.users_demote_title({ email: user.email })}
					consequence={demoteConsequence(user, own)}
					danger={own}
					label={own ? m.users_give_up() : m.users_demote()}
					buttonLabel={own ? undefined : m.users_demote_named({ email: user.email })}
					success={own ? m.users_gave_up() : m.users_demoted({ email: user.email })}
					gone={m.users_error_gone_named({ email: user.email })}
				>
					<input type="hidden" name="id" value={user.id} />
				</ConfirmAction>
			{:else}
				<ConfirmAction
					action="?/promote"
					password
					hasPassword={data.hasPassword}
					title={m.users_promote_title({ email: user.email })}
					consequence={m.users_promote_consequence()}
					label={m.users_promote()}
					buttonLabel={m.users_promote_named({ email: user.email })}
					success={m.users_promoted({ email: user.email })}
					gone={m.users_error_gone_named({ email: user.email })}
				>
					<input type="hidden" name="id" value={user.id} />
				</ConfirmAction>
			{/if}
			<!-- The own logins go only under Account, which keeps the last way in. -->
			{#if !own}
				<ConfirmAction
					action="?/passwordLink"
					password={isAdmin(user)}
					hasPassword={data.hasPassword}
					{...passwordLinkTexts(user, data.mailConfigured)}
					success={passwordLinkSent}
					gone={m.users_error_gone_named({ email: user.email })}
					noAnswer={noAnswerText(user.email)}
					onsuccess={(result) =>
						result.type === 'success' && showLink('password', result.data?.passwordLink)}
				>
					<input type="hidden" name="id" value={user.id} />
				</ConfirmAction>
				{#each user.links as link (link.issuer)}
					<ConfirmAction
						action="?/unlink"
						title={m.users_unlink_title({ provider: link.label, email: user.email })}
						consequence={unlinkConsequence(user, link, data.mailConfigured)}
						danger
						confirmLabel={m.users_unlink()}
						label={m.users_unlink_login({ provider: link.label })}
						buttonLabel={m.users_unlink_named({ provider: link.label, email: user.email })}
						success={m.users_identity_unlinked({ provider: link.label, email: user.email })}
					>
						<input type="hidden" name="id" value={user.id} />
						<input type="hidden" name="issuer" value={link.issuer} />
					</ConfirmAction>
				{/each}
				<ConfirmAction
					action="?/delete"
					title={m.users_delete_title({ email: user.email })}
					consequence={deleteConsequence(user)}
					danger
					typed={user.keys > 0
						? { value: user.email, label: m.confirm_type_email({ email: user.email }) }
						: undefined}
					label={m.users_delete()}
					buttonLabel={m.users_delete_named({ email: user.email })}
					success={m.users_deleted({ email: user.email })}
					gone={m.users_error_gone_named({ email: user.email })}
					onsuccess={() => dropLink('password', user.email)}
				>
					<input type="hidden" name="id" value={user.id} />
				</ConfirmAction>
			{/if}
		</ActionMenu>
	</td>
{/snippet}

{#snippet invitationCells(invitation: InvitationRow)}
	<th scope="row">{invitation.email}</th>
	<td class="role">
		<!-- Struck out, as the invitation no longer gives it; the next cell says so in words. -->
		{#if invitation.roleLapsed}<s class="muted">{m.users_role_admin()}</s
			>{:else}{invitation.role === 'admin' ? m.users_role_admin() : m.users_role_user()}{/if}
	</td>
	<td class="login muted">
		{#if invitation.expired}<span class="expired">{m.invitations_expired()}</span
			>{:else}{capitalized(openText(invitation))}{/if}
		<p class="note">
			{invitation.expired
				? m.invitations_since({ date: day(invitation.expiresOn) })
				: m.invitations_until({ date: day(invitation.expiresOn) })}
		</p>
		{#if invitation.roleLapsed}
			<!-- Expired, it has its mark already, and the same remedy. -->
			{#if !invitation.expired}<p class="attention">{m.invitations_role_lapsed()}</p>{/if}
			<p class="note">{lapsedText(invitation)}</p>
		{/if}
	</td>
	<td class="num"></td>
	<td class="action">
		<ActionMenu label={m.users_actions_named({ email: invitation.email })}>
			{#if data.mailConfigured}
				<ConfirmAction
					action="?/resend"
					password={invitation.role === 'admin'}
					hasPassword={data.hasPassword}
					title={m.invitations_resend_title({ email: invitation.email })}
					consequence={[
						invitation.expired
							? m.invitations_resend_consequence_expired()
							: m.invitations_resend_consequence(),
						...(invitation.role === 'admin' ? [m.invitations_vouch()] : []),
						m.invitations_role_stays()
					]}
					label={m.invitations_resend()}
					buttonLabel={m.invitations_resend_named({ email: invitation.email })}
					success={invitationSent}
					goneLink={accountLink}
					noAnswer={noAnswerText(invitation.email)}
					onsuccess={resent}
				>
					<input type="hidden" name="id" value={invitation.id} />
					<input type="hidden" name="email" value={invitation.email} />
				</ConfirmAction>
			{:else}
				<ConfirmAction
					action="?/resend"
					password={invitation.role === 'admin'}
					hasPassword={data.hasPassword}
					title={m.invitations_new_link_title({ email: invitation.email })}
					consequence={[
						invitation.expired
							? m.invitations_new_link_consequence_expired()
							: m.invitations_new_link_consequence(),
						...(invitation.role === 'admin' ? [m.invitations_vouch()] : []),
						m.invitations_role_stays()
					]}
					label={m.invitations_new_link()}
					buttonLabel={m.invitations_new_link_named({ email: invitation.email })}
					success={invitationSent}
					goneLink={accountLink}
					noAnswer={noAnswerText(invitation.email)}
					onsuccess={resent}
				>
					<input type="hidden" name="id" value={invitation.id} />
					<input type="hidden" name="email" value={invitation.email} />
				</ConfirmAction>
			{/if}
			<ConfirmAction
				action="?/withdraw"
				title={m.invitations_withdraw_title({ email: invitation.email })}
				consequence={invitation.expired
					? m.invitations_withdraw_consequence_expired()
					: m.invitations_withdraw_consequence()}
				danger
				label={m.invitations_withdraw()}
				buttonLabel={m.invitations_withdraw_named({ email: invitation.email })}
				success={m.invitations_withdrawn({ email: invitation.email })}
				goneLink={accountLink}
				onsuccess={() => dropLink('invitation', invitation.email)}
			>
				<input type="hidden" name="id" value={invitation.id} />
				<input type="hidden" name="email" value={invitation.email} />
			</ConfirmAction>
		</ActionMenu>
	</td>
{/snippet}

{#snippet groupHead(entry: Row)}
	<span class="group"
		>{entry.kind === 'invitation' ? m.users_group_invitations() : m.users_group_accounts()}</span
	>
{/snippet}

{#snippet linkOnce(
	noteId: string,
	shown: Omit<ShownLink, 'copied'>,
	main: boolean,
	oncopied: () => void,
	done?: Snippet
)}
	<p class="notice warn" id={noteId}>{noteOf(shown)}</p>
	<!-- Copied by hand counts too: without https the browser offers no button. -->
	<div
		role="group"
		oncopy={() => {
			if (getSelection()?.toString().includes(shown.link)) oncopied();
		}}
	>
		<ShownOnce
			value={shown.link}
			copyLabel={shown.kind === 'password' ? m.password_link_copy() : m.invite_copy()}
			describedBy={noteId}
			{main}
			focused
			{oncopied}
			children={done}
		/>
	</div>
{/snippet}

<!-- A browser may keep the page as it was for its back button. -->
<svelte:window
	onpagehide={() => {
		links = [];
		invited = undefined;
		inviting = false;
	}}
/>

<PageHead title={m.users_title()}>
	{#snippet action()}
		<button
			bind:this={inviteButton}
			type="button"
			class="primary"
			aria-haspopup="dialog"
			onclick={() => openInvite()}>{m.invite_open()}</button
		>
	{/snippet}
	<p>
		{m.users_lead()}
		<a href="https://elnebuloso.github.io/grimoire/admin/#users">{m.users_handbook_link()}</a>
	</p>
</PageHead>

<section class="sheet only" aria-label={m.users_title()}>
	{#each links as shown, index (shown.link)}
		<div class="shown-link" {@attach intoView}>
			{#snippet done()}
				<button
					type="button"
					aria-describedby="link-{index}"
					onclick={() => (shown.copied ? dismiss(shown) : ask([shown], () => dismiss(shown)))}
					>{m.dialog_done()}</button
				>
			{/snippet}
			{@render linkOnce(`link-${index}`, shown, false, () => (shown.copied = true), done)}
		</div>
	{/each}
	<DataTable
		label={m.users_list()}
		list={data.users}
		key={(row) => `${row.kind}-${row.id}`}
		search={m.users_search()}
		filters={[
			{
				name: 'role',
				label: m.users_role(),
				options: [
					{ value: 'admin', label: m.users_role_admin() },
					{ value: 'user', label: m.users_role_user() }
				]
			},
			{
				name: 'state',
				label: m.users_state(),
				options: [
					{ value: 'account', label: m.users_group_accounts() },
					{ value: 'open', label: m.users_state_open() },
					{ value: 'expired', label: m.users_state_expired() },
					{ value: 'lapsed', label: m.invitations_role_lapsed() },
					{ value: 'no-login', label: m.users_state_no_login() }
				]
			}
		]}
		linked={[{ name: 'email', label: m.field_email() }]}
		columns={[
			{ label: m.field_email(), sort: 'email' },
			{ label: m.users_role() },
			{ label: m.users_sign_in() },
			{ label: m.users_keys(), sort: 'keys', numeric: true, descending: true },
			{ label: m.users_actions() }
		]}
		group={data.hasInvitations ? { key: (row) => row.kind, head: groupHead } : undefined}
	>
		{#snippet row(entry)}
			{#if entry.kind === 'invitation'}
				{@render invitationCells(entry)}
			{:else}
				{@render userCells(entry)}
			{/if}
		{/snippet}
		{#snippet empty()}
			<div class="none">
				<p class="muted">{noMatch}</p>
				{#if data.invitable}
					{@const email = data.invitable}
					<button type="button" aria-haspopup="dialog" onclick={() => openInvite(email)}
						>{m.invite_address({ email })}</button
					>
				{/if}
			</div>
		{/snippet}
	</DataTable>
</section>

<Dialog bind:open={inviting} title={m.invite_open()} mayClose={mayCloseInvite}>
	{#if invited}
		{@const shown = invited}
		<div class="shown-link">
			{@render linkOnce('invited-link', { kind: 'invitation', ...shown }, true, () => {
				shown.copied = true;
			})}
		</div>
	{:else}
		{#key opened}
			<form
				id="invite-user"
				method="post"
				action="?/invite"
				novalidate
				use:enhance={invite}
				oninput={(event) => {
					// A refusal goes once the field it is about changes.
					const { name, value } = event.target as HTMLInputElement;
					if (name === 'email') typedEmail = value;
					if (name && name === inviteRefusal?.field) inviteRefusal = undefined;
				}}
			>
				<div class="address">
					<TextField
						label={m.field_email()}
						name="email"
						type="email"
						required
						autocomplete="off"
						value={inviteEmail}
						error={fieldError(inviteRefusal, 'email')}
					/>
					{#if inviteRefusal?.listed}
						<!-- eslint-disable svelte/no-navigation-without-resolve -- `rowOf` resolves it -->
						<a
							href={rowOf(String(inviteRefusal.listed))}
							data-sveltekit-reset="false"
							onclick={closeInvite}>{m.apikeys_created_show()}</a
						>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					{/if}
				</div>
				<fieldset>
					<legend>{m.users_role()}</legend>
					<ChoiceField
						type="radio"
						name="role"
						value="user"
						checked={!inviteAdmin}
						onchange={() => (inviteAdmin = false)}
						label={m.invite_role_user()}
					/>
					<ChoiceField
						type="radio"
						name="role"
						value="admin"
						checked={inviteAdmin}
						onchange={() => (inviteAdmin = true)}
						label={m.invite_role_admin()}
					/>
				</fieldset>
				<!-- Present while empty, so that it is announced. -->
				<p role="status" class={replacesAdmin ? 'notice warn' : 'sr-only'}>
					{replacesAdmin ? m.invite_replaces_admin() : ''}
				</p>
				{#if inviteAdmin}
					<CurrentPassword
						hasPassword={data.hasPassword}
						error={fieldError(inviteRefusal, 'current')}
					/>
				{/if}
				<FormError message={inviteRefusal?.field ? undefined : inviteRefusal?.error} />
			</form>
		{/key}
	{/if}
	{#snippet actions()}
		{#if invited}
			<button type="button" onclick={closeInvite}>{m.dialog_done()}</button>
		{:else}
			<button type="button" disabled={busy} onclick={closeInvite}>{m.dialog_cancel()}</button>
			<button class="primary" form="invite-user" disabled={inviteAdmin && !data.hasPassword}
				>{data.mailConfigured ? m.invite_button() : m.invite_button_unmailed()}</button
			>
		{/if}
	{/snippet}
</Dialog>

<ConfirmDialog
	bind:open={askClose}
	title={asked.leaving ? m.link_uncopied_leave_title() : m.apikeys_uncopied_title()}
	consequence={m.link_uncopied_consequence({
		count: asked.emails.length,
		emails: new Intl.ListFormat(getLocale()).format(asked.emails)
	})}
	cancelLabel={m.link_uncopied_back({ count: asked.emails.length })}
	confirmLabel={asked.leaving ? m.link_uncopied_leave_confirm() : m.apikeys_uncopied_confirm()}
	danger
	onconfirm={() => {
		askClose = false;
		closeAnyway();
	}}
/>

<style>
	form,
	fieldset {
		display: grid;
		gap: var(--s4);
	}
	fieldset {
		gap: var(--s2);
	}
	.none {
		display: grid;
		gap: var(--s3);
		justify-items: start;
	}
	.note {
		color: var(--muted);
		font-size: var(--fs-3);
	}
	.attention {
		color: var(--attention);
		font-weight: 500;
	}
	/* As wide as the menu is without it, in line with the label above. */
	.reason {
		max-width: 16rem;
		padding: var(--s1) 14px var(--s2);
	}
	.address {
		display: grid;
		gap: var(--s1);
		justify-items: start;
	}
	.address > :global(div) {
		width: 100%;
	}
	/* A host breaks only where a line of its own is too short for it. */
	.host {
		display: inline-block;
	}
	.shown-link {
		display: grid;
		gap: var(--s3);
	}
	.sheet > .shown-link {
		margin-bottom: var(--s3);
	}
	.sign-in {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.sign-in li {
		display: inline;
	}
	.sign-in li:not(:last-child)::after {
		content: ', ';
	}
	.expired {
		color: var(--error);
		font-weight: 500;
	}
	/* So that the error is not told by its colour alone. */
	.expired::before {
		content: '! ' / '';
	}
	.group {
		font-weight: 600;
	}
	/* Of their own, so no column moves with the rows a search, a filter or the sort shows. */
	th {
		width: 36%;
		overflow-wrap: anywhere;
	}
	.role {
		width: 14%;
	}
	.login {
		width: 34%;
		overflow-wrap: anywhere;
	}
	.num,
	.action {
		width: 8%;
	}
</style>
