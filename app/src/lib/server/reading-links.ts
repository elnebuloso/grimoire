import { posix } from 'node:path';
import { isWebUrl } from '#lib/source-fields.js';
import { redactUrl } from './redact-url.js';

// Where people read what an agent finds: the documentation site of a source, or its repository.

/** The page of a repository on its Git host. */
export function repositoryUrl(gitUrl: string): string {
	return redactUrl(gitUrl.trim())
		.replace(/\/+$/, '')
		.replace(/\.git$/, '');
}

/**
 * How a Git host names a file on a branch, told by its host name: self-hosted instances usually
 * carry the name of the product. Undefined for any other host.
 */
function filePrefix(host: string): string | undefined {
	if (host.includes('gitlab')) return '-/blob/';
	if (host.includes('github')) return 'blob/';
	if (host === 'bitbucket.org') return 'src/';
	if (host === 'codeberg.org' || /gitea|forgejo/.test(host)) return 'src/branch/';
	return undefined;
}

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

/** A file on its Git host, or the repository where the host's addresses are not known. */
export function repositoryFileUrl(gitUrl: string, branch: string, file: string): string {
	return knownFileUrl(gitUrl, branch, file) ?? repositoryUrl(gitUrl);
}

/**
 * What leads to a line: every host shows Markdown rendered, without lines, unless it is asked for
 * the text. Bitbucket shows the text of a Markdown file only beside who wrote each line.
 */
function atLine(address: string, prefix: string, line: number): string {
	if (prefix === 'src/') return `${address}#lines-${line}`;
	return `${address}?${prefix === 'src/branch/' ? 'display=source' : 'plain=1'}#L${line}`;
}

/** A file on its Git host, at `line` if given; undefined where the host's addresses are not known. */
export function knownFileUrl(
	gitUrl: string,
	branch: string,
	file: string,
	line?: number | null
): string | undefined {
	const repository = repositoryUrl(gitUrl);
	// An imported source may hold any text here, and a `javascript:` link would run on a click.
	if (!isWebUrl(repository)) return undefined;
	const prefix = filePrefix(new URL(repository).hostname);
	if (!prefix) return undefined;
	const path = `${encodePath(branch)}/${encodePath(posix.normalize(file).replace(/^\/+/, ''))}`;
	if (!line) return `${repository}/${prefix}${path}`;
	const view = prefix === 'src/' ? 'annotate/' : prefix;
	return atLine(`${repository}/${view}${path}`, prefix, line);
}

/**
 * A section on the documentation site, at the address MkDocs and Zensical give it by default:
 * `guides/setup.md` is the directory `guides/setup/`, an `index.md` or `README.md` its own.
 */
export function documentationUrl(docsUrl: string, file: string, anchor: string | null): string {
	const page = file.replace(/\.md$/, '').replace(/(^|\/)(index|README)$/, '$1');
	const directory = page === '' || page.endsWith('/') ? page : `${page}/`;
	const url = new URL(docsUrl);
	url.search = '';
	url.pathname = `${url.pathname.replace(/\/+$/, '')}/${encodePath(directory)}`;
	url.hash = anchor ?? '';
	return url.href;
}
