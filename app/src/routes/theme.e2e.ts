import { expect, test, type Page } from '@playwright/test';
import { THEME_COOKIE } from '../lib/theme.ts';

// The page colour of each scheme, from `app.css`.
const LIGHT_PAGE = 'rgb(255, 255, 255)';
const DARK_PAGE = 'rgb(13, 19, 32)';

test.use({ colorScheme: 'dark' });

const pageColor = (page: Page) =>
	page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const theme = (page: Page) => page.getByRole('form', { name: 'Theme' });

test('follows the system scheme until one is picked, and again after System', async ({ page }) => {
	// These pages lead nowhere else, whether or not the admin account exists yet.
	await page.goto('/no/such/other');
	await expect(page.locator('html')).not.toHaveAttribute('data-theme');
	await expect(theme(page).getByRole('button', { name: 'System' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	expect(await pageColor(page)).toBe(DARK_PAGE);
	await page.emulateMedia({ colorScheme: 'light' });
	await expect.poll(() => pageColor(page)).toBe(LIGHT_PAGE);
	await page.emulateMedia({ colorScheme: 'dark' });

	await theme(page).getByRole('button', { name: 'Light' }).click();
	await expect(page).toHaveURL('/no/such/other');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await expect.poll(() => pageColor(page)).toBe(LIGHT_PAGE);

	// Kept on another page and on the next visit, over the dark system scheme.
	await page.goto('/no/such/page');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await expect(theme(page).getByRole('button', { name: 'Light' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);

	await theme(page).getByRole('button', { name: 'System' }).click();
	await expect(page).toHaveURL('/no/such/page');
	await expect(page.locator('html')).not.toHaveAttribute('data-theme');
	await expect.poll(() => pageColor(page)).toBe(DARK_PAGE);
});

test('paints the picked scheme from the first response, before hydration', async ({
	browser,
	baseURL
}) => {
	const context = await browser.newContext({
		colorScheme: 'light',
		extraHTTPHeaders: { 'x-forwarded-proto': 'http' }
	});
	await context.addCookies([{ name: THEME_COOKIE, value: 'dark', url: baseURL! }]);
	const page = await context.newPage();

	const response = await page.goto('/');
	expect(await response!.text()).toContain('data-theme="dark"');
	expect(await pageColor(page)).toBe(DARK_PAGE);
	await context.close();
});
