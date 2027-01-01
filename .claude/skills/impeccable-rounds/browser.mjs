// A browser without a window: one with a window comes to the front of the owner's screen and takes the
// keyboard from what they type. Usage in a script of your own (any .mjs file):
//   import { open } from '/workspace/github.com/elnebuloso/grimoire/.claude/skills/impeccable-rounds/browser.mjs';
//   const { page, close } = await open({ user: 'agent', locale: 'de', scheme: 'dark', width: 1440, height: 900 });
//   try { ... await page.screenshot({ path: '<absolute path>' }) ... } finally { await close(); }
// user: 'agent' (admin), 'user' (no role) or null (visitor). Everything of Playwright works on `page`.
import { chromium } from '../../../app/node_modules/playwright/index.mjs';
const BASE = 'http://localhost:5174';
export async function open({ user = 'agent', locale = 'de', scheme = 'dark', width = 1440, height = 900 } = {}) {
	// With scrollbars, as people see them: they take room, and a page moves when they come or go.
	const browser = await chromium.launch({ headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] });
	const context = await browser.newContext({ baseURL: BASE, viewport: { width, height }, colorScheme: scheme, acceptDownloads: true,
		permissions: ['clipboard-read', 'clipboard-write'] });
	await context.addCookies([{ name: 'PARAGLIDE_LOCALE', value: locale, url: BASE }]);
	const page = await context.newPage();
	// Blocked after five wrong passwords: `make agent-stop && make agent-start` clears the count.
	if (user) {
		await page.goto('/login');
		await page.locator('input[type=email]').fill(`${user}@example.com`);
		await page.locator('input[type=password]').fill(`${user}-password`);
		await Promise.all([page.waitForURL((url) => url.pathname !== '/login', { timeout: 15_000 }), page.keyboard.press('Enter')]);
	}
	return { browser, context, page, close: () => browser.close() };
}
