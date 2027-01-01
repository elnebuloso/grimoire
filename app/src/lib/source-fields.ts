/** The path of a source as it is stored: `docs` and `docs/` are the same directory. */
export function repositoryPath(path: string): string {
	return path.trim().replace(/\/+$/, '');
}

/** Who reads a source: the key of any user, or anyone without a key. */
export const VISIBILITIES = ['internal', 'public'] as const;
export type Visibility = (typeof VISIBILITIES)[number];

function isVisibility(value: unknown): value is Visibility {
	return VISIBILITIES.includes(value as Visibility);
}

/** The settings of a source as the source page sends them. */
export interface SourceFields {
	name: string;
	description: string;
	gitUrl: string;
	/** Empty for none. */
	docsUrl: string;
	branch: string;
	path: string;
	/** One glob pattern per line. */
	exclusions: string;
	schedule: string;
	visibility: Visibility;
	username: string;
}

export const NEW_SOURCE_FIELDS: SourceFields = {
	name: '',
	description: '',
	gitUrl: '',
	docsUrl: '',
	branch: 'main',
	path: '',
	exclusions: '',
	schedule: '',
	visibility: 'internal',
	username: ''
};

/** The same settings as stored: optional ones are null rather than empty, exclusions a list. */
export interface StoredSourceFields {
	name: string;
	description: string;
	gitUrl: string;
	/** Where the documentation is published as a site; null when not given. */
	docsUrl: string | null;
	branch: string;
	path: string;
	exclusions: string[];
	schedule: string | null;
	paused: boolean;
	visibility: Visibility;
	username: string | null;
}

/** The form fields that show a stored source. */
export function toSourceFields(source: StoredSourceFields): SourceFields {
	return {
		name: source.name,
		description: source.description,
		gitUrl: source.gitUrl,
		docsUrl: source.docsUrl ?? '',
		branch: source.branch,
		path: source.path,
		exclusions: source.exclusions.join('\n'),
		schedule: source.schedule ?? '',
		visibility: source.visibility,
		username: source.username ?? ''
	};
}

export function readSourceFields(data: FormData): SourceFields {
	const field = (name: string) => String(data.get(name) ?? '');
	const visibility = data.get('visibility');
	return {
		name: field('name'),
		description: field('description'),
		gitUrl: field('gitUrl'),
		docsUrl: field('docsUrl'),
		branch: field('branch'),
		path: field('path'),
		exclusions: field('exclusions'),
		schedule: field('schedule'),
		// Anything but a known level is the safest one.
		visibility: isVisibility(visibility) ? visibility : 'internal',
		username: field('username')
	};
}

/**
 * Whether `url` is a web address to link to. A docs URL is checked on save, but an imported one
 * arrives as it was stored, and a `javascript:` link would run on a click.
 */
export function isWebUrl(url: string | null | undefined): url is string {
	if (!url) return false;
	try {
		const { protocol } = new URL(url);
		return protocol === 'https:' || protocol === 'http:';
	} catch {
		return false;
	}
}

/** The exclusions that end an overlap, and the source they belong in. */
export interface OverlapFix {
	/** The name of another source; undefined for the one in the form. */
	source?: string;
	exclusions: string[];
}

/** The exclusions `text`, one per line, with those of `exclusions` it does not hold yet. */
export function addExclusions(text: string, exclusions: string[]): string {
	const lines = text.split('\n').map((line) => line.trim());
	return [...new Set([...lines.filter(Boolean), ...exclusions])].join('\n');
}
