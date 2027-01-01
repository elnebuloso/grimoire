import { expect, test, type Browser } from '@playwright/test';

// The browser's language reaches the server as `Accept-Language`, set by the context locale.
async function pageIn(browser: Browser, locale: string) {
	const context = await browser.newContext({
		locale,
		extraHTTPHeaders: { 'x-forwarded-proto': 'http' }
	});
	return context.newPage();
}

// A page that leads nowhere else: the start page leads to the setup until the admin account exists,
// which another file creates at some point of the run.
const PAGE = '/no/such/page';
const GERMAN = 'Diese Seite gibt es nicht.';
const ENGLISH = 'This page does not exist.';

test('shows the UI in the language the browser asks for', async ({ browser }) => {
	const page = await pageIn(browser, 'de-DE');
	await page.goto(PAGE);
	await expect(page.getByRole('heading', { name: GERMAN })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test('falls back to English for a language it does not have', async ({ browser }) => {
	const page = await pageIn(browser, 'fr-FR');
	await page.goto(PAGE);
	await expect(page.getByRole('heading', { name: ENGLISH })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('keeps a language picked with the switch over the browser language', async ({ browser }) => {
	const page = await pageIn(browser, 'de-DE');
	await page.goto(PAGE);
	await page.getByRole('button', { name: 'English' }).click();

	await expect(page).toHaveURL(PAGE);
	await expect(page.getByRole('heading', { name: ENGLISH })).toBeVisible();
	await expect(page.getByRole('button', { name: 'English' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	// Another page, wherever the management area sends a visitor at this point of the run.
	await page.goto('/manage');
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await page.goto(PAGE);

	await page.getByRole('button', { name: 'Deutsch' }).click();
	await expect(page).toHaveURL(PAGE);
	await expect(page.getByRole('heading', { name: GERMAN })).toBeVisible();
});

test('answers an unknown path with a not-found page in the language of the browser', async ({
	browser
}) => {
	const page = await pageIn(browser, 'de-DE');
	const response = await page.goto(PAGE);
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: GERMAN })).toBeVisible();
	await expect(page).toHaveTitle('Seite nicht gefunden – grimoire');

	await page.getByRole('link', { name: 'Zur Startseite' }).click();
	await expect(page).toHaveURL(/\/(setup)?$/);
});
