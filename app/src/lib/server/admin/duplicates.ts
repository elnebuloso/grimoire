import { matchesGlob } from 'node:path';

/** What decides whether two sources hold the same documentation; the branch does not. */
export interface SourceLocation {
	gitUrl: string;
	path: string;
	exclusions: string[];
}

/** `duplicate`: the same repository and path. `overlap`: one path lies inside the other. */
export type Overlap = 'duplicate' | 'overlap';

/**
 * The repository a Git URL names, written one way: host and path in lower case, without the
 * default port, a trailing `.git` or trailing slashes. Git hosts treat the path without case.
 */
export function repositoryKey(gitUrl: string): string {
	let url: URL;
	try {
		url = new URL(gitUrl.trim());
	} catch {
		return gitUrl.trim().toLowerCase();
	}
	// `URL` lowers the host and drops the default port of the protocol itself.
	const path = url.pathname
		.toLowerCase()
		.replace(/\/+$/, '')
		.replace(/\.git$/, '')
		.replace(/\/+$/, '');
	return `${url.host}${path}`;
}

/** A directory of the repository written one way; the empty string is the whole repository. */
export function directoryKey(path: string): string {
	return path
		.trim()
		.split('/')
		.filter((part) => part !== '' && part !== '.')
		.join('/');
}

/** Whether `a` and `b` index the same pages, or some of them; undefined when they do not. */
export function compareSources(a: SourceLocation, b: SourceLocation): Overlap | undefined {
	if (repositoryKey(a.gitUrl) !== repositoryKey(b.gitUrl)) return undefined;
	return compareDirectories(
		{ path: directoryKey(a.path), exclusions: a.exclusions },
		{ path: directoryKey(b.path), exclusions: b.exclusions }
	);
}

/** The exclusion that ends the overlap of the paths `a` and `b`, and which of the two needs it. */
export function resolvingExclusion(a: string, b: string): { outer: 'a' | 'b'; pattern: string } {
	const pathA = directoryKey(a);
	const pathB = directoryKey(b);
	const [outer, inner] = contains(pathA, pathB) ? (['a', pathB] as const) : (['b', pathA] as const);
	// `matchesGlob` knows no escaping: `?` stands for a bracket in the name of a directory.
	return { outer, pattern: `${inner.replace(/[[\]{}()]/g, '?')}/**` };
}

/** Every pair of `sources` that are duplicates or overlap, in the order of the list. */
export function findOverlaps<Source extends SourceLocation>(
	sources: Source[]
): { kind: Overlap; first: Source; second: Source }[] {
	// Only sources of one repository can overlap: pairs are compared within those groups, not
	// across hundreds of sources.
	const byRepository = new Map<string, (Directory & { index: number })[]>();
	sources.forEach((source, index) => {
		const key = repositoryKey(source.gitUrl);
		const directory = {
			index,
			path: directoryKey(source.path),
			exclusions: source.exclusions
		};
		const group = byRepository.get(key);
		if (group) group.push(directory);
		else byRepository.set(key, [directory]);
	});
	const pairs: { kind: Overlap; first: number; second: number }[] = [];
	for (const directories of byRepository.values()) {
		directories.forEach((first, position) => {
			for (const second of directories.slice(position + 1)) {
				const kind = compareDirectories(first, second);
				if (kind) pairs.push({ kind, first: first.index, second: second.index });
			}
		});
	}
	return pairs
		.toSorted((a, b) => a.first - b.first || a.second - b.second)
		.map(({ kind, first, second }) => ({ kind, first: sources[first], second: sources[second] }));
}

/** A directory of one repository, its `path` written as `directoryKey` does. */
interface Directory {
	path: string;
	exclusions: string[];
}

function compareDirectories(a: Directory, b: Directory): Overlap | undefined {
	if (a.path === b.path) return 'duplicate';
	if (contains(a.path, b.path)) return excludes(a.exclusions, b.path) ? undefined : 'overlap';
	if (contains(b.path, a.path)) return excludes(b.exclusions, a.path) ? undefined : 'overlap';
	return undefined;
}

function contains(outer: string, inner: string): boolean {
	return outer === '' || inner.startsWith(`${outer}/`);
}

// An exclusion is a glob over the repository path of each file, not a directory. It covers the
// directory when it matches a page right inside it and one nested deeper, as `docs/api/**` does
// and `docs/api/*.md` does not.
function excludes(exclusions: string[], directory: string): boolean {
	const pages = [`${directory}/page.md`, `${directory}/section/page.md`];
	return exclusions.some((pattern) => pages.every((page) => matchesGlob(page, pattern)));
}
