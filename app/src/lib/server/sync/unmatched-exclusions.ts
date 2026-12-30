// The warnings of a sync are texts; the page that saved an exclusion names it from them.
const WARNING = /^exclusion "(.+)" matches no page$/s;

export function unmatchedExclusionWarning(pattern: string): string {
	return `exclusion "${pattern}" matches no page`;
}

/** The exclusions that `warnings` say match no page. */
export function unmatchedExclusions(warnings: string[]): string[] {
	return warnings.flatMap((warning) => WARNING.exec(warning)?.[1] ?? []);
}
