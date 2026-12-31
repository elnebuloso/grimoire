import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { indexPages } from './index-pages';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { MAX_PAGE_BYTES, MAX_URL_INCLUDES, prepareCheckout, type FetchUrl } from './index-source';
import { unmatchedExclusions } from './unmatched-exclusions';
import { fetchInclude } from './url-include';

const URL = 'https://docs.example.com/shared/note.md';
const source = { path: 'docs/', exclusions: [] };
let checkout: string;

function write(files: Record<string, string>) {
	for (const [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(checkout, path)), { recursive: true });
		writeFileSync(join(checkout, path), content);
	}
}

async function indexCheckout(fetchUrl: FetchUrl, urlDeadlineMs?: number) {
	const prepared = await prepareCheckout(checkout, source, async () => {}, fetchUrl, {
		urlDeadlineMs
	});
	return indexPages(prepared);
}

function pageText(index: Awaited<ReturnType<typeof indexCheckout>>) {
	return index.pages[0].chunked.snippets.map((snippet) => snippet.content).join('\n');
}

beforeEach(() => {
	checkout = mkdtempSync(join(tmpdir(), 'grimoire-index-'));
});

afterEach(() => rmSync(checkout, { recursive: true, force: true }));

describe('indexCheckout with URL includes', () => {
	it('fetches URL includes when the site config allows them, nested ones in a further round', async () => {
		const nested = 'https://docs.example.com/shared/nested.md';
		write({
			'mkdocs.yml': 'markdown_extensions:\n  - pymdownx.snippets:\n      url_download: true\n',
			'docs/index.md': `# Start\n\n--8<-- "${URL}"\n`
		});
		const fetchUrl = vi.fn(async (url: string) =>
			url === URL ? { content: `Shared note.\n\n--8<-- "${nested}"\n` } : { content: 'Nested.\n' }
		);

		const index = await indexCheckout(fetchUrl);

		expect(fetchUrl.mock.calls.map(([url]) => url)).toEqual([URL, nested]);
		expect(pageText(index)).toContain('Shared note.');
		expect(pageText(index)).toContain('Nested.');
		expect(index.warnings).toEqual([]);
	});

	it('fetches nothing without url_download and warns that URL includes are disabled', async () => {
		write({ 'mkdocs.yml': 'site_name: Docs\n', 'docs/index.md': `# Start\n\n--8<-- "${URL}"\n` });
		const fetchUrl = vi.fn();

		const index = await indexCheckout(fetchUrl);

		expect(fetchUrl).not.toHaveBeenCalled();
		expect(index.warnings).toEqual([
			`docs/index.md: include "${URL}" not inserted, URL includes are disabled (url_download in the site config)`
		]);
	});

	it('stops fetching after the cap when fetched content keeps naming new URLs', async () => {
		write({
			'mkdocs.yml': 'markdown_extensions:\n  - pymdownx.snippets:\n      url_download: true\n',
			'docs/index.md': `# Start\n\n--8<-- "${URL}?0"\n`
		});
		const fetchUrl = vi.fn(async (url: string) => {
			const next = Number(url.split('?')[1]) + 1;
			return { content: `Part ${next}.\n\n--8<-- "${URL}?${next}"\n` };
		});

		const index = await indexCheckout(fetchUrl);

		expect(fetchUrl).toHaveBeenCalledTimes(MAX_URL_INCLUDES);
		expect(index.warnings).toEqual([
			`docs/index.md: include "${URL}?${MAX_URL_INCLUDES}" not fetched, more than ${MAX_URL_INCLUDES} URL includes in one sync`
		]);
	});

	it('keeps the sync going when a fetch fails', async () => {
		write({
			'zensical.toml': '[project.markdown_extensions.pymdownx.snippets]\nurl_download = true\n',
			'docs/index.md': `# Start\n\nText.\n\n--8<-- "${URL}"\n`
		});

		const index = await indexCheckout(async () => ({
			problem: `https://docs.example.com is not listed in INCLUDE_URL_ALLOW`
		}));

		expect(pageText(index)).toContain('Text.');
		expect(index.warnings).toEqual([
			`docs/index.md: include "${URL}" not fetched, https://docs.example.com is not listed in INCLUDE_URL_ALLOW`
		]);
	});
});

describe('indexCheckout with an origin that does not answer', () => {
	let server: Server;
	let origin: string;

	beforeEach(async () => {
		// Takes every request and never answers it.
		server = createServer(() => {});
		await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
		origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	});

	afterEach(() => {
		server.closeAllConnections();
		server.close();
	});

	it('waits for its includes once, not once per include, and warns on each', async () => {
		const includes = Array.from(
			{ length: 10 },
			(_, index) => `--8<-- "${origin}/part-${index}.md"`
		);
		write({
			'mkdocs.yml': 'markdown_extensions:\n  - pymdownx.snippets:\n      url_download: true\n',
			'docs/index.md': `# Start\n\nText.\n\n${includes.join('\n\n')}\n`
		});
		const timeoutMs = 300;
		const started = performance.now();

		const index = await indexCheckout((url) =>
			fetchInclude(url, [origin], { timeoutMs, maxBytes: 1024 })
		);

		// One after the other they would take ten times as long.
		expect(performance.now() - started).toBeLessThan(5 * timeoutMs);
		expect(pageText(index)).toContain('Text.');
		expect(index.warnings).toHaveLength(10);
		expect(index.warnings[0]).toContain('no answer within 0.3 seconds');
	});

	it('gives the includes of all rounds one deadline, then warns instead of fetching', async () => {
		write({
			'mkdocs.yml': 'markdown_extensions:\n  - pymdownx.snippets:\n      url_download: true\n',
			'docs/index.md': `# Start\n\n--8<-- "${URL}?0"\n`
		});
		// Each answer names the next URL, a little later each time.
		const fetchUrl = vi.fn(async (url: string) => {
			await new Promise((resolve) => setTimeout(resolve, 100));
			const next = Number(url.split('?')[1]) + 1;
			return { content: `Part ${next}.\n\n--8<-- "${URL}?${next}"\n` };
		});

		const index = await indexCheckout(fetchUrl, 350);

		expect(fetchUrl.mock.calls.length).toBeLessThan(6);
		expect(index.warnings).toEqual([
			expect.stringContaining('not fetched, URL includes took longer than 0.35 seconds in one sync')
		]);
	});
});

describe('indexCheckout with "#" in a file name', () => {
	it('skips the page, whose ID would name another page, and says so', async () => {
		write({ 'docs/faq.md': '# FAQ\n', 'docs/faq#2.md': '# FAQ 2\n' });

		const index = await indexCheckout(async () => ({ content: '' }));

		expect(index.pages.map((page) => page.file)).toEqual(['faq.md']);
		expect(index.warnings).toEqual(['docs/faq#2.md: "#" in the file name, skipped']);
	});

	// An empty index would replace the working one.
	it('throws when every page found is skipped, naming the last reason', async () => {
		write({ 'docs/faq#2.md': '# FAQ 2\n' });

		await expect(indexCheckout(async () => ({ content: '' }))).rejects.toThrow(
			'no page could be indexed, docs/faq#2.md: "#" in the file name, skipped'
		);
	});

	it('skips a page larger than the limit and names it', async () => {
		write({ 'docs/index.md': '# Home\n', 'docs/api.md': `# API\n\n${'x'.repeat(MAX_PAGE_BYTES)}` });

		const index = await indexCheckout(async () => ({ content: '' }));

		expect(index.pages.map((page) => page.file)).toEqual(['index.md']);
		expect(index.warnings).toEqual(['docs/api.md: larger than 1 MB, skipped']);
	});

	it('skips a page that its includes take past the limit', async () => {
		const half = 'x'.repeat(MAX_PAGE_BYTES * 0.6);
		write({
			'docs/index.md': '# Home\n',
			'docs/api.md': `# API\n\n${half}\n--8<-- "docs/tables.txt"\n`,
			'docs/tables.txt': half
		});

		const index = await indexCheckout(async () => ({ content: '' }));

		expect(index.pages.map((page) => page.file)).toEqual(['index.md']);
		expect(index.warnings).toEqual(['docs/api.md: larger than 1 MB, skipped']);
	});

	it('names the exclusions when they exclude every page', async () => {
		write({ 'docs/index.md': '# Home\n', 'docs/api/auth.md': '# Auth\n' });

		const excludingAll = { path: 'docs/', exclusions: ['docs/**'] };
		await expect(
			prepareCheckout(
				checkout,
				excludingAll,
				async () => {},
				async () => ({ content: '' })
			)
		).rejects.toThrow(
			'no page could be indexed, the exclusions exclude every Markdown file below the source path "docs"'
		);
	});

	it('names an exclusion that matches no page, also one another exclusion hides', async () => {
		write({ 'docs/index.md': '# Home\n', 'docs/api/auth.md': '# Auth\n', 'docs/logo.svg': '' });
		const exclusions = ['docs/api/**', 'docs/api/auth.md', 'docs/drafts/**', 'docs/*.svg'];

		const prepared = await prepareCheckout(
			checkout,
			{ path: 'docs/', exclusions },
			async () => {},
			async () => ({ content: '' })
		);

		const { warnings } = indexPages(prepared);
		expect(warnings).toEqual([
			'exclusion "docs/drafts/**" matches no page',
			'exclusion "docs/*.svg" matches no page'
		]);
		expect(unmatchedExclusions(['docs/a.md: skipped', ...warnings])).toEqual([
			'docs/drafts/**',
			'docs/*.svg'
		]);
	});

	it('throws when the source path holds no Markdown file, so the working index stays', async () => {
		write({ 'docs/api.markdown': '# API\n', 'docs/drafts/.keep': '' });

		await expect(indexCheckout(async () => ({ content: '' }))).rejects.toThrow(
			'no page could be indexed, no Markdown file below the source path "docs"'
		);
	});
});

describe('indexCheckout with symlinks', () => {
	let outside: string;

	beforeEach(() => {
		outside = mkdtempSync(join(tmpdir(), 'grimoire-outside-'));
		writeFileSync(join(outside, 'secret.md'), 'ENCRYPTION_KEY=secret\n');
	});

	afterEach(() => rmSync(outside, { recursive: true, force: true }));

	const noUrls: FetchUrl = async () => ({ content: '' });

	it('skips a page that links outside the checkout', async () => {
		write({ 'docs/index.md': '# Start\n' });
		symlinkSync(join(outside, 'secret.md'), join(checkout, 'docs/secrets.md'));

		const index = await indexCheckout(noUrls);

		expect(index.pages.map((page) => page.file)).toEqual(['index.md']);
		expect(index.warnings).toEqual([
			'docs/secrets.md: not readable inside the repository, skipped'
		]);
	});

	it('treats an include that links outside the checkout as missing', async () => {
		write({ 'docs/index.md': '# Start\n\n--8<-- "docs/db.md"\n' });
		symlinkSync(join(outside, 'secret.md'), join(checkout, 'docs/db.md'));

		const index = await indexCheckout(noUrls);

		expect(index.pages.map((page) => page.file)).toEqual(['index.md']);
		expect(pageText(index)).not.toContain('ENCRYPTION_KEY');
		expect(index.warnings).toContain('docs/index.md: include "docs/db.md" not found');
	});

	it('does not list the files of a directory that links outside the checkout', async () => {
		write({ 'docs/index.md': '# Start\n' });
		symlinkSync(outside, join(checkout, 'docs/nested'));

		const index = await indexCheckout(noUrls);

		expect(index.pages.map((page) => page.file)).toEqual(['index.md']);
		expect(index.warnings).toEqual([]);
	});

	it('lists each directory once when symlinks lead back into it', async () => {
		write({ 'docs/index.md': '# Start\n' });
		symlinkSync('.', join(checkout, 'docs/a'));
		symlinkSync('.', join(checkout, 'docs/b'));

		const index = await indexCheckout(noUrls);

		expect(index.pages.map((page) => page.file)).toEqual(['index.md']);
	});

	it('refuses a source path that links outside the checkout', async () => {
		symlinkSync(outside, join(checkout, 'docs'));

		await expect(indexCheckout(noUrls)).rejects.toThrow('does not exist in the repository');
	});

	it('lists a directory under its real path, also when a link to it sorts first', async () => {
		write({ 'docs/index.md': '# Start\n', 'docs/guide/a.md': '# A\n' });
		symlinkSync('guide', join(checkout, 'docs/current'));

		const index = await indexCheckout(noUrls);

		expect(index.pages.map((page) => page.file)).toEqual(['guide/a.md', 'index.md']);
	});

	it('indexes no excluded page through a link to its directory', async () => {
		write({
			'docs/index.md': '# Start\n',
			'docs/internal/secret.md': '# Secret\n',
			'shared/private/plan.md': '# Plan\n'
		});
		symlinkSync('internal', join(checkout, 'docs/a-internal'));
		symlinkSync('../shared/private', join(checkout, 'docs/plans'));
		const excluding = { path: 'docs/', exclusions: ['docs/internal/**', 'shared/private/**'] };

		const prepared = await prepareCheckout(checkout, excluding, async () => {}, noUrls);

		expect(indexPages(prepared).pages.map((page) => page.file)).toEqual(['index.md']);
	});

	it('follows a link to a directory outside the source path but inside the checkout', async () => {
		write({ 'docs/index.md': '# Start\n', 'shared/note.md': '# Note\n' });
		symlinkSync('../shared', join(checkout, 'docs/shared'));

		const index = await indexCheckout(noUrls);

		expect(index.pages.map((page) => page.file)).toEqual(['index.md', 'shared/note.md']);
	});

	it('follows a symlink that stays inside the checkout', async () => {
		write({
			'shared/note.md': 'Shared note.\n',
			'docs/index.md': '# Start\n\n--8<-- "docs/note.md"\n'
		});
		symlinkSync(join(checkout, 'shared/note.md'), join(checkout, 'docs/note.md'));

		const index = await indexCheckout(noUrls);

		expect(pageText(index)).toContain('Shared note.');
		expect(index.warnings).toEqual([]);
	});
});

describe('indexCheckout with a site config at the repository root', () => {
	it('gives each page its position in the nav', async () => {
		write({
			'mkdocs.yml': 'docs_dir: docs\nnav:\n  - Deploy: deploy.md\n  - Home: index.md\n',
			'docs/index.md': '# Home\n',
			'docs/deploy.md': '# Deploy\n'
		});

		const index = await indexCheckout(vi.fn());

		expect(index.pages.map((page) => [page.file, page.navPosition]).sort()).toEqual([
			['deploy.md', 0],
			['index.md', 1]
		]);
	});

	it('builds heading IDs with the slug function of the site config', async () => {
		write({
			'mkdocs.yml':
				'markdown_extensions:\n  - toc:\n      slugify: !!python/object/apply:pymdownx.slugs.slugify\n        kwds:\n          case: lower\n',
			'docs/index.md': '# Home\n\n## Größe & Gewicht\n\nText.\n'
		});

		const index = await indexCheckout(vi.fn());

		// The short section is merged into the overview, which keeps its ID as an alias.
		expect(index.pages[0].chunked.snippets.map((snippet) => snippet.aliases)).toEqual([
			['größe--gewicht']
		]);
	});
});

describe('dead links of a checkout', () => {
	/** `file:line written`, the file only where the page includes it. */
	function places(index: Awaited<ReturnType<typeof indexCheckout>>) {
		return index.links
			.filter((link) => link.dead)
			.map(({ includedFile, line, written }) => `${includedFile ?? ''}:${line} ${written}`);
	}

	it('says how each is written and on which line, whatever stands around it', async () => {
		write({
			'docs/index.md': [
				'---',
				'title: Start',
				'---',
				'# Start',
				'',
				'A [link](gone.md#part), [again](gone.md#part), [other](<two words.md> "Title").',
				'',
				'!!! warning "Care"',
				'    Read [this](in-admonition.md).',
				'',
				'    === "Linux"',
				'        And [that](in\\_tab.md) too.',
				'',
				'```',
				'[no link](in-code.md)',
				'```',
				'[![Badge](badge.svg)](around-image.md) and [by name][ref] and',
				'[one (more)](with-(parens).md).',
				'',
				'[ref]: defined.md'
			].join('\n')
		});

		expect(places(await indexCheckout(async () => ({ problem: 'none' })))).toEqual([
			':6 gone.md#part',
			':6 two words.md',
			':9 in-admonition.md',
			':12 in\\_tab.md',
			':17 around-image.md',
			':18 with-(parens).md',
			':20 defined.md'
		]);
	});

	it('finds one in an included file there, also in a part of it or behind a URL', async () => {
		write({
			'mkdocs.yml': 'markdown_extensions:\n  - pymdownx.snippets:\n      url_download: true\n',
			'docs/index.md': `# Start\n\n--8<-- "shared/note.md:3:4"\n--8<-- "${URL}"\n\n[own](own.md)\n`,
			'shared/note.md': 'Not included.\n\nThe [first](first.md).\n--8<-- "shared/part.md:steps"\n',
			'shared/part.md': 'Intro\n<!-- --8<-- [start:steps] -->\n\n[step](step.md)\n'
		});

		expect(
			places(await indexCheckout(async () => ({ content: 'Far\n\n[far](far.md)\n' })))
		).toEqual([
			'shared/note.md:3 first.md',
			'shared/part.md:4 step.md',
			`${URL}:3 far.md`,
			':6 own.md'
		]);
	});

	it('takes the place of a link in the section that holds it', async () => {
		const words = 'word '.repeat(100);
		write({
			'docs/index.md': `# Start\n\n## One\n\n${words}[a](gone.md)\n\n## Two\n\n${words}[a](gone.md)\n`
		});
		expect(places(await indexCheckout(async () => ({ problem: 'none' })))).toEqual([
			':5 gone.md',
			':9 gone.md'
		]);
	});
});
