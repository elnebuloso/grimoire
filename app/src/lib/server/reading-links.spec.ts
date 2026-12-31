import { describe, expect, it } from 'vitest';
import { documentationUrl, knownFileUrl, repositoryFileUrl, repositoryUrl } from './reading-links';

describe('repositoryUrl', () => {
	it('drops the credentials and the .git of a clone URL', () => {
		expect(repositoryUrl('https://bot:secret@gitlab.example.com/a/docs.git')).toBe(
			'https://gitlab.example.com/a/docs'
		);
		expect(repositoryUrl('https://github.com/acme/docs/')).toBe('https://github.com/acme/docs');
	});
});

describe('repositoryFileUrl', () => {
	it.each([
		['https://github.com/acme/docs.git', 'https://github.com/acme/docs/blob/main/docs/a.md'],
		[
			'https://gitlab.acme.example/x/docs',
			'https://gitlab.acme.example/x/docs/-/blob/main/docs/a.md'
		],
		['https://bitbucket.org/acme/docs', 'https://bitbucket.org/acme/docs/src/main/docs/a.md'],
		['https://codeberg.org/acme/docs', 'https://codeberg.org/acme/docs/src/branch/main/docs/a.md'],
		['https://git.acme.example/acme/docs.git', 'https://git.acme.example/acme/docs']
	])('of %s', (gitUrl, expected) => {
		expect(repositoryFileUrl(gitUrl, 'main', 'docs/a.md')).toBe(expected);
	});

	it('encodes what would end the path, and keeps the slashes of a branch', () => {
		expect(repositoryFileUrl('https://github.com/a/b', 'release/2', './docs/50 % off?.md')).toBe(
			'https://github.com/a/b/blob/release/2/docs/50%20%25%20off%3F.md'
		);
	});
});

describe('knownFileUrl', () => {
	it('names a file without the credentials of the clone URL', () => {
		expect(knownFileUrl('https://bot:secret@github.com/a/b.git', 'main', 'docs/a.md')).toBe(
			'https://github.com/a/b/blob/main/docs/a.md'
		);
	});

	it.each([
		['https://github.com/a/b', 'https://github.com/a/b/blob/main/docs/a.md?plain=1#L7'],
		['https://gitlab.com/a/b', 'https://gitlab.com/a/b/-/blob/main/docs/a.md?plain=1#L7'],
		[
			'https://gitea.example.com/a/b',
			'https://gitea.example.com/a/b/src/branch/main/docs/a.md?display=source#L7'
		],
		['https://bitbucket.org/a/b', 'https://bitbucket.org/a/b/annotate/main/docs/a.md#lines-7']
	])('leads to a line of the text at %s', (gitUrl, expected) => {
		expect(knownFileUrl(gitUrl, 'main', 'docs/a.md', 7)).toBe(expected);
	});

	it.each(['https://git.acme.example/a/b.git', 'javascript://github/%0aalert(1)', 'no address'])(
		'knows no address of a file at %s',
		(gitUrl) => {
			expect(knownFileUrl(gitUrl, 'main', 'docs/a.md')).toBeUndefined();
		}
	);
});

describe('documentationUrl', () => {
	it.each([
		['guides/setup.md', 'install', 'https://docs.example.com/platform/guides/setup/#install'],
		['guides/index.md', null, 'https://docs.example.com/platform/guides/'],
		['README.md', null, 'https://docs.example.com/platform/'],
		['index.md', 'start', 'https://docs.example.com/platform/#start']
	])('of %s', (file, anchor, expected) => {
		expect(documentationUrl('https://docs.example.com/platform', file, anchor)).toBe(expected);
		expect(documentationUrl('https://docs.example.com/platform/', file, anchor)).toBe(expected);
	});
});
