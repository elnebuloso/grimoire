import { posix } from 'node:path';

export interface IncludePage {
	/** Path of the page relative to the repository root, e.g. `docs/deploy.md`. */
	path: string;
	/** Path of the source relative to the repository root, e.g. `docs/`. */
	sourcePath: string;
}

/** Consecutive lines of the resolved Markdown that stand one after the other in one file, too. */
export interface LineRun {
	/** The first of them in the resolved Markdown, counted from 1. */
	from: number;
	/** The file relative to the repository root, or the URL, they come from. */
	path: string;
	/** The line of the first one there, counted from 1. */
	line: number;
}

/** A line of text and where it comes from. */
interface Line {
	text: string;
	path: string;
	line: number;
}

export interface IncludeResult {
	markdown: string;
	/** Where each line of `markdown` comes from, in order. */
	origins: LineRun[];
	warnings: string[];
	/** Include targets outside the source path, found or not, relative to the repository root. */
	outsideSourcePath: string[];
	/** URL includes `readUrl` had nothing for yet; fetch them and resolve again. */
	pendingUrls: string[];
}

/** Returns the content of a file relative to the repository root, or undefined if it does not exist. */
export type ReadFile = (path: string) => string | undefined;
/** The size of a file in bytes; undefined when it is not there. */
export type SizeOf = (path: string) => number | undefined;

/** A fetched URL include: its content, or why there is none. */
export type UrlContent = { content: string } | { problem: string };

/** Returns what was fetched for a URL include; undefined while it has not been fetched yet. */
export type ReadUrl = (url: string) => UrlContent | undefined;

const URL_TARGET = /^https?:\/\//i;

// Fan-out without a cycle (ten includes of a file that includes another ten times, six levels
// deep) multiplies a page into gigabytes; anyone who can push to a docs branch could take the
// server down with it. A real page with all its includes stays far below this.
export const MAX_INCLUDED_CHARACTERS = 1_000_000;

// Same notation as pymdownx.snippets: dashes of any length, nothing after the marker.
const SINGLE_LINE = /^([ \t]*)(;*)-+8<-+[ \t]+("(?:\\"|[^"\r\n])+?"|'(?:\\'|[^'\r\n])+?')\r?$/;
const BLOCK_MARKER = /^([ \t]*)(;*)-+8<-+\r?$/;
// After the file name: line ranges such as `:4:6,-2:`, or `:name` for a section.
const FIRST_RANGE = /^(?::-?[0-9]*){1,2}$/;
const LATER_RANGE = /^(?=[-0-9:])-?[0-9]*(?::-?[0-9]*)?$/;
const SECTION_NAME = /^[a-z][-_0-9a-z]*$/i;
const LINE_BREAK = /\r?\n/;
// `--8<-- [start:name]` anywhere on a line, so it may sit inside a code comment. The lookbehinds
// let a match start only where a run of `;` or `-` starts – the first match pymdownx's leading
// `^(.*?)` finds – instead of at every dash of a long run, which took quadratic time.
const SECTION_MARKER =
	/(?<!;)(;*)(?<!-)(-+8<-+[ \t]+)(\[[ \t]*(start|end)[ \t]*:[ \t]*([a-z][-_0-9a-z]*)[ \t]*\])(.*)$/i;

/**
 * Replaces pymdownx.snippets includes (`--8<-- "file.md"` and the block format) with the content
 * of the included files, resolved from the repository root like MkDocs with the default
 * `base_path`. Line ranges (`file.md:4:6`) and named sections (`file.md:name`) select part of a
 * file; section markers are removed everywhere else. Runs on raw text, so it also resolves inside
 * code fences, as MkDocs does. Missing targets, missing sections and include cycles are reported
 * as warnings and left out, and so is every include once the included text of the page exceeds
 * `MAX_INCLUDED_CHARACTERS`.
 *
 * With `sizeOf`, a file too large to fit the budget is left out without being read.
 *
 * URL includes come from `readUrl`, which is passed only when the site allows them
 * (`url_download`); a file included by URL may include further URLs only, as in pymdownx.
 */
export function resolveIncludes(
	source: string,
	page: IncludePage,
	read: ReadFile,
	readUrl?: ReadUrl,
	sizeOf?: SizeOf
): IncludeResult {
	const warnings: string[] = [];
	const outside = new Set<string>();
	const pending = new Set<string>();
	let includedCharacters = 0;
	const sourcePath = posix.normalize(page.sourcePath).replace(/\/$/, '');

	function expand(lines: Line[], chain: string[], isSection = false): Line[] {
		const output: Line[] = [];

		for (let i = 0; i < lines.length; i++) {
			const line = lines[i].text;
			const single = SINGLE_LINE.exec(line);
			const block = single ? undefined : BLOCK_MARKER.exec(line);
			const escape = single?.[2] || block?.[2];

			if (escape) {
				output.push({ ...lines[i], text: line.replace(';', '') });
				continue;
			}
			if (single) {
				const name = single[3].slice(1, -1).replace(/\\(["'])/g, '$1');
				if (!name.startsWith(';')) output.push(...include(name, single[1], chain));
				continue;
			}
			const end = block ? findBlockEnd(lines, i + 1) : -1;
			if (!block || end === -1) {
				const marker = isSection ? null : SECTION_MARKER.exec(line);
				if (!marker) output.push(lines[i]);
				else if (marker[1]) output.push({ ...lines[i], text: unescapeMarker(marker) });
				continue;
			}
			for (const entry of lines.slice(i + 1, end)) {
				const name = entry.text.trim();
				if (name === '') output.push({ ...entry, text: '' });
				else if (!name.startsWith(';')) output.push(...include(name, block[1], chain));
			}
			i = end;
		}
		return output;
	}

	function include(name: string, indent: string, chain: string[]): Line[] {
		const { file, ranges, section } = splitSelection(name);
		const isUrl = URL_TARGET.test(file.trim());
		const parent = chain.at(-1)!;
		if (!isUrl && URL_TARGET.test(parent)) {
			warnings.push(
				`${page.path}: include "${name}" in the URL include "${parent}" is not a URL, not inserted`
			);
			return [];
		}
		const target = isUrl ? file.trim() : posix.normalize(file.trim());
		if (!isUrl && (posix.isAbsolute(target) || target === '..' || target.startsWith('../'))) {
			warnings.push(`${page.path}: include "${name}" points outside the repository`);
			return [];
		}
		if (chain.includes(target)) {
			warnings.push(
				`${page.path}: include cycle ${[...chain, target].join(' → ')}, "${target}" not inserted again`
			);
			return [];
		}
		if (includedCharacters > MAX_INCLUDED_CHARACTERS) return [];
		// Even at four bytes a character, such a file exceeds the budget: it is not read at all.
		if (!isUrl && (sizeOf?.(target) ?? 0) > MAX_INCLUDED_CHARACTERS * 4) return overBudget(target);

		const content = isUrl ? fetched(target) : readLocal(target);
		if (content === undefined) return [];
		let lines = linesOf(content.replace(/\r?\n$/, ''), target);
		// Counted like pymdownx.snippets, where a final newline makes a last, empty line.
		if (ranges) lines = selectLines(linesOf(content, target), ranges);
		if (section) {
			const selected = extractSection(linesOf(content, target), section);
			if (!selected) {
				warnings.push(`${page.path}: include "${target}" has no section "${section}"`);
				return [];
			}
			lines = selected;
		}
		includedCharacters += lines.reduce((sum, line) => sum + line.text.length + 1, 0);
		if (includedCharacters > MAX_INCLUDED_CHARACTERS) return overBudget(target);
		// A selection without a line leaves an empty one.
		if (lines.length === 0) lines = linesOf('', target);
		return expand(lines, [...chain, target], section !== undefined).map((line) =>
			line.text === '' ? line : { ...line, text: indent + line.text }
		);
	}

	function overBudget(target: string): Line[] {
		includedCharacters = MAX_INCLUDED_CHARACTERS + 1;
		warnings.push(
			`${page.path}: includes exceed ${MAX_INCLUDED_CHARACTERS} characters, "${target}" and every later include not inserted`
		);
		return [];
	}

	function readLocal(target: string): string | undefined {
		if (sourcePath !== '.' && !target.startsWith(`${sourcePath}/`)) outside.add(target);
		const content = read(target);
		if (content === undefined) warnings.push(`${page.path}: include "${target}" not found`);
		return content;
	}

	function fetched(url: string): string | undefined {
		if (!readUrl) {
			warnings.push(
				`${page.path}: include "${url}" not inserted, URL includes are disabled (url_download in the site config)`
			);
			return undefined;
		}
		const result = readUrl(url);
		if (!result) {
			pending.add(url);
			return undefined;
		}
		if ('problem' in result) {
			warnings.push(`${page.path}: include "${url}" not fetched, ${result.problem}`);
			return undefined;
		}
		return result.content;
	}

	const path = posix.normalize(page.path);
	const lines = expand(linesOf(source, path), [path]);
	const markdown = lines.map((line) => line.text).join('\n');
	return {
		markdown,
		origins: lineRuns(lines),
		warnings,
		outsideSourcePath: [...outside],
		pendingUrls: [...pending]
	};
}

// Line endings go, as pymdownx strips them: a marker line ending in `\r` must still match.
function linesOf(text: string, path: string): Line[] {
	return text.split(LINE_BREAK).map((line, index) => ({ text: line, path, line: index + 1 }));
}

function lineRuns(lines: Line[]): LineRun[] {
	const runs: LineRun[] = [];
	lines.forEach(({ path, line }, index) => {
		const run = runs.at(-1);
		const continues = run?.path === path && line - run.line === index + 1 - run.from;
		if (!continues) runs.push({ from: index + 1, path, line });
	});
	return runs;
}

/** Where line `line` of the resolved Markdown comes from. */
export function originOf(origins: LineRun[], line: number): { path: string; line: number } {
	const run = origins.findLast(({ from }) => from <= line)!;
	return { path: run.path, line: run.line + line - run.from };
}

function findBlockEnd(lines: Line[], start: number): number {
	for (let i = start; i < lines.length; i++) {
		const marker = BLOCK_MARKER.exec(lines[i].text);
		if (marker && !marker[2]) return i;
	}
	return -1;
}

/**
 * Splits an include name into file and selection like pymdownx.snippets' pattern
 * `(.*?)(?:(ranges)|:(section))?$`: the file is the shortest start whose rest is a selection.
 * Parsed by hand, because that pattern takes time quadratic in the length of the name, and a
 * docs branch decides the name.
 */
function splitSelection(name: string): { file: string; ranges?: string; section?: string } {
	const parts = name.split(',');
	// Ranges after the first one follow a comma; find where the run of those at the end begins.
	let first = parts.length - 1;
	while (first > 0 && LATER_RANGE.test(parts[first])) first--;
	let offset = parts.slice(0, first).reduce((length, part) => length + part.length + 1, 0);
	for (const part of parts.slice(first)) {
		// The first range has one or two colons, so it starts at one of the last two.
		const last = part.lastIndexOf(':');
		for (const start of [part.lastIndexOf(':', last - 1), last]) {
			if (start >= 0 && FIRST_RANGE.test(part.slice(start))) {
				return { file: name.slice(0, offset + start), ranges: name.slice(offset + start) };
			}
		}
		offset += part.length + 1;
	}
	const colon = name.lastIndexOf(':');
	if (colon >= 0 && SECTION_NAME.test(name.slice(colon + 1))) {
		return { file: name.slice(0, colon), section: name.slice(colon + 1) };
	}
	return { file: name };
}

/** Ranges like `:4:6,-2:` – 1-based and inclusive, negative counts from the end, `0` means 1. */
function selectLines(lines: Line[], ranges: string): Line[] {
	const total = lines.length;
	return ranges
		.slice(1)
		.split(',')
		.flatMap((range) => {
			const [first, last] = range.split(':').map((n) => (n ? Number(n) : undefined));
			const start =
				first === undefined ? 0 : first < 0 ? clamp(total + first, total) : Math.max(0, first - 1);
			const end = last === undefined ? total : last < 0 ? clamp(total + 1 + last, total) : last;
			return lines.slice(start, end);
		});
}

function clamp(value: number, max: number): number {
	return Math.min(Math.max(value, 0), max);
}

/** The lines between `[start:name]` and `[end:name]`, or undefined if there is no such start. */
function extractSection(lines: Line[], name: string): Line[] | undefined {
	const result: Line[] = [];
	let inside = false;
	let found = false;
	for (const line of lines) {
		const marker = SECTION_MARKER.exec(line.text);
		if (marker && inside && marker[1]) {
			result.push({ ...line, text: unescapeMarker(marker) });
			continue;
		}
		if (marker && marker[5] === name) {
			if (marker[4] === 'start' && !inside) {
				inside = found = true;
				continue;
			}
			if (marker[4] === 'start') continue;
			break;
		}
		if (marker) continue;
		if (inside) result.push(line);
	}
	return found ? result : undefined;
}

function unescapeMarker(marker: RegExpExecArray): string {
	const [, escape, dashes, section, , , after] = marker;
	return marker.input.slice(0, marker.index) + escape.replace(';', '') + dashes + section + after;
}
