import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, test, type Cookie, type Page } from '@playwright/test';
import { createUser } from '../../lib/server/auth/test-user.ts';
import { readExport } from '../../lib/server/instance-export.ts';

const EMAIL = 'admin@example.com';
const PASSWORD = 'correct horse battery';
const TOKEN = 'glpat-e2e-secret';
// The local https Git server `playwright.config.ts` starts.
const GIT_HOST = 'localhost:4443';
const GIT_URL = `https://${GIT_HOST}/platform/auth.git`;

// Each test builds on the account and data the one before it created.
test.describe.configure({ mode: 'serial' });

function setupToken(logFile = 'server.log'): string {
	const log = readFileSync(join(process.env.E2E_DIR!, logFile), 'utf8');
	// The token is base64url; this also ends it before the quote of a JSON log line.
	return log.match(/setup token ([\w-]+)/)![1];
}

// The working copy behind the local Git server, see `playwright.config.ts`.
const WORK = join(process.env.E2E_DIR!, 'auth');
const REPOSITORY = join(process.env.E2E_DIR!, 'repositories', 'platform', 'auth.git');

/** Changes the working copy, commits and pushes it to the repository the sources read. */
function pushCommit(message: string, change: () => void) {
	change();
	const git = (...args: string[]) => execFileSync('git', ['-C', WORK, ...args]);
	git('add', '--all');
	git(
		'-c',
		'user.name=e2e',
		'-c',
		'user.email=e2e@example.com',
		'commit',
		'--quiet',
		'-m',
		message
	);
	git('push', '--quiet', REPOSITORY, 'main');
}

// A status of the page, not the empty ones waiting for a message; and what the last action did.
const notice = (page: Page) => page.getByRole('main').getByRole('status').filter({ hasText: /\S/ });
const message = (page: Page) => page.locator('[data-message]').filter({ hasText: /\S/ });

async function logIn(page: Page, password = PASSWORD, email = EMAIL) {
	await page.goto('/login');
	await page.getByLabel('Email address').fill(email);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Log in', exact: true }).click();
}

// The session of the login flow, reused where a test needs an admin but not a login: every login
// hashes the password, which takes the bulk of a test's time.
let adminSession: Cookie[] = [];

/** Logs out through the user menu, whoever is logged in. */
async function logOut(page: Page) {
	// Until the menu opens, its button is the only one in the header.
	await page.getByRole('banner').getByRole('button').click();
	await page.getByRole('button', { name: 'Log out' }).click();
}

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Management' });

/** Opens the source list through the sidebar, as an admin does to reach a source. */
async function openSources(page: Page) {
	await sidebar(page)
		.getByRole('link', { name: /^Sources/ })
		.click();
	await expect(page).toHaveURL('/manage/sources');
}

/** The sync state in the head of a source page while a sync runs. */
const syncing = (page: Page) =>
	page
		.locator('[data-panel]')
		.getByText(/^syncing/)
		.first();

async function sourceTab(page: Page, name: string) {
	await page.getByRole('navigation', { name: 'Source' }).getByRole('link', { name }).click();
	await expect(
		page.getByRole('navigation', { name: 'Source' }).getByRole('link', { name })
	).toHaveAttribute('aria-current', 'page');
}

/** Opens a section of the form of a source. */
const openSection = (page: Page, title: string) =>
	page.locator('summary').filter({ hasText: title }).click();

const area = (page: Page, name: string) =>
	page.getByRole('navigation', { name: 'Areas' }).getByRole('link', { name });

async function asAdmin(page: Page) {
	await page.context().addCookies(adminSession);
	await page.goto('/manage');
}

/** Invites `email` through the dialog on the users page. */
async function invite(page: Page, email: string, asAdminRole = false) {
	await page.goto('/manage/users', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Invite user' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Email address').fill(email);
	if (asAdminRole) {
		await dialog.getByRole('radio', { name: /^Admin/ }).check();
		await dialog.getByRole('button', { name: 'Send invitation' }).click();
		await expect(dialog.getByRole('alert')).toHaveText('Enter your current password.');
		await dialog.getByLabel('Current password').fill(PASSWORD);
	}
	await dialog.getByRole('button', { name: 'Send invitation' }).click();
	await expect(dialog).toBeHidden();
}

test('leads from the start page to the setup while there is no admin', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL('/setup');
});

test('sets up the admin account with the token from the server log', async ({ page }) => {
	await page.goto('/manage');
	await expect(page).toHaveURL('/setup');
	const create = page.locator('form', {
		has: page.getByRole('button', { name: 'Create admin account' })
	});
	// Without these tokens a password manager offers to save nothing, or files it under no user.
	await expect(create.getByLabel('Email address')).toHaveAttribute('autocomplete', 'username');
	await expect(create.getByLabel('Password')).toHaveAttribute('autocomplete', 'new-password');

	// The page is not hydrated: the button works without the application's code.
	const show = create.getByRole('button', { name: 'Show what is typed' });
	await create.getByLabel('Password').fill(PASSWORD);
	await show.click();
	await expect(show).toHaveAttribute('aria-pressed', 'true');
	await expect(create.getByLabel('Password')).toHaveAttribute('type', 'text');
	await expect(create.getByLabel('Password')).toBeFocused();

	await create.getByLabel('Setup token').fill('not-the-token');
	await create.getByLabel('Email address').fill(EMAIL);
	await create.getByLabel('Password').fill(PASSWORD);
	await create.getByRole('button', { name: 'Create admin account' }).click();
	await expect(create.getByLabel('Setup token')).toHaveAttribute('aria-invalid', 'true');
	await expect(create.getByLabel('Email address')).not.toHaveAttribute('aria-invalid');
	await expect(create.getByLabel('Setup token')).toHaveValue('');

	// As copied from a log, with a space; the right one stays in the form that is refused.
	await create.getByLabel('Setup token').fill(`${setupToken()} `);
	await create.getByLabel('Email address').fill('admin');
	await create.getByLabel('Password').fill('too short');
	await create.getByRole('button', { name: 'Create admin account' }).click();
	await expect(create.getByLabel('Password')).toHaveAttribute('aria-invalid', 'true');
	await expect(create.getByLabel('Email address')).toBeFocused();
	await expect(create.getByLabel('Setup token')).toHaveValue(setupToken());
	await create.getByLabel('Email address').fill(EMAIL);
	await create.getByLabel('Password').fill(PASSWORD);
	await create.getByRole('button', { name: 'Create admin account' }).click();

	await expect(page).toHaveURL('/manage?welcome');
	await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
	await expect(page.getByText('Your admin account is ready.')).toBeVisible();
	// Nothing to sync yet: the first step, not "every source is synced".
	await expect(page.getByText('No sources yet.')).toBeVisible();
	await expect(page.getByRole('link', { name: 'New source' })).toHaveAttribute(
		'href',
		/\/manage\/sources\/new$/
	);
	await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);
});

test('logs out and back in, and rejects a wrong password', async ({ page }) => {
	await logIn(page);
	await expect(page).toHaveURL('/manage');

	await logOut(page);
	await expect(page).toHaveURL('/login?logged-out');
	await expect(notice(page)).toHaveText('You are logged out.');
	await expect(notice(page)).toBeFocused();
	await page.goto('/manage');
	await expect(page).toHaveURL('/login?next=%2Fmanage');

	await expect(page.getByLabel('Email address')).toHaveAttribute('autocomplete', 'username');
	await expect(page.getByLabel('Password')).toHaveAttribute('autocomplete', 'current-password');

	await logIn(page, 'wrong password');
	await expect(page.getByRole('alert')).toHaveText('Wrong email address or password.');
	await expect(page.getByLabel('Email address')).toHaveValue(EMAIL);
	await expect(page.getByLabel('Password')).toHaveAttribute('aria-invalid', 'true');
	await expect(page.getByLabel('Password')).toHaveAccessibleDescription(
		'Wrong email address or password.'
	);
	// Gone with the first change, from both fields.
	await page.getByLabel('Password').press('x');
	await expect(page.getByRole('alert')).toHaveCount(0);
	await expect(page.locator('[aria-invalid]')).toHaveCount(0);

	await logIn(page);
	await expect(page).toHaveURL('/manage');
	adminSession = await page.context().cookies();
});

test('offers the login action while logged out, and the account and management once logged in', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'Log in' }).click();
	await expect(page).toHaveURL('/login');

	await logIn(page);
	await page.goto('/');
	await expect(page.getByRole('button', { name: EMAIL })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Log in' })).toHaveCount(0);
	await page.getByRole('button', { name: EMAIL }).click();
	await page.getByRole('link', { name: 'Account' }).click();
	await expect(page).toHaveURL('/account');
	await area(page, 'API keys').click();
	await expect(page).toHaveURL('/account/api-keys');
	await area(page, 'Management').click();
	await expect(page).toHaveURL('/manage');

	await page.goto('/');
	await logOut(page);
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
});

/** Logs in at the mock identity provider, which takes any user and claims. */
async function logInThrough(page: Page, provider: string, user: string, claims: object) {
	await page
		.getByRole('button', {
			name: new RegExp(`^(Log in|Continue) with ${provider}$`)
		})
		.click();
	await page.locator('input[name="username"]').fill(user);
	await page.locator('textarea[name="claims"]').fill(JSON.stringify(claims));
	await page.getByRole('button', { name: 'Sign-in' }).click();
}

/** Comes back from the mock as after a cancel there, which it offers no button for. */
async function cancelAtProvider(page: Page) {
	await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:4580\/gitlab\/authorize/);
	const authorize = new URL(page.url()).searchParams;
	const cancelled = new URL(authorize.get('redirect_uri')!);
	cancelled.search = new URLSearchParams({
		error: 'access_denied',
		state: authorize.get('state')!
	}).toString();
	await page.evaluate((url) => (location.href = url), cancelled.href);
}

test('logs in through an identity provider, creating an account only where it may', async ({
	page
}) => {
	await page.goto('/account');
	await expect(page).toHaveURL('/login?next=%2Faccount');
	await expect(page.getByText('No account yet? Ask an admin for an invitation')).toContainText(
		'If your address is allowed here, your first login with GitLab can create the account too.'
	);
	await logInThrough(page, 'GitLab', 'ada', { email: 'ada@e2e.example', email_verified: true });
	await expect(page).toHaveURL('/account');
	await expect(page.getByRole('button', { name: 'ada@e2e.example' })).toBeVisible();
	await logOut(page);

	// The same identity is the same account, whatever address the provider reports by now. It has
	// no role: it lands on the start page, like every user without one.
	await logInThrough(page, 'GitLab', 'ada', {
		email: 'lovelace@e2e.example',
		email_verified: true
	});
	await expect(page).toHaveURL('/');
	await expect(page.getByRole('button', { name: 'ada@e2e.example' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Management' })).toHaveCount(0);
	await logOut(page);

	// Only a verified address in an allowed domain learns that it has an account here.
	await logInThrough(page, 'GitLab', 'mallory', { email: EMAIL, email_verified: true });
	await expect(page.getByRole('alert')).toHaveText(
		'GitLab (admin@example.com): No account can be created for this address. If you have an account here already, log in and link the provider under Account; otherwise ask an admin for an invitation.'
	);
	await logInThrough(page, 'GitLab', 'mallory', { email: 'ada@e2e.example', email_verified: true });
	await expect(page.getByRole('alert')).toHaveText(
		'GitLab (ada@e2e.example): An account with this email address exists already. Log in the way you usually do, then link the provider under Account. If you have no other way to log in, set a password.'
	);
	await expect(page.getByLabel('Email address')).toHaveValue('ada@e2e.example');
	await logInThrough(page, 'GitLab', 'eve', { email: 'eve@e2e.example', email_verified: false });
	await expect(page.getByRole('alert')).toHaveText(
		'GitLab (eve@e2e.example): No account can be created for this address. If you have an account here already, log in and link the provider under Account; otherwise ask an admin for an invitation.'
	);
	await logInThrough(page, 'Microsoft', 'grace', {
		email: 'grace@e2e.example',
		email_verified: true
	});
	await expect(page.getByRole('alert')).toHaveText(
		'Microsoft (grace@e2e.example): Your account at the identity provider may not log in here. Ask an admin which accounts may.'
	);
	// Still logged out: no user menu in the header.
	await expect(page.getByRole('banner').getByRole('button')).toHaveCount(0);
});

test('creates a source and never shows its token', async ({ page }) => {
	await asAdmin(page);
	await openSources(page);
	await page.getByRole('link', { name: 'New source' }).click();
	const next = page.getByRole('button', { name: 'Next' });
	const create = page.getByRole('button', { name: 'Create source' });
	// Refused at the first field: it has the focus, its message is in view.
	await page.getByLabel('Git URL').fill('git@localhost:auth.git');
	await next.click();
	await expect(page.getByLabel('Git URL')).toBeFocused();
	await expect(page.getByLabel('Git URL')).toHaveAccessibleDescription(/starts with https:/);
	await expect(page.getByRole('alert')).toBeInViewport();
	await page.getByLabel('Git URL').fill(GIT_URL);
	await page.getByLabel('Username').fill('deploy');
	await page.getByLabel('Access token').fill(TOKEN);
	// The repository has no `docs/` yet: the path field says why it goes no further.
	await page.getByLabel('Path in the repository').fill('docs');
	// The check answers in place: a reload would drop this mark.
	await page.evaluate(() => Object.assign(window, { notReloaded: true }));
	await next.click();
	await expect(page.getByRole('alert')).toHaveText('The path docs does not exist on branch main.');
	await expect(page.getByLabel('Path in the repository')).toHaveAttribute('aria-invalid', 'true');
	pushCommit('docs', () => {
		mkdirSync(join(WORK, 'docs'));
		writeFileSync(join(WORK, 'docs', 'index.md'), '# Auth\n');
	});
	await next.click();
	await expect(page.getByText('Connection works. 1 page found.')).toBeVisible();
	expect(await page.evaluate(() => 'notReloaded' in window)).toBe(true);
	expect(await page.content()).not.toContain(TOKEN);

	const name = page.getByLabel('Name', { exact: true });
	await expect(name).toBeFocused();
	await expect(name).toHaveValue('Auth');
	await name.fill('');
	await create.click();
	await expect(name).toBeFocused();
	await expect(page.getByRole('alert')).toHaveText('Enter a name.');
	// Typed key by key: the slug next to the field follows every keystroke.
	await name.pressSequentially('Auth Service');
	await expect(notice(page).filter({ hasText: 'Slug' })).toHaveText('Slug: auth-service');
	await page.getByLabel('Short description').fill('Login and billing');
	// One step back and forth again loses nothing.
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page.getByLabel('Git URL')).toBeFocused();
	await next.click();
	await expect(name).toHaveValue('Auth Service');
	await create.click();

	const row = page.getByRole('row', { name: /Auth Service/ });
	await expect(row).toBeVisible();
	// The panel shows what was created: it has the focus, and says so.
	await expect(page.getByRole('heading', { name: 'Auth Service' })).toBeFocused();
	await expect(page.locator('[data-message="panel"]')).toContainText('Auth Service');
	await expect(syncing(page)).toHaveCount(0, { timeout: 15_000 });
	// A page opens in the panel and leads back to the list of pages.
	await sourceTab(page, 'Pages');
	const filter = page.getByRole('searchbox', { name: 'Filter pages' });
	await filter.fill('index');
	await page.getByRole('link', { name: 'index.md' }).press('Enter');
	await expect(page.getByRole('heading', { name: 'Preview of index.md' })).toBeFocused();
	// One step back closes the panel, one forward opens it as it was left.
	await page.goBack();
	await expect(page.getByRole('heading', { name: 'Preview of index.md' })).toBeHidden();
	await page.goForward();
	await page.getByRole('link', { name: 'Back to all pages' }).press('Enter');
	await expect(page.getByRole('link', { name: 'index.md' })).toBeFocused();
	await expect(filter).toHaveValue('index');
	await sourceTab(page, 'Edit');
	for (const section of ['Repository', 'Access', 'Name and description']) {
		await openSection(page, section);
	}
	await expect(page.getByLabel('Short description')).toHaveValue('Login and billing');
	await expect(page.getByLabel('Git URL')).toHaveValue(GIT_URL);
	await expect(page.getByLabel('Access token')).toHaveValue('');
	await expect(page.getByText('stored; leave empty to keep it')).toBeVisible();
	expect(await page.content()).not.toContain(TOKEN);

	// Nothing to correct: it opens on its status.
	await openSources(page);
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	await expect(page).toHaveURL(/\/manage\/sources\/\d+$/);
	await expect(
		page.getByRole('navigation', { name: 'Source' }).getByRole('link').first()
	).toHaveAttribute('aria-current', 'page');
});

test('syncs a source now and shows why it failed', async ({ page }) => {
	// The repository loses the directory after the source was saved.
	pushCommit('remove docs', () => rmSync(join(WORK, 'docs'), { recursive: true }));
	await asAdmin(page);
	await openSources(page);
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	// The sync saving started may still run: "Sync now" would join it, and it read the old commit.
	await expect(page.getByRole('heading', { name: 'Auth Service' })).toBeVisible();
	await expect(syncing(page)).toHaveCount(0, { timeout: 15_000 });
	// The list follows the sync too, also of a source whose page was opened after it ended.
	const row = page.getByRole('row', { name: /Auth Service/ });
	await expect(row).not.toContainText('syncing', { timeout: 15_000 });

	const syncNow = page.getByRole('button', { name: 'Sync now' });
	await syncNow.press('Enter');

	// Locked until the sync ends, and still in the hands of the keyboard.
	await expect(syncing(page)).toBeVisible();
	await expect(syncNow).toBeFocused();
	await expect(syncNow).toHaveAttribute('aria-disabled', 'true');
	// The sync runs after the answer; the page refreshes by itself until its outcome shows, also
	// on another sub page.
	await sourceTab(page, 'History');
	await expect(message(page)).toContainText('Sync of Auth Service failed.', { timeout: 15_000 });
	await expect(syncing(page)).toHaveCount(0);
	await sourceTab(page, 'Status');
	await expect(page.getByRole('alert')).toContainText('source path "docs" does not exist');
	expect(await page.content()).not.toContain(TOKEN);

	await page.getByRole('button', { name: 'Pause' }).click();
	await expect(message(page)).toContainText('Automatic sync of Auth Service is paused.');
	// The settings were in the page before the pause: saving them does not end it.
	await sourceTab(page, 'Edit');
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(message(page)).toContainText('Source Auth Service saved.');
	await sourceTab(page, 'Status');
	await expect(page.getByRole('alert')).toContainText('Only "Sync now" syncs this source.');
	await page.getByRole('button', { name: 'Resume' }).click();
	await expect(message(page)).toContainText('Automatic sync of Auth Service has resumed.');
	// Neither was a change to the settings that closing would ask about.
	await page.keyboard.press('Escape');
	await expect(page).toHaveURL('/manage/sources');

	// The menu of its row does the same without opening it, and keeps the focus.
	await expect(row).not.toContainText('syncing', { timeout: 15_000 });
	const actions = page.getByRole('button', { name: 'Actions for Auth Service' });
	const choose = async (name: string) => {
		await actions.press('Enter');
		await page.getByRole('button', { name }).press('Enter');
	};
	await choose('Sync now');
	await expect(message(page)).toContainText('Sync of Auth Service failed.', { timeout: 15_000 });
	await expect(actions).toBeFocused();
	await choose('Pause');
	await expect(message(page)).toContainText('Automatic sync of Auth Service is paused.');
	await choose('Resume');
	await expect(message(page)).toContainText('Automatic sync of Auth Service has resumed.');
	await expect(actions).toBeFocused();
	await expect(page).toHaveURL('/manage/sources');

	// The number beside "Sources" leads to what it counts, the entry to every source.
	const failing = sidebar(page).getByRole('link', { name: '1 source with a sync error' });
	await failing.click();
	await expect(page).toHaveURL('/manage/sources?status=error');
	const entry = sidebar(page).getByRole('link', { name: 'Sources', exact: true });
	await expect(entry).toHaveAttribute('aria-current', 'page');
	await expect(failing).not.toHaveAttribute('aria-current');
	await entry.click();
	await expect(page).toHaveURL('/manage/sources');

	await page.goto('/manage');
	const attention = page.getByRole('listitem').filter({ hasText: 'auth-service' });
	await expect(attention).toContainText('The path does not exist in the repository.');
	await expect(attention).toContainText('source path "docs" does not exist');
	await attention.getByRole('link', { name: 'Correct the path: Auth Service' }).click();
	// The link means this field: its section is open and typing can start.
	await expect(page.getByLabel('Path in the repository')).toBeFocused();
	await expect(page.getByLabel('Path in the repository')).toBeInViewport();
	await expect(page.getByRole('heading', { name: 'Auth Service' })).toBeVisible();
	// The list behind it holds what is left to do.
	await expect(page).toHaveURL(/\/settings\?status=error#path$/);
});

test('opens a source beside the list, which keeps its place, and asks before changes are lost', async ({
	page
}) => {
	await asAdmin(page);
	await page.goto('/manage/sources?search=auth', { waitUntil: 'networkidle' });
	const panel = page.getByRole('region', { name: 'Auth Service' });
	const row = page.getByRole('table').getByRole('link', { name: 'Auth Service', exact: true });
	const question = page.getByRole('dialog', { name: 'Discard the changes?' });

	// The whole row opens the source, not its name alone: forced, as the link lies over the cell.
	await expect(row).not.toHaveAttribute('aria-current');
	await page
		.getByRole('row', { name: /Auth Service/ })
		.getByRole('cell')
		.first()
		.click({ force: true });
	await expect(panel).toBeVisible();
	await expect(row).toHaveAttribute('aria-current', 'true');
	await expect(page).toHaveURL(/\/manage\/sources\/\d+\/settings\?search=auth$/);
	// Another tab takes the place of the first: one step back closes.
	await sourceTab(page, 'History');
	await page.goBack();
	await expect(page).toHaveURL('/manage/sources?search=auth');
	await expect(panel).toBeHidden();
	await expect(row).toBeFocused();

	await row.press('Enter');
	await expect(page).toHaveURL(/\/manage\/sources\/\d+\/settings\?search=auth$/);
	await openSection(page, 'Name and description');
	const description = page.getByLabel('Short description');
	await description.fill('Not saved yet');
	// Without an answer the form stays as it is, and the button at hand for the next try.
	const save = page.getByRole('button', { name: 'Save', exact: true });
	await page.route('**/*?/save', (route) => route.abort());
	await save.press('Enter');
	await expect(message(page)).toContainText('The server did not answer');
	await expect(description).toHaveValue('Not saved yet');
	await expect(save).toBeFocused();
	await page.unroute('**/*?/save');
	await sourceTab(page, 'Status');
	await sourceTab(page, 'Edit');
	await expect(description).toHaveValue('Not saved yet');

	for (const leave of [
		() => page.keyboard.press('Escape'),
		() => page.goBack(),
		() => sidebar(page).getByRole('link', { name: 'Users' }).click()
	]) {
		await leave();
		await expect(question).toBeVisible();
		await question.getByRole('button', { name: 'Cancel' }).click();
		await expect(description).toHaveValue('Not saved yet');
	}
	await page.keyboard.press('Escape');
	await question.getByRole('button', { name: 'Discard changes' }).click();
	await expect(page).toHaveURL('/manage/sources?search=auth');
	await expect(row).toBeFocused();
});

test('filters the list of sources, and shows no filter that is not applied', async ({ page }) => {
	await asAdmin(page);
	await page.goto('/manage/sources', { waitUntil: 'networkidle' });
	const field = page.getByRole('searchbox');
	const source = page.getByRole('link', { name: 'Auth Service', exact: true });
	const clear = page.getByRole('button', { name: 'Clear filters' });
	await expect(clear).toHaveCount(0);

	await field.fill('zzz');
	await expect(page.getByText('Nothing matches the filters.')).toBeVisible();
	await clear.click();
	await expect(source).toBeVisible();
	await expect(page).toHaveURL('/manage/sources');
	await expect(field).toHaveValue('');
	await expect(field).toBeFocused();

	await field.fill('zzz');
	await expect(source).toHaveCount(0);
	await openSources(page);
	await expect(source).toBeVisible();
	await expect(field).toHaveValue('');
});

test('gathers the filters of the sources behind a button', async ({ page }) => {
	await asAdmin(page);
	await page.goto('/manage/sources', { waitUntil: 'networkidle' });
	const button = page.getByRole('button', { name: /^Filter( \(\d\))?$/ });
	const status = page.getByLabel('Status', { exact: true });
	const source = page.getByRole('link', { name: 'Auth Service', exact: true });
	const panel = page.locator('[data-panel]');

	await source.click();
	await expect(panel).toBeVisible();

	await button.click();
	await page.getByLabel('Visibility', { exact: true }).selectOption('internal');
	await page.getByLabel('Duplicates', { exact: true }).selectOption('no');
	await expect(page).toHaveURL(/settings\?visibility=internal&overlaps=no$/);
	await expect(button).toHaveText('Filter (2)');
	await expect(page.getByText('Visibility: internal · Duplicates: No')).toBeVisible();

	// One key press closes what lies on top only.
	await expect(status).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(status).toBeHidden();
	await expect(button).toBeFocused();
	await expect(panel).toBeVisible();
	await button.click();
	await page.getByRole('heading', { name: 'Sources', exact: true }).click();
	await expect(status).toBeHidden();
	await expect(button).toBeFocused();

	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();
	await page.getByRole('button', { name: 'Clear filters' }).click();
	await expect(page).toHaveURL('/manage/sources');
	await expect(button).toHaveText('Filter');
});

test('marks the open source far down the list and closes its panel', async ({ page }) => {
	const db = new DatabaseSync(join(process.env.E2E_DIR!, 'grimoire.db'));
	const add = db.prepare(`INSERT INTO sources (slug, name, git_url, branch, path, paused)
		VALUES (?, ?, 'https://github.com/acme/many.git', 'main', ?, 1)`);
	for (let index = 10; index < 30; index++) add.run(`many-${index}`, `Many ${index}`, `${index}`);
	try {
		await asAdmin(page);
		await page.goto('/manage/sources', { waitUntil: 'networkidle' });
		const panel = page.locator('[data-panel]');
		const row = page.getByRole('link', { name: 'Many 16', exact: true });
		const other = page.getByRole('link', { name: 'Many 12', exact: true });

		for (const link of [row, other]) {
			await link.click();
			await expect(link).toHaveAttribute('aria-current', 'true');
		}
		await page.keyboard.press('Escape');
		await expect(panel).toBeHidden();
	} finally {
		db.exec("DELETE FROM sources WHERE slug LIKE 'many-%'");
		db.close();
	}
});

test('opens a source with the filter chosen just before, its list still loading', async ({
	page
}) => {
	await asAdmin(page);
	await page.goto('/manage/sources', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Filter', exact: true }).click();
	let answer = () => {};
	const answered = new Promise<void>((resolve) => (answer = resolve));
	await page.route('**/__data.json*', async (route) => {
		await answered;
		await route.continue();
	});
	await page.getByLabel('Visibility', { exact: true }).selectOption('internal');
	await page.keyboard.press('Escape');
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	answer();
	await expect(page).toHaveURL(/\/manage\/sources\/\d+\/settings\?visibility=internal$/);
	await expect(page.getByText('Visibility: internal')).toBeVisible();
});

test('opens a source that fails to sync where it is corrected, and changes its slug once it is free', async ({
	page
}) => {
	await asAdmin(page);
	await openSources(page);
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	const failure = page.getByRole('alert').filter({ hasText: 'The sync fails.' });
	await expect(failure).toContainText('source path "docs" does not exist');
	await expect(failure).toBeInViewport();
	await expect(page.getByLabel('Path in the repository')).toBeInViewport();
	const save = page.getByRole('button', { name: 'Save', exact: true });
	await expect(save).toBeInViewport();
	// Saving works, whatever becomes of the sync it starts, and the focus stays where it was.
	const path = page.getByLabel('Path in the repository');
	await path.press('Enter');
	await expect(message(page)).toContainText('Auth Service is saved, but its sync fails.', {
		timeout: 15_000
	});
	await expect(path).toBeFocused();
	await page.keyboard.press('Escape');

	const changeSlug = async (to: string) => {
		await page.getByRole('button', { name: 'Actions for Auth Service' }).click();
		await page.getByRole('button', { name: 'Change the slug of Auth Service' }).click();
		await page.getByLabel('New slug').fill(to);
		await page.getByRole('button', { name: 'Continue' }).click();
	};
	const dialog = page.getByRole('dialog');
	await changeSlug('auth-service');
	await expect(dialog.getByRole('alert')).toHaveText('That is the current slug.');
	await expect(dialog.getByLabel('Type auth-service to confirm')).toHaveCount(0);
	// The dialog says it too when no answer comes.
	await page.route('**/*?/checkSlug', (route) => route.abort());
	await dialog.getByRole('button', { name: 'Continue' }).click();
	await expect(dialog.getByRole('alert')).toContainText('The server did not answer');
	await page.unroute('**/*?/checkSlug');
	await dialog.getByRole('button', { name: 'Cancel' }).click();
	for (const [from, to] of [
		['auth-service', 'login'],
		['login', 'auth-service']
	]) {
		await changeSlug(to);
		await dialog.getByLabel(`Type ${from} to confirm`).fill(from);
		await dialog.getByRole('button', { name: 'Change the slug' }).click();
		await expect(message(page)).toContainText('Slug changed.');
		await expect(dialog).toBeHidden();
	}
	await expect(page).toHaveURL('/manage/sources');
});

test('keeps a tested token that is not saved yet when syncing now', async ({ page }) => {
	const rotated = 'glpat-rotated-e2e-token';
	await asAdmin(page);
	await openSources(page);
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	await openSection(page, 'Access');
	await page.getByLabel('Access token').fill(rotated);
	await page.getByRole('button', { name: 'Test connection' }).click();
	// The token is accepted: only the path the repository lost is refused.
	await expect(
		page.getByRole('alert').filter({ hasText: 'The path docs does not exist on branch main.' })
	).toBeVisible();

	await page.getByRole('button', { name: 'Sync now' }).click();

	await expect(syncing(page)).toBeVisible();
	await expect(syncing(page)).toHaveCount(0, { timeout: 15_000 });
	await expect(page.getByLabel('Access token (entered; leave empty to keep it)')).toBeVisible();
	expect(await page.content()).not.toContain(rotated);
});

// The export of the next test, imported on the second instance after it.
let exportPath = '';
const EXPORT_PASSPHRASE = 'harbour lantern seventeen';

test('exports the instance, the stored token readable only with the passphrase', async ({
	page
}) => {
	const passphrase = EXPORT_PASSPHRASE;
	await asAdmin(page);
	await page.goto('/manage/settings');
	const operator = page.getByRole('region', { name: 'Set by the operator' });
	await expect(operator).toContainText('SYNC_SCHEDULE');
	await expect(operator).toContainText('Next runs');
	await expect(operator).toContainText('GitLab');
	await page.getByLabel('Current password').fill(PASSWORD);
	await page.getByLabel('Passphrase (at least 12 characters)').fill(passphrase);
	await page.getByLabel('Passphrase again').fill(`${passphrase}!`);
	await page.getByRole('button', { name: 'Download export' }).click();
	await expect(page.getByRole('alert')).toHaveText('The two passphrases differ.');

	await page.getByLabel('Current password').fill(PASSWORD);
	await page.getByLabel('Passphrase (at least 12 characters)').fill(passphrase);
	await page.getByLabel('Passphrase again').fill(passphrase);
	const downloading = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Download export' }).click();
	const download = await downloading;

	expect(download.suggestedFilename()).toMatch(/^grimoire-\d{4}-\d{2}-\d{2}\.grimoire-export$/);
	// Saved apart: Playwright deletes a download with the test that made it.
	exportPath = join(process.env.E2E_DIR!, download.suggestedFilename());
	await download.saveAs(exportPath);
	const file = readFileSync(exportPath);
	expect(file.toString('latin1')).not.toContain(TOKEN);
	const result = await readExport(file, passphrase);
	if (!('db' in result)) throw new Error(result.error);
	expect(result.db.prepare('SELECT slug, encrypted_token FROM sources').all()).toEqual([
		{ slug: 'auth-service', encrypted_token: TOKEN }
	]);
});

// The second instance runs with another encryption key: the token must arrive readable there.
test('imports the export on the setup page of an empty instance with another key', async ({
	page
}) => {
	const other = 'http://localhost:4174';
	await page.goto(`${other}/manage`);
	await expect(page).toHaveURL(`${other}/setup`);
	const importing = page.locator('form', { has: page.getByRole('button', { name: 'Import' }) });
	await importing.getByLabel('Setup token').fill(setupToken('import-server.log'));
	await importing.getByLabel('Export file').setInputFiles(exportPath);
	await importing.getByLabel('Passphrase of the export').fill('harbour lantern eighteen');
	await importing.getByRole('button', { name: 'Import' }).click();
	await expect(page.getByRole('alert')).toHaveText(
		'The passphrase is wrong, or the file was changed or cut short since it was exported.'
	);
	await expect(importing.getByLabel('Passphrase of the export')).toHaveAttribute(
		'aria-invalid',
		'true'
	);
	// The browser dropped the file as well: it comes first, and says so.
	await expect(importing.getByLabel('Export file')).toBeFocused();
	await expect(importing.getByLabel('Export file')).toHaveAccessibleDescription(
		/The passphrase is wrong, .* Choose the file and enter the passphrase again\. The page keeps neither\./
	);

	await expect(importing.getByLabel('Setup token')).toHaveValue(setupToken('import-server.log'));
	await importing.getByLabel('Export file').setInputFiles(exportPath);
	await importing.getByLabel('Passphrase of the export').fill(EXPORT_PASSPHRASE);
	await importing.getByRole('button', { name: 'Import' }).click();
	await expect(page).toHaveURL(`${other}/login?imported`);
	await expect(notice(page)).toContainText('The export is imported.');

	await page.getByLabel('Email address').fill(EMAIL);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Log in', exact: true }).click();
	await expect(page).toHaveURL(`${other}/manage`);
	await sidebar(page)
		.getByRole('link', { name: /^Sources/ })
		.click();
	// The overview links the source too, to another tab.
	await expect(page).toHaveURL(`${other}/manage/sources`);
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	await sourceTab(page, 'Edit');
	await openSection(page, 'Access');
	await expect(page.getByText('stored; leave empty to keep it')).toBeVisible();
	// The stored token decrypts under this instance's key: the connection test sends it, and only
	// the path the repository lost is refused.
	await page.getByRole('button', { name: 'Test connection' }).click();
	await expect(
		page.getByRole('alert').filter({ hasText: 'The path docs does not exist on branch main.' })
	).toBeVisible();
	expect((await page.request.get(`${other}/setup`)).status()).toBe(404);
});

test('lists an internal source on the start page to a visitor, without its settings', async ({
	page
}) => {
	await page.goto('/');
	const row = page.getByRole('row', { name: /Auth Service/ });
	await expect(row).toContainText('Login and billing');
	await expect(row.getByRole('link')).toHaveCount(0);
	// Synced once without success: neither that nor its settings are for a visitor.
	await expect(row).not.toContainText('Error');
	const html = await page.content();
	for (const detail of [GIT_HOST, 'does not exist', TOKEN]) {
		expect(html).not.toContain(detail);
	}
	// The Git username; as a whole word, since the placeholder says "deployment".
	expect(html).not.toMatch(/\bdeploy\b/);
});

test('links the documentation of a source only once its URL is set', async ({ page }) => {
	const docsUrl = 'https://docs.e2e.example/auth/';
	await asAdmin(page);
	await openSources(page);
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	await expect(page.getByRole('link', { name: 'Documentation', exact: true })).toHaveCount(0);

	await openSection(page, 'Name and description');
	await page.getByLabel('Documentation site').fill(docsUrl);
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByText('Source Auth Service saved.')).toBeVisible();
	// The link stands aside while the source syncs, and saving started one.
	await expect(syncing(page)).toHaveCount(0, { timeout: 15_000 });

	await expect(page.getByRole('link', { name: 'Documentation', exact: true })).toHaveAttribute(
		'href',
		docsUrl
	);

	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Auth Service' })).toHaveAttribute('href', docsUrl);
	await page.context().clearCookies();
	await page.goto('/');
	expect(await page.content()).not.toContain('docs.e2e.example');
});

const OPEN_DOCS = `INSERT INTO sources (slug, name, git_url, branch, path, visibility, paused)
	VALUES ('open-docs', 'Open Docs', 'https://github.com/acme/open.git', 'main', '', 'public', 1);
	INSERT INTO pages (source_id, file, title, content)
	SELECT id, 'index.md', 'Open', 'Open' FROM sources WHERE slug = 'open-docs'`;

test('answers a visitor from the public sources and leads through the login back to the question', async ({
	page
}) => {
	const db = new DatabaseSync(join(process.env.E2E_DIR!, 'grimoire.db'));
	db.exec(OPEN_DOCS);
	try {
		// Before the first question: the search keeps in mind which snippets a source has.
		db.exec(`INSERT INTO snippets (page_id, position, anchor, title_path, content, tokens)
			SELECT pages.id, value, 'helm-' || value, '["Helm ' || value || '"]', 'A helm chart', 9
			FROM pages, json_each('[1, 2, 3]') WHERE title = 'Open';
			INSERT INTO snippets_fts (rowid, title_path, text, code)
			SELECT id, title_path, content, '' FROM snippets WHERE content = 'A helm chart'`);
		await page.addInitScript(() => {
			const log: string[] = ((window as never as { focusLog: string[] }).focusLog = []);
			const name = (node: unknown) =>
				node instanceof Element
					? `${node.tagName}${node.id ? `#${node.id}` : ''} "${node.textContent?.trim().slice(0, 18)}"`
					: String(node);
			const note = (text: string) => {
				log.push(
					`${performance.now().toFixed(1)} ${text} | active ${name(document.activeElement)}`
				);
			};
			const stack = () =>
				new Error().stack
					?.split('\n')
					.slice(3, 7)
					.map((line) => line.trim().replace(/https?:\/\/[^/]+/, ''))
					.join(' < ');
			note(`document ${location.href} ${document.visibilityState} focus=${document.hasFocus()}`);
			for (const type of ['popstate', 'hashchange', 'pageshow', 'load', 'blur', 'focus'])
				addEventListener(type, (event) => {
					if (event.target === window || event.target === document)
						note(`${type} ${location.search}${location.hash} ${JSON.stringify(history.state)}`);
				});
			for (const type of ['focusin', 'focusout'])
				document.addEventListener(type, (event) => note(`${type} ${name(event.target)}`), true);
			for (const method of ['focus', 'blur'] as const) {
				const original = HTMLElement.prototype[method];
				HTMLElement.prototype[method] = function (...args: never[]) {
					note(`call ${method} on ${name(this)} at ${stack()}`);
					return original.apply(this, args);
				};
			}
			for (const method of ['pushState', 'replaceState'] as const) {
				const original = history[method].bind(history);
				history[method] = (...args) => {
					note(`${method} ${args[2]} ${JSON.stringify(args[0])}`);
					return original(...args);
				};
			}
		});
		const report = async (step: string) =>
			console.log(
				`FOCUSLOG ${step} ${page.url()}\n` +
					(await page.evaluate(() =>
						(window as never as { focusLog: string[] }).focusLog.join('\n')
					))
			);
		await page.setViewportSize({ width: 1024, height: 700 });
		await page.goto('/', { waitUntil: 'networkidle' });
		const ask = page.getByRole('searchbox', { name: 'Question to the documentation' });
		await ask.fill('kubernetes');
		await ask.press('Enter');
		await expect(page).toHaveURL('/?q=kubernetes');
		await expect(page).toHaveTitle('kubernetes – grimoire');
		await expect(page.getByRole('heading', { name: 'Nothing found' })).toBeInViewport();
		await expect(page.getByText('No internal source was searched.')).toBeInViewport();
		await expect(ask).toHaveValue('kubernetes');

		// An answer with many hits begins with a link to each, which the address keeps.
		await ask.fill('helm');
		await ask.press('Enter');
		await page
			.getByRole('navigation', { name: 'Hits in this answer' })
			.getByRole('link', { name: 'Helm 2' })
			.press('Enter');
		await expect(page).toHaveURL('/?q=helm#open-docs%2Findex%23helm-2');
		const hit = page.getByRole('heading', { name: 'Helm 2' });
		await expect(hit).toBeFocused();
		await report('before the reload');
		await page.reload({ waitUntil: 'networkidle' });
		await expect(hit).toBeFocused();
		await report('before going back');
		await page.goBack();
		await expect(page).toHaveURL('/?q=helm');
		await page.waitForTimeout(1500);
		await report('after going back');
		await expect(page.getByRole('heading', { name: 'Answer: 3 hits' })).toBeFocused();
		await page.goBack();
		await expect(page).toHaveURL('/?q=kubernetes');

		await expect(page.getByRole('link', { name: 'Log in', exact: true })).toHaveAttribute(
			'href',
			'/login?next=%2F%3Fq%3Dkubernetes'
		);
		await page.getByRole('link', { name: 'Log in and search all' }).click();
		await page.getByLabel('Email address').fill(EMAIL);
		await page.getByLabel('Password').fill(PASSWORD);
		await page.getByRole('button', { name: 'Log in', exact: true }).click();
		await expect(page).toHaveURL('/?q=kubernetes');
		await expect(page.getByText('No internal source was searched.')).toHaveCount(0);
		await page.getByRole('link', { name: 'Show all sources' }).click();
		await expect(page.getByRole('link', { name: 'Open Docs' })).toHaveAttribute(
			'href',
			'https://github.com/acme/open'
		);
	} finally {
		db.exec("DELETE FROM sources WHERE slug = 'open-docs'");
		db.close();
	}
});

test('keeps the question and its answer together, however slow or broken the server is', async ({
	page
}) => {
	const db = new DatabaseSync(join(process.env.E2E_DIR!, 'grimoire.db'));
	db.exec(OPEN_DOCS);
	try {
		await page.setViewportSize({ width: 1024, height: 700 });
		await page.goto('/', { waitUntil: 'networkidle' });
		const ask = page.getByRole('searchbox', { name: 'Question to the documentation' });
		const submit = page.getByRole('button', { name: 'Search', exact: true });
		const answer = page.getByRole('heading', { name: 'Nothing found' });

		await ask.fill('kubernetes');
		await ask.press('Enter');
		await expect(answer).toBeFocused();

		const failure = page.getByRole('search').getByText('The server did not answer');
		// While another question runs or after it failed, the page says whose answer stands beside it.
		const older = page.getByText('This is still the answer to "kubernetes".');
		let fail = () => {};
		const failing = new Promise<void>((resolve) => (fail = resolve));
		await page.route('**/__data.json*', async (route) => {
			await failing;
			await route.abort();
		});
		await ask.fill('terraform');
		await ask.press('Enter');
		await expect(older).toBeVisible();
		fail();
		await expect(failure).toBeVisible();
		await expect(older).toBeVisible();
		await page.unroute('**/__data.json*');
		await ask.press('Enter');
		await expect(page).toHaveURL('/?q=terraform');
		await expect(older).toHaveCount(0);
		await expect(failure).toHaveCount(0);
		await page.goBack();
		await expect(page).toHaveURL('/?q=kubernetes');
		// Going back ends by putting its question into the field.
		await expect(ask).toHaveValue('kubernetes');
		await ask.fill('terraform');
		await ask.press('Enter');
		await expect(page).toHaveURL('/?q=terraform');
		await page.goBack();
		await expect(page).toHaveURL('/?q=kubernetes');
		await expect(ask).toHaveValue('kubernetes');

		// Beside a long answer, the end of the question's column stays in view.
		await page.addStyleTag({ content: '.found { min-height: 3000px; }' });
		await page.mouse.wheel(0, 1200);
		await expect(page.getByRole('link', { name: 'Connecting agents' })).toBeInViewport({
			ratio: 1
		});

		await page.route('**/__data.json*', (route) => route.abort());
		await ask.fill('terraform');
		await ask.press('Enter');
		await expect(failure).toBeVisible();
		await page.unroute('**/__data.json*');
		await page.getByRole('link', { name: 'Show all sources' }).click();
		await expect(page.getByRole('heading', { name: 'Sources' })).toBeFocused();
		await expect(failure).toHaveCount(0);
		await expect(ask).toHaveValue('');

		// Refused twice: the second time nothing is loaded anew.
		for (let time = 0; time < 2; time++) {
			await submit.click();
			await expect(ask).toHaveAccessibleDescription('Enter a question or a few words.');
			await expect(ask).toBeFocused();
			await ask.fill('helm');
			await expect(ask).not.toHaveAttribute('aria-invalid');
			await ask.fill('');
		}

		await page.route('**/__data.json*', (route) => route.abort());
		await ask.fill('helm');
		await submit.click();
		await expect(failure).toBeVisible();
		await expect(page).toHaveURL('/?q=');
		await expect(ask).toHaveValue('helm');
		await page.unroute('**/__data.json*');

		let requests = 0;
		let respond = () => {};
		const held = new Promise<void>((resolve) => (respond = resolve));
		await page.route('**/__data.json*', async (route) => {
			requests++;
			await held;
			await route.continue();
		});
		await submit.click();
		await expect(submit).toHaveAttribute('aria-busy', 'true');
		await submit.click();
		await ask.fill('helm charts');
		respond();
		await expect(page).toHaveURL('/?q=helm');
		await expect(answer).toBeFocused();
		await expect(submit).toHaveAttribute('aria-busy', 'false');
		await expect(ask).toHaveValue('helm charts');
		expect(requests).toBe(1);
	} finally {
		db.exec("DELETE FROM sources WHERE slug = 'open-docs'");
		db.close();
	}
});

test('shows how to connect Claude Code to this instance', async ({ page }) => {
	const db = new DatabaseSync(join(process.env.E2E_DIR!, 'grimoire.db'));
	const publish = (visibility: string) =>
		db.prepare("UPDATE sources SET visibility = ? WHERE slug = 'auth-service'").run(visibility);
	try {
		// Nothing public to search: there is nothing an agent could do without a login either.
		await page.goto('/');
		await expect(page.getByText('No source is public')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Your agent can do this too' })).toHaveCount(0);

		publish('public');
		await page.goto('/');
		// The server derives the origin from `x-forwarded-proto`, as it would behind a proxy. A visitor
		// has no key: the command connects without one.
		await expect(page.locator('pre')).toHaveText(
			'claude mcp add --transport http --scope user grimoire http://localhost:4173/mcp'
		);
	} finally {
		publish('internal');
		db.close();
	}
	// Logged in, the command comes with a key filled in, from the dialog this opens.
	await asAdmin(page);
	await page.goto('/');
	await page.getByRole('link', { name: 'Create a key' }).click();
	await expect(page.getByRole('dialog', { name: 'New key' })).toBeVisible();
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Connecting agents' })).toHaveAttribute(
		'href',
		'https://elnebuloso.github.io/grimoire/agents/'
	);
	await expect(page.getByRole('link', { name: 'grimoire on GitHub' })).toHaveAttribute(
		'href',
		'https://github.com/elnebuloso/grimoire'
	);
	// `playwright.config.ts` runs the server as release 1.2.3.
	await expect(page.locator('footer')).toContainText('grimoire 1.2.3');
	await expect(page.getByRole('link', { name: '1.2.3' })).toHaveAttribute(
		'href',
		'https://github.com/elnebuloso/grimoire/releases/tag/v1.2.3'
	);
});

test('leads through the management area with one navigation that marks the current page', async ({
	page
}) => {
	await asAdmin(page);
	const navigation = page.getByRole('navigation', { name: 'Management' });
	await expect(navigation.getByRole('link', { name: 'Overview' })).toHaveAttribute(
		'aria-current',
		'page'
	);

	await navigation.getByRole('link', { name: 'Settings' }).click();
	await expect(page).toHaveURL('/manage/settings');
	await expect(navigation.getByRole('link', { name: 'Settings' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await expect(navigation.getByRole('link', { name: 'Overview' })).not.toHaveAttribute(
		'aria-current'
	);
	await navigation.getByRole('link', { name: 'All API keys' }).click();
	await expect(page).toHaveURL('/manage/api-keys');
	await navigation.getByRole('link', { name: 'Dead links' }).click();
	await expect(page).toHaveURL('/manage/dead-links');
	await expect(navigation.getByRole('link', { name: 'Dead links' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	// A source belongs to the list it is reached from.
	await openSources(page);
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	await expect(navigation.getByRole('link', { name: /^Sources/ })).toHaveAttribute(
		'aria-current',
		'true'
	);
	// Given up as a page; an address that never was one keeps both menus too.
	await page.goto('/manage/duplicates');
	await expect(page).toHaveURL('/manage/sources?overlaps=yes');
	const missing = await page.goto('/manage/no/such/page');
	expect(missing?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
	await expect(navigation).toBeVisible();
	await expect(area(page, 'Management')).toHaveAttribute('aria-current', 'true');

	// The server already marks it, so the link is right before the page hydrates.
	const html = await (await page.request.get('/manage/settings')).text();
	expect(html).toMatch(/<a [^>]*href="[^"]*settings"[^>]*aria-current="page"/);
});

/** Opens a page and checks that the server already names it and keeps it out of search indexes. */
async function expectTitle(page: Page, path: string, title: string) {
	const response = await page.goto(path);
	expect(await response!.text()).toContain(`<title>${title}</title>`);
	await expect(page).toHaveTitle(title);
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
}

// One page of each kind of title; the PageHead stories cover how titles are put together.
test('names pages in the browser tab from the first response and keeps them out of search indexes', async ({
	page
}) => {
	await expectTitle(page, '/', 'grimoire');
	await expectTitle(page, '/login', 'Log in to grimoire');
	await expectTitle(page, '/no/such/page', 'Page not found – grimoire');
	for (const icon of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png']) {
		await expect(page.locator(`link[href$="/${icon}"]`)).toHaveCount(1);
		expect((await page.request.get(`/${icon}`)).status()).toBe(200);
	}

	await asAdmin(page);
	await expectTitle(page, '/manage/settings', 'Settings – grimoire');

	await page.goto('/manage');
	await openSources(page);
	await page.getByRole('link', { name: 'Auth Service', exact: true }).click();
	await expect(page).toHaveTitle('Edit · Auth Service – grimoire');
});

test('shows the error page in the layout to a user without the role and on a finished setup', async ({
	page
}) => {
	const editor = 'editor@example.com';
	const db = new DatabaseSync(join(process.env.E2E_DIR!, 'grimoire.db'));
	await createUser(db, { email: editor, password: PASSWORD, roles: [] });
	db.close();

	const setup = await page.goto('/setup');
	expect(setup?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Already set up' })).toBeVisible();
	await expect(page).toHaveTitle('Already set up – grimoire');
	await page.getByRole('link', { name: 'Log in' }).click();
	await expect(page).toHaveURL('/login');

	await logIn(page, PASSWORD, editor);
	await expect(page).toHaveURL('/');
	const forbidden = await page.goto('/manage/settings');
	expect(forbidden?.status()).toBe(403);
	expect(forbidden?.headers()['x-robots-tag']).toBe('noindex, nofollow');
	await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
	await expect(
		page.getByText('This page is only for admins. Ask an admin for the role.')
	).toBeVisible();
	await expect(page.getByRole('link', { name: 'To your API keys' })).toHaveAttribute(
		'href',
		'/account/api-keys'
	);
	await expect(page).toHaveTitle('Access denied – grimoire');
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
	await expect(page.getByRole('button', { name: editor })).toBeVisible();
});

test('creates an API key that works for its source until it is revoked', async ({
	page,
	request
}) => {
	await asAdmin(page);
	await area(page, 'API keys').click();
	await expect(page).toHaveURL('/account/api-keys');
	await page.getByRole('button', { name: 'New key' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('textbox', { name: 'Name' }).fill('ci');
	// No source can be ticked while the key would get all of them.
	await expect(dialog.getByRole('checkbox', { name: /auth-service/ })).toBeHidden();
	await dialog.getByLabel('Only certain sources').check();
	await dialog.getByRole('button', { name: 'Create key' }).click();
	await expect(dialog.getByRole('alert')).toHaveText('Choose all sources or at least one.');
	await expect(dialog.getByLabel('Only certain sources')).toBeFocused();
	// The refusal stays while another field changes, and goes with what it is about.
	await dialog.getByRole('textbox', { name: 'Name' }).pressSequentially('x');
	await dialog.getByRole('textbox', { name: 'Name' }).press('Backspace');
	await expect(dialog.getByRole('alert')).toBeVisible();

	await dialog.getByRole('searchbox').fill('auth');
	await dialog.getByRole('checkbox', { name: /auth-service/ }).check();
	await expect(dialog.getByRole('alert')).toHaveCount(0);
	// Without an answer the dialog says so and keeps what was entered.
	await page.route('**/*?/create', (route) => route.abort());
	await dialog.getByRole('button', { name: 'Create key' }).click();
	await expect(dialog.getByRole('alert')).toContainText('The server did not answer');
	await page.unroute('**/*?/create');
	// While the request runs the key may exist already: nothing closes the dialog before it shows.
	let answer = () => {};
	const held = new Promise<void>((resolve) => (answer = resolve));
	await page.route('**/*?/create', async (route) => {
		await held;
		await route.continue();
	});
	await dialog.getByRole('button', { name: 'Create key' }).click();
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeDisabled();
	await page.keyboard.press('Escape');
	await page.mouse.click(5, 5);
	await expect(dialog).toBeVisible();
	answer();

	// The result replaces the form: nothing is left to create the key a second time.
	const key = await dialog.locator('output').textContent();
	expect(key).toMatch(/^grimoire_/);
	await expect(dialog.locator('pre')).toContainText(`--header "Authorization: Bearer ${key}"`);
	await expect(dialog).toContainText('It reads Auth Service, and all public sources.');
	await expect(dialog.getByRole('button', { name: 'Copy key' })).toBeFocused();
	await expect(dialog.getByRole('button', { name: 'Create key' })).toHaveCount(0);
	// Not copied yet: every way out asks first, Escape also a second time.
	const created = page.getByRole('dialog', { name: 'Key ci created' });
	const question = page.getByRole('dialog', { name: 'Close without copying?' });
	for (const leave of [
		() => page.keyboard.press('Escape'),
		() => page.keyboard.press('Escape'),
		() => created.getByRole('button', { name: 'Done' }).click(),
		() => page.goBack(),
		// Copied is the key, not any text beside it.
		async () => {
			await created.getByText('Run this in a terminal').selectText();
			await page.keyboard.press('ControlOrMeta+c');
			await created.getByRole('button', { name: 'Done' }).click();
		}
	]) {
		await leave();
		await expect(question).toBeVisible();
		await question.getByRole('button', { name: 'Back to the key' }).click();
		await expect(question).toBeHidden();
		await expect(created).toBeVisible();
	}
	await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
	await created.getByRole('button', { name: 'Copy key' }).click();
	await expect(created.getByText('Copied.')).toBeVisible();
	await created.getByRole('button', { name: 'Done' }).click();
	await expect(created).toBeHidden();
	expect(await page.content()).not.toContain(key!);
	await expect(message(page)).toContainText('Key ci created.');
	// The button of the empty list is gone: the one in the head takes the focus.
	await expect(page.getByRole('row', { name: /^ci / })).toBeVisible();
	await expect(page.getByRole('button', { name: 'New key' })).toBeFocused();
	// The command stays on the page, without the key.
	await expect(page.getByRole('region', { name: 'Connect an agent' }).locator('pre')).toContainText(
		'--header "Authorization: Bearer <YOUR_API_KEY>"'
	);
	const sources = () => request.get('/sources', { headers: { Authorization: `Bearer ${key}` } });
	expect(await (await sources()).text()).toBe('- auth-service: Login and billing');

	await page.goto('/manage/api-keys');
	await expect(page.getByRole('row', { name: /ci/ })).toContainText('no expiry');
	await page.getByRole('link', { name: EMAIL }).click();
	await expect(page).toHaveURL(`/manage/users?email=${encodeURIComponent(EMAIL)}`);
	await page.getByRole('link', { name: `1 API key of ${EMAIL}` }).click();
	await expect(page).toHaveURL(`/manage/api-keys?owner=${encodeURIComponent(EMAIL)}`);
	await expect(page.getByRole('row', { name: /ci/ })).toBeVisible();
	await page.getByRole('button', { name: `Clear the filter "${EMAIL}"` }).click();
	await expect(page).toHaveURL('/manage/api-keys');
	await expect(page.getByRole('searchbox')).toBeFocused();

	await page.goto('/account/api-keys');
	expect(await page.content()).not.toContain(key!);
	const keyEntry = page.getByRole('row', { name: /^ci(-runner)? / });
	await expect(keyEntry).toContainText('auth-service');

	await page.getByRole('button', { name: 'Actions for ci' }).click();
	await page.getByRole('button', { name: 'Change ci' }).click();
	const name = dialog.getByRole('textbox', { name: 'Name' });
	await expect(name).toBeFocused();
	await name.fill('ci-runner');
	await dialog.getByLabel('All sources, including future ones').check();
	await dialog.getByRole('button', { name: 'Save changes' }).click();
	await expect(message(page)).toContainText('Key ci-runner changed.');
	await expect(dialog).toBeHidden();
	await expect(keyEntry).toContainText('ci-runner');
	await expect(keyEntry).toContainText('all sources');
	// Under its new name it is the same key.
	expect((await sources()).status()).toBe(200);

	// The queries without results link here with the form of the key open; a reload does not open it again.
	await page.goto('/account/api-keys?search=ci-runner&edit=ci-runner');
	await expect(page.getByRole('dialog', { name: 'Change the key ci-runner' })).toBeVisible();
	await expect(page).toHaveURL('/account/api-keys?search=ci-runner');
	await page.goto('/account/api-keys', { waitUntil: 'networkidle' });

	await page.getByRole('button', { name: 'Actions for ci-runner' }).click();
	await page.getByRole('button', { name: 'Revoke ci-runner' }).click();
	await expect(page.getByRole('dialog')).toContainText(/Last used on .+ with \d+ requests? /);
	await page.getByRole('dialog').getByRole('button', { name: 'Revoke' }).click();
	await expect(page.getByText('No API keys yet.')).toBeVisible();
	expect((await sources()).status()).toBe(401);

	// The start page links here with the dialog open; a reload does not open it again.
	await page.goto('/account/api-keys?new');
	await expect(page.getByRole('dialog', { name: 'New key' })).toBeVisible();
	await expect(page).toHaveURL('/account/api-keys');
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.getByRole('dialog', { name: 'New key' })).toBeHidden();

	await page.goto('/account/api-keys?new');
	await expect(dialog).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('button', { name: 'New key' })).toBeFocused();

	// Closed without copying, and revoked in another window while it is changed.
	await page.getByRole('button', { name: 'New key' }).click();
	await dialog.getByRole('textbox', { name: 'Name' }).fill('lost');
	// A server that fails right after creating it takes the page away only once the key was seen.
	await page.route('**/__data.json*', (route) => route.abort());
	// In a low window the form is scrolled to its end; what takes its place starts with the title.
	const size = page.viewportSize()!;
	await page.setViewportSize({ width: size.width, height: 400 });
	await dialog.evaluate((element) => element.scrollTo(0, element.scrollHeight));
	await dialog.getByRole('button', { name: 'Create key' }).click();
	await expect(dialog.locator('output')).toHaveText(/^grimoire_/);
	await expect(dialog.getByRole('button', { name: 'Copy key' })).toBeFocused();
	await expect(dialog.getByRole('heading', { name: 'Key lost created' })).toBeInViewport({
		ratio: 1
	});
	await page.setViewportSize(size);
	await page.unroute('**/__data.json*');
	await page.getByRole('button', { name: 'Done' }).click();
	await question.getByRole('button', { name: 'Close anyway' }).click();
	await expect(message(page)).toContainText('Key lost created.');
	await expect(page.getByRole('row', { name: /^lost / })).toBeVisible();
	await expect(page.getByRole('button', { name: 'New key' })).toBeFocused();
	expect(await page.content()).not.toContain('grimoire_');

	// Created while a filter hides it: the message leads to it. Copied with the header of another client.
	await page.goto('/account/api-keys?search=lost', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'New key' }).click();
	await dialog.getByRole('textbox', { name: 'Name' }).fill('hidden');
	await dialog.getByRole('button', { name: 'Create key' }).click();
	await dialog.getByText('Other clients').click();
	await dialog.getByRole('button', { name: 'Copy header' }).click();
	await expect(dialog.getByText('Copied.')).toBeVisible();
	await dialog.getByRole('button', { name: 'Done' }).click();
	await expect(page.getByRole('row', { name: /^lost / })).toBeVisible();
	await expect(page.getByRole('row', { name: /^hidden / })).toHaveCount(0);
	await message(page).getByRole('link', { name: 'Show it in the list' }).click();
	await expect(page.getByRole('row', { name: /^hidden / })).toBeVisible();
	await expect(message(page).getByRole('link')).toBeFocused();
	await expect(page.getByRole('searchbox')).toHaveValue('hidden');
	await page.getByRole('button', { name: 'Clear filters' }).click();
	// The row goes with its key: the focus stays in the list.
	await page.getByRole('button', { name: 'Actions for hidden' }).click();
	await page.getByRole('button', { name: 'Revoke hidden' }).click();
	await dialog.getByRole('button', { name: 'Revoke' }).click();
	await expect(message(page)).toHaveText('Key hidden revoked.');
	await expect(page.getByRole('button', { name: 'Actions for lost' })).toBeFocused();

	// Created, but the answer never arrived: the list shows it once the dialog closes.
	await page.route('**/*?/create', async (route) => {
		await route.fetch();
		await route.abort();
	});
	await page.getByRole('button', { name: 'New key' }).click();
	await dialog.getByRole('textbox', { name: 'Name' }).fill('unseen');
	await dialog.getByRole('button', { name: 'Create key' }).click();
	await expect(dialog.getByRole('alert')).toContainText('The key may have been created anyway.');
	await dialog.getByRole('button', { name: 'Cancel' }).click();
	await page.unroute('**/*?/create');
	await page.getByRole('button', { name: 'Actions for unseen' }).click();
	await page.getByRole('button', { name: 'Revoke unseen' }).click();
	await dialog.getByRole('button', { name: 'Revoke' }).click();
	await expect(message(page)).toContainText('Key unseen revoked.');

	await page.getByRole('button', { name: 'Actions for lost' }).click();
	await page.getByRole('button', { name: 'Change lost' }).click();
	const other = await page.context().newPage();
	await other.goto('/account/api-keys', { waitUntil: 'networkidle' });
	await other.getByRole('button', { name: 'Actions for lost' }).click();
	await other.getByRole('button', { name: 'Revoke lost' }).click();
	await other.getByRole('dialog').getByRole('button', { name: 'Revoke' }).click();
	await expect(other.getByText('No API keys yet.')).toBeVisible();
	await other.close();
	await dialog.getByRole('button', { name: 'Save changes' }).click();
	await expect(dialog.getByRole('alert')).toContainText('This key was revoked in the meantime.');
	await dialog.getByRole('button', { name: 'Cancel' }).click();
	await expect(page.getByText('No API keys yet.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'New key' })).toBeFocused();
});

test('invites a user who reads internal sources with their own key, but manages no source', async ({
	page,
	browser
}) => {
	const writer = 'writer@example.com';
	await fetch(`${MAIL_API}/messages`, { method: 'DELETE' });
	await asAdmin(page);
	await invite(page, writer);
	await expect(message(page)).toContainText(`Invitation as a user sent to ${writer}.`);
	// Open invitations stand above the accounts, each under a head.
	await expect(page.getByRole('row').nth(1)).toHaveText('Invitations');
	const first = page.getByRole('row').nth(2);
	await expect(first).toContainText(writer);
	await expect(first).toContainText('Invited today');
	await expect(first).toContainText('Link works until');

	const link = await linkFromMail(writer, '/invite/');
	await page.context().clearCookies();
	await page.goto(link);
	await expect(page.getByLabel('Email address')).toHaveValue(writer);
	await page.getByLabel('Password').fill('writer battery horse');
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page).toHaveURL('/account/api-keys?welcome');
	await expect(page.getByText('Welcome to grimoire. Your account is ready.')).toBeVisible();

	// The admin's source is internal: listed on the start page, but not open to manage.
	await page.goto('/');
	await expect(page.getByRole('row', { name: /Auth Service/ })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Management' })).toHaveCount(0);
	expect((await page.goto('/manage'))?.status()).toBe(403);
	expect((await page.goto('/manage/sources/new'))?.status()).toBe(403);

	// Loaded before the user has a key.
	const early = await (await browser.newContext()).newPage();
	await early.context().addCookies(adminSession);
	await early.goto('/manage/users', { waitUntil: 'networkidle' });

	await page.goto('/');
	await area(page, 'API keys').click();
	await expect(page).toHaveURL('/account/api-keys');
	await page.getByRole('button', { name: 'New key' }).click();
	await page.getByRole('dialog').getByRole('textbox', { name: 'Name' }).fill('writer-laptop');
	await page.getByRole('dialog').getByRole('button', { name: 'Create key' }).click();
	const key = await page.getByRole('dialog').locator('output').textContent();
	const sources = await page.request.get('/sources', {
		headers: { Authorization: `Bearer ${key}` }
	});
	expect(await sources.text()).toBe('- auth-service: Login and billing');

	// Refused for the key made meanwhile, the dialog then asks for the address.
	await early.getByRole('button', { name: `Actions for ${writer}` }).click();
	await early.getByRole('button', { name: `Delete ${writer}` }).click();
	const deleting = early.getByRole('dialog');
	const confirmDelete = deleting.getByRole('button', { name: 'Delete' });
	const address = deleting.getByLabel(`Type ${writer} to confirm`);
	await expect(address).toHaveCount(0);
	await confirmDelete.click();
	await expect(address).toBeFocused();
	await expect(address).toHaveAccessibleDescription(/This user has API keys/);
	await expect(deleting).toContainText('1 API key is deleted too');
	await expect(confirmDelete).toBeDisabled();
	await address.fill(writer);
	await confirmDelete.click();
	await expect(message(early)).toContainText(`${writer} deleted.`);
	await early.context().close();

	await page.context().clearCookies();
	await page.context().addCookies(adminSession);
	await page.goto('/manage/users', { waitUntil: 'networkidle' });
	await expect(page.getByRole('row', { name: new RegExp(writer) })).toHaveCount(0);
	expect(
		(await page.request.get('/sources', { headers: { Authorization: `Bearer ${key}` } })).status()
	).toBe(401);

	// The last admin cannot give up the role, and reads why where the action would be.
	await page.getByRole('button', { name: `Actions for ${EMAIL}` }).click();
	const giveUp = page.getByRole('button', { name: 'Give up admin role' });
	// Forced: Playwright waits for a disabled button to be enabled.
	await giveUp.click({ force: true });
	await expect(giveUp).toHaveAccessibleDescription(
		'You are the last admin. Make another user an admin first.'
	);
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

// The mail server of the run works: the answer of a mail that failed is given in its place.
test('keeps a link to pass on until it is copied, and says what the list does not show', async ({
	page
}) => {
	const dialog = page.getByRole('dialog', { name: 'Invite user' });
	const question = page.getByRole('dialog', { name: 'Close without copying?' });
	const link = 'http://localhost/passed-on-by-hand';
	const mailFailed = (field: string, email: string) => ({
		json: {
			type: 'success',
			status: 200,
			data: JSON.stringify([
				{ [field]: 1 },
				{ email: 2, link: 3, mailFailed: 4 },
				email,
				link,
				true
			])
		}
	});
	const copyLink = page.getByRole('button', { name: 'Copy link' });
	await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
	await asAdmin(page);
	// Within the app, so that the back button asks the page and not the browser.
	await sidebar(page).getByRole('link', { name: 'Users' }).click();
	await expect(page).toHaveURL('/manage/users');
	const openInvite = page.getByRole('button', { name: 'Invite user' });

	// A refusal goes once the address changes. While the request runs, nothing closes the dialog.
	await openInvite.click();
	await dialog.getByRole('button', { name: 'Send invitation' }).click();
	await expect(dialog.getByRole('alert')).toBeVisible();
	await dialog.getByLabel('Email address').fill('byhand@example.com');
	await expect(dialog.getByRole('alert')).toHaveCount(0);
	let answer = () => {};
	const held = new Promise<void>((resolve) => (answer = resolve));
	await page.route('**/*?/invite', async (route) => {
		await held;
		await route.fulfill(mailFailed('invited', 'byhand@example.com'));
	});
	await dialog.getByRole('button', { name: 'Send invitation' }).click();
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeDisabled();
	await page.keyboard.press('Escape');
	await page.mouse.click(5, 5);
	await expect(dialog).toBeVisible();
	answer();

	// Not copied yet: every way out asks first.
	await expect(dialog.locator('output')).toHaveText(link);
	await expect(copyLink).toBeFocused();
	for (const leave of [
		() => page.keyboard.press('Escape'),
		() => dialog.getByRole('button', { name: 'Done' }).click(),
		() => page.goBack()
	]) {
		await leave();
		await expect(question).toBeVisible();
		await question.getByRole('button', { name: 'Back to the link' }).click();
		await expect(question).toBeHidden();
		await expect(dialog).toBeVisible();
	}
	await page.keyboard.press('Escape');
	await question.getByRole('button', { name: 'Close anyway' }).click();
	await expect(dialog).toBeHidden();
	await expect(openInvite).toBeFocused();
	await page.unroute('**/*?/invite');

	// Without an answer the invitation may exist.
	await page.route('**/*?/invite', (route) => route.abort());
	await openInvite.click();
	await dialog.getByLabel('Email address').fill('byhand@example.com');
	await dialog.getByRole('button', { name: 'Send invitation' }).click();
	await expect(dialog.getByRole('alert')).toContainText(
		'The invitation may have been created anyway'
	);
	await dialog.getByRole('button', { name: 'Cancel' }).click();
	await page.unroute('**/*?/invite');

	// Invited while a filter hides it: the message leads to it.
	await page.goto('/manage/users?role=admin', { waitUntil: 'networkidle' });
	await openInvite.click();
	await dialog.getByLabel('Email address').fill('Hidden@example.com');
	await dialog.getByRole('button', { name: 'Send invitation' }).click();
	await expect(message(page)).toContainText('Invitation as a user sent to hidden@example.com.');
	await message(page).getByRole('link', { name: 'Show it in the list' }).click();
	await expect(page).toHaveURL('/manage/users?email=hidden%40example.com');
	const actions = page.getByRole('button', { name: 'Actions for hidden@example.com' });
	// Followed, it is gone; the message stays.
	await expect(message(page).getByRole('link')).toHaveCount(0);
	await expect(message(page)).toContainText('sent to hidden@example.com.');
	await expect(
		page.getByRole('button', { name: 'Clear the filter "hidden@example.com"' })
	).toBeFocused();

	// Refused for the invitation waiting, it leads there too.
	await page.goto('/manage/users?state=expired', { waitUntil: 'networkidle' });
	await openInvite.click();
	await dialog.getByLabel('Email address').fill('Hidden@example.com');
	await dialog.getByRole('button', { name: 'Send invitation' }).click();
	await dialog.getByRole('link', { name: 'Show it in the list' }).click();
	await expect(dialog).toBeHidden();
	await expect(page).toHaveURL('/manage/users?email=hidden%40example.com');
	await expect(actions).toBeVisible();

	// Without an answer the mail may be out.
	const editor = 'editor@example.com';
	await page.getByRole('button', { name: 'Clear the filter "hidden@example.com"' }).click();
	await page.route('**/*?/passwordLink', (route) => route.abort());
	await page.getByRole('button', { name: `Actions for ${editor}` }).click();
	await page.getByRole('button', { name: `Send password link to ${editor}` }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Send link' }).click();
	await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
		`Ask ${editor} before you send another`
	);
	await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
	await page.unroute('**/*?/passwordLink');

	// A link of a row stays through a search, and until it is dismissed.
	let sent = () => {};
	const sending = new Promise<void>((resolve) => (sent = resolve));
	let requests = 0;
	await page.route('**/*?/passwordLink', async (route) => {
		requests++;
		await sending;
		await route.fulfill(mailFailed('passwordLink', editor));
	});
	await page.getByRole('searchbox').fill('example.com');
	await page.getByRole('button', { name: `Actions for ${editor}` }).click();
	await page.getByRole('button', { name: `Send password link to ${editor}` }).click();
	// While it is sent, nothing closes the dialog or sends it again, and the button keeps the focus.
	const sendLink = page.getByRole('dialog').getByRole('button', { name: 'Send link' });
	await sendLink.click();
	await expect(page.getByRole('dialog').getByRole('button', { name: 'Cancel' })).toBeDisabled();
	await page.keyboard.press('Enter');
	await page.keyboard.press('Escape');
	await page.keyboard.press('Escape');
	await expect(sendLink).toBeFocused();
	await page.mouse.click(5, 5);
	await expect(sendLink).toBeVisible();
	expect(requests).toBe(1);
	sent();
	await expect(copyLink).toBeFocused();
	await expect(message(page)).toHaveCount(0);
	await page.getByRole('searchbox').fill('hidden@');
	await expect(page).toHaveURL('/manage/users?search=hidden%40');
	await expect(page.locator('output')).toHaveText(link);
	await page.getByRole('button', { name: 'Done' }).click();
	await question.getByRole('button', { name: 'Back to the link' }).click();
	// Leaving the page asks too.
	const leaving = page.getByRole('dialog', { name: 'Leave without copying?' });
	await sidebar(page).getByRole('link', { name: 'Settings' }).click();
	await expect(leaving).toContainText(`the link for ${editor}`);
	await expect(leaving.getByRole('button', { name: 'Leave anyway' })).toBeVisible();
	await leaving.getByRole('button', { name: 'Back to the link' }).click();
	await expect(page).toHaveURL('/manage/users?search=hidden%40');
	await copyLink.click();
	await page.getByRole('button', { name: 'Done' }).click();
	await expect(copyLink).toHaveCount(0);
	await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

	// The focus that leaves a menu by key closes it, in either direction, and is never lost.
	await page.getByRole('searchbox').fill('example.com');
	await expect(page).toHaveURL('/manage/users?search=example.com');
	const withdraw = page.getByRole('button', { name: 'Withdraw the invitation to hidden@' });
	for (const last of [withdraw, actions]) {
		await actions.focus();
		await page.keyboard.press('Enter');
		await expect(withdraw).toBeVisible();
		await last.focus();
		await page.keyboard.press(last === withdraw ? 'Tab' : 'Shift+Tab');
		await expect(withdraw).toBeHidden();
		await expect(actions).not.toBeFocused();
		await expect(page.locator('body')).not.toBeFocused();
	}
	await page.getByRole('searchbox').fill('hidden@');
	await expect(page).toHaveURL('/manage/users?search=hidden%40');

	// Withdrawn in another window: the message says so, and the list stays.
	const other = await page.context().newPage();
	await other.goto('/manage/users', { waitUntil: 'networkidle' });
	await other.getByRole('button', { name: 'Actions for hidden@example.com' }).click();
	await other.getByRole('button', { name: 'Withdraw the invitation to hidden@' }).click();
	await other.getByRole('dialog').getByRole('button', { name: 'Withdraw' }).click();
	await expect(message(other)).toContainText('withdrawn');
	// The heads go with the only invitation; the focus is on the first account, past its head.
	await expect(other.getByRole('row', { name: 'Accounts', exact: true })).toHaveCount(0);
	await expect(
		other
			.getByRole('row')
			.nth(1)
			.getByRole('button', { name: /^Actions for / })
	).toBeFocused();
	await other.close();
	await actions.click();
	await page.getByRole('button', { name: 'Send again to hidden@example.com' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Send again' }).click();
	await expect(message(page)).toHaveText(
		'The invitation to hidden@example.com was withdrawn or replaced in the meantime. There is no account with this address.'
	);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(actions).toHaveCount(0);
	await expect(page.getByRole('searchbox')).toHaveValue('hidden@');
});

test('accepts an invitation through an identity provider for the invited address', async ({
	page
}) => {
	// Outside the domains the provider may sign up: the invitation alone lets the account in.
	const partner = 'partner@partner.example';
	await fetch(`${MAIL_API}/messages`, { method: 'DELETE' });
	await asAdmin(page);
	await invite(page, partner, true);
	await expect(message(page)).toContainText(`Invitation as an admin sent to ${partner}.`);

	const early = await page.context().newPage();
	await early.goto('/manage/users?state=open', { waitUntil: 'networkidle' });
	const link = await linkFromMail(partner, '/invite/');
	await page.context().clearCookies();
	await page.goto(link);

	// Cancelled at the provider: back to the invitation, which still stands.
	await page.getByRole('button', { name: 'Continue with GitLab' }).click();
	await cancelAtProvider(page);
	await expect(notice(page)).toHaveText('GitLab: Cancelled. No account was created.');
	await expect(page.getByLabel('Email address')).toHaveValue(partner);

	await logInThrough(page, 'GitLab', 'partner', { email: 'p@elsewhere.example' });
	await expect(page).toHaveURL('/account/api-keys?welcome');
	await expect(page.getByRole('button', { name: partner })).toBeVisible();

	await page.context().clearCookies();
	await page.goto(link);
	await expect(page.getByRole('heading', { name: 'Invitation not valid' })).toBeVisible();
	await expect(page.getByRole('alert')).toContainText(
		'If you already created your account, log in.'
	);
	// Only the way out, not the lead of a valid invitation.
	await expect(page.getByText('Choose a password for your account')).toHaveCount(0);
	await page.getByRole('link', { name: 'Log in', exact: true }).click();
	await expect(page).toHaveURL('/login');

	// The admin sees how the account logs in, and can take the link away.
	await asAdmin(page);
	// Too late to withdraw it: the message leads to the account the filter hides.
	await early.getByRole('button', { name: `Actions for ${partner}` }).click();
	await early.getByRole('button', { name: `Withdraw the invitation to ${partner}` }).click();
	await early.getByRole('dialog').getByRole('button', { name: 'Withdraw' }).click();
	await expect(message(early)).toContainText(
		`${partner} has an account now, so the invitation is gone.`
	);
	await message(early).getByRole('link', { name: 'Show it in the list' }).click();
	await expect(early.getByRole('button', { name: `Actions for ${partner}` })).toBeVisible();
	await expect(message(early)).toContainText('has an account now');
	await early.close();
	await page.goto('/manage/users');
	const row = page.getByRole('row', { name: new RegExp(partner) });
	// Invited as an admin, and one from the first login on.
	await expect(row.getByRole('cell').nth(0)).toHaveText('Admin');
	// The column "Login or invitation": the provider, no password.
	const signIn = row.getByRole('cell').nth(1);
	await expect(signIn).toContainText('GitLab');
	await expect(signIn).not.toContainText('Password');
	const partnerActions = page.getByRole('button', { name: `Actions for ${partner}` });
	await partnerActions.click();
	await page.getByRole('button', { name: `Remove login with GitLab from ${partner}` }).click();
	await expect(page.getByRole('dialog')).toContainText('This is their only way to log in');
	await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
	await expect(signIn).not.toContainText('GitLab');
	await expect(signIn).toContainText('No way to log in');
	await expect(partnerActions).toBeFocused();

	// Without any way to log in left, the admin sends a link to set a password.
	await page.getByRole('button', { name: `Actions for ${partner}` }).click();
	await page.getByRole('button', { name: `Send password link to ${partner}` }).click();
	// A refusal stays in the dialog.
	await page.getByRole('dialog').getByLabel('Current password').fill('wrong password');
	await page.getByRole('dialog').getByRole('button', { name: 'Send link' }).click();
	await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
		'Wrong current password.'
	);
	await page.getByRole('dialog').getByLabel('Current password').fill(PASSWORD);
	await page.getByRole('dialog').getByRole('button', { name: 'Send link' }).click();
	await expect(message(page)).toContainText(`Link to set the password sent to ${partner}.`);
	await expect(signIn).toContainText('A password link was created. It works until');
	const passwordLink = await linkFromMail(partner, '/login/reset/');
	// Opened in the admin's browser: the link works whoever is logged in.
	await page.goto(passwordLink);
	await page.getByLabel('Password').fill('partner password 2026');
	await page.getByRole('button', { name: 'Set password' }).click();
	await expect(page).toHaveURL('/login/reset?done');
	await expect(page.getByRole('heading', { name: 'Password set' })).toBeVisible();
	await page.context().clearCookies();
	await logIn(page, 'partner password 2026', partner);
	// Where admins start.
	await expect(page).toHaveURL('/manage');
});

test('links a provider to an existing account with its password, and removes it again', async ({
	page,
	browser
}) => {
	await asAdmin(page);
	await page.goto('/account');
	const password = page.getByRole('region', { name: 'Identity providers' }).getByLabel('password');
	await password.fill('wrong password');
	await page.getByRole('button', { name: 'Link GitLab' }).click();
	await expect(page.getByRole('alert')).toContainText('Wrong current password.');

	// Cancelled at the provider: the provider's site sends the browser back, without the session
	// cookie, and the user lands on the account page still logged in.
	await password.fill(PASSWORD);
	await page.getByRole('button', { name: 'Link GitLab' }).click();
	await cancelAtProvider(page);
	// The page drops `?problem=` from the address once it shows the message.
	await expect(page).toHaveURL(/\/account(\?problem=oidc-cancelled&provider=gitlab)?$/);
	await expect(page.getByText('GitLab: Cancelled. Nothing was linked.')).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
	await expect(page.getByRole('button', { name: EMAIL })).toBeVisible();

	await password.fill(PASSWORD);
	await page.getByRole('button', { name: 'Link GitLab' }).click();
	await page.locator('input[name="username"]').fill('admin-at-gitlab');
	await page.locator('textarea[name="claims"]').fill('{}');
	await page.getByRole('button', { name: 'Sign-in' }).click();
	await expect(message(page)).toContainText('GitLab is linked to your account.');
	await expect(page.getByRole('button', { name: 'Remove login with GitLab' })).toBeVisible();

	// Elsewhere, the provider now logs in to this account; no address had to match.
	const elsewhere = await (await browser.newContext()).newPage();
	await elsewhere.goto('/login');
	await logInThrough(elsewhere, 'GitLab', 'admin-at-gitlab', {});
	await expect(elsewhere.getByRole('button', { name: EMAIL })).toBeVisible();

	await page.getByRole('button', { name: 'Remove login with GitLab' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click();
	await expect(message(page)).toContainText(
		'Login with GitLab removed. You are now logged out everywhere else and stay logged in here.'
	);
	await expect(page.getByRole('heading', { name: 'Identity providers' })).toBeFocused();
	await elsewhere.reload();
	await expect(elsewhere).toHaveURL(/^[^?]*\/login\?/);
	await expect(elsewhere.getByRole('banner').getByRole('button')).toHaveCount(0);
	await elsewhere.context().close();
});

// Near the end, because every test before it logs in with the old password.
test('changes the password and logs in with the new one', async ({ page }) => {
	const newPassword = 'staple battery horse';
	await asAdmin(page);
	await page.getByRole('button', { name: EMAIL }).click();
	await page.getByRole('link', { name: 'Account' }).click();
	// For password managers only: the address stands in the lead.
	await expect(
		page.locator('form[action="?/password"] input[autocomplete="username"]')
	).toHaveValue(EMAIL);

	// Linking a provider asks for it as well.
	const change = page.getByRole('region', { name: 'Change password' });
	await change.getByLabel('Current password').fill('not the password');
	await page.getByLabel('New password').fill(newPassword);
	await page.getByRole('button', { name: 'Change password' }).click();
	await expect(change.getByLabel('Current password')).toHaveAttribute('aria-invalid', 'true');
	await expect(change.getByLabel('Current password')).toBeFocused();
	await expect(page.getByLabel('New password')).not.toHaveAttribute('aria-invalid');

	// With the session over nothing changes, and the login says so and leads back here.
	await change.getByLabel('Current password').fill(PASSWORD);
	await page.getByLabel('New password').fill(newPassword);
	await page.context().clearCookies({ name: 'grimoire_session' });
	await page.getByRole('button', { name: 'Change password' }).click();
	await expect(page).toHaveURL('/login?next=%2Faccount&ended');
	await expect(page.getByText('Your session had ended, so nothing was changed.')).toBeVisible();
	await expect(page.getByText('Password changed.')).toHaveCount(0);
	await page.getByLabel('Email address').fill(EMAIL);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Log in', exact: true }).click();
	await expect(page).toHaveURL('/account');

	await change.getByLabel('Current password').fill(PASSWORD);
	await page.getByLabel('New password').fill(newPassword);
	await page.getByRole('button', { name: 'Change password' }).click();
	await expect(message(page)).toContainText('Password changed.');

	await page.goto('/manage');
	await logOut(page);
	await logIn(page);
	await expect(page.getByRole('alert')).toHaveText('Wrong email address or password.');
	await logIn(page, newPassword);
	await expect(page).toHaveURL('/manage');
});

// The mail catcher started in `playwright.config.ts`.
const MAIL_API = 'http://localhost:4825/api/v1';

async function linkFromMail(to: string, path: string): Promise<string> {
	let text = '';
	// Sending is not awaited by the server, so the mail arrives some time after the answer.
	await expect
		.poll(
			async () => {
				const { messages } = await (await fetch(`${MAIL_API}/messages`)).json();
				const mail = messages.find((message: { To: { Address: string }[] }) =>
					message.To.some((recipient) => recipient.Address === to)
				);
				if (mail) text = (await (await fetch(`${MAIL_API}/message/${mail.ID}`)).json()).Text;
				return text;
			},
			{ timeout: 15_000 }
		)
		.toContain(path);
	return text.match(new RegExp(`http://localhost:4173${path}[\\w-]+`))![0];
}

test('sets a forgotten password through the link in the mail', async ({ page }) => {
	const newPassword = 'horse staple battery';
	await fetch(`${MAIL_API}/messages`, { method: 'DELETE' });
	await page.goto('/login');
	await page.getByRole('link', { name: 'Forgot your password?' }).click();
	await page.getByLabel('Email address').fill(EMAIL);
	await page.getByRole('button', { name: 'Send link' }).click();
	await expect(notice(page)).toContainText('a link to set a new password is on its way');

	const link = await linkFromMail(EMAIL, '/login/reset/');
	await page.goto(link);
	await page.getByLabel('Password').fill(newPassword);
	await page.getByRole('button', { name: 'Set password' }).click();
	await expect(page).toHaveURL('/login/reset?done');
	await expect(page.getByRole('heading', { name: 'Password set' })).toBeVisible();

	await logIn(page, newPassword);
	await expect(page).toHaveURL('/manage');
});
