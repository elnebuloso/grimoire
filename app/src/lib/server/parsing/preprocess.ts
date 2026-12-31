import { parse as parseYaml } from 'yaml';
import { visit, SKIP } from 'unist-util-visit';
import type { Definition, Link, Root, RootContent } from 'mdast';
import { parseMarkdown, stringifyMarkdown } from './markdown.ts';

export interface PreprocessedPage {
	title?: string;
	description?: string;
	tags: string[];
	markdown: string;
	/** Every relative link and link definition of `markdown`, in its order. */
	links: WrittenLink[];
}

/** A link as its author wrote it. */
export interface WrittenLink {
	/** The address as Markdown reads it. */
	url: string;
	/** The address as it stands in the file, escapes and entities included. */
	written: string;
	/** The line it stands on, counted from 1, in the Markdown given to `preprocessPage`. */
	line: number;
}

/** A line of text, and the line of the page it comes from. */
interface Line {
	text: string;
	from: number;
}

// As MkDocs reads it: spaces may follow the opening dashes, and `...` may close it as in YAML.
const FRONTMATTER = /^---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m;
const ADMONITION = /^(?:!!!|\?\?\?\+?)\s+([\w-]+)(?:\s+[\w-]+)*?(?:\s+"(.*)")?\s*$/;
const CONTENT_TAB = /^===[+!]?\s+"(.*)"\s*$/;
const FENCE = /^(`{3,}|~{3,})/;
const INDENT = /^( {4}|\t)/;
const NOT_A_PARAGRAPH = /^(\s|`{3}|~{3}|[-*+]\s|\d+[.)]\s|\||#|>)/;
// `[^<>]`, not `[^>]`: from an unclosed tag the search stops at the next `<` instead of running to
// the end of the page, which made a page of unclosed tags take minutes.
const HTML_IMAGE = /<img\b[^<>]*>/gi;
const HTML_ALT = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;
const HTML_PICTURE_SOURCE = /<source\b[^<>]*>/gi;

/**
 * Turns a Markdown page into plain Markdown for agents: frontmatter becomes metadata, MkDocs/Zensical
 * admonitions and content tabs become blockquotes and labelled paragraphs, image URLs and HTML
 * comments are dropped. Plain Markdown passes through with its content unchanged.
 * Throws when the frontmatter is not valid YAML.
 */
export function preprocessPage(source: string): PreprocessedPage {
	// MkDocs reads pages as `utf-8-sig`: a byte order mark would hide the frontmatter.
	const { metadata, body, bodyLine } = splitFrontmatter(source.replace(/^\uFEFF/, ''));
	const lines = convertBlocks(
		body.split('\n').map((text, index) => ({ text, from: bodyLine + index }))
	);
	const text = joined(lines);
	const tree = parseMarkdown(text);
	// Before images go: a link around one loses the positions that tell how it was written.
	const written = new Map<Link | Definition, WrittenLink>();
	visitLinks(tree, (node) => {
		// A page must not be lost for the line of a link.
		if (!node.position) return;
		written.set(node, {
			url: node.url,
			written: writtenAddress(node, text) ?? node.url,
			line: lines[node.position.start.line - 1].from
		});
	});
	dropImagesInHeadings(tree);
	dropImageUrlsAndComments(tree);
	const links: WrittenLink[] = [];
	visitLinks(tree, (node) => {
		const link = written.get(node);
		if (link) links.push(link);
	});
	return { ...metadata, markdown: stringifyMarkdown(tree), links };
}

const SCHEME_OR_ABSOLUTE = /^([a-z][a-z\d+.-]*:|\/)/i;

/** Calls `found` for every node that holds a relative address, in document order. */
export function visitLinks(tree: Root | RootContent, found: (node: Link | Definition) => void) {
	visit(tree, (node) => {
		if (node.type !== 'link' && node.type !== 'definition') return;
		if (!SCHEME_OR_ABSOLUTE.test(node.url)) found(node);
	});
}

const LINK_ADDRESS = /^\]\(\s*(?:<([^>\n]*)>|([^\s<][^\s]*?)(?=\s|\)$))/;
const DEFINITION_ADDRESS = /^\[(?:\\.|[^\]\\])*\]:\s*(?:<([^>\n]*)>|(\S+))/;

// mdast has the address only with its escapes and entities resolved.
function writtenAddress(node: Link | Definition, text: string): string | undefined {
	const end = node.position!.end.offset!;
	const start = node.position!.start.offset!;
	if (node.type === 'definition') {
		const match = DEFINITION_ADDRESS.exec(text.slice(start, end));
		return match?.[1] ?? match?.[2];
	}
	const textEnd = node.children.at(-1)?.position?.end.offset ?? start + 1;
	const match = LINK_ADDRESS.exec(text.slice(textEnd, end));
	return match?.[1] ?? match?.[2];
}

function joined(lines: Line[]): string {
	return lines.map((line) => line.text).join('\n');
}

function splitFrontmatter(source: string) {
	const match = FRONTMATTER.exec(source);
	if (!match || match.index !== 0) return { metadata: { tags: [] }, body: source, bodyLine: 1 };

	// MkDocs (PyYAML) and Hugo keep the last value of a repeated key instead of rejecting the page
	const data: unknown = parseYaml(match[1], { uniqueKeys: false }) ?? {};
	const fields = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
	return {
		metadata: {
			title: typeof fields.title === 'string' ? fields.title : undefined,
			description: typeof fields.description === 'string' ? fields.description : undefined,
			tags: Array.isArray(fields.tags) ? fields.tags.map(String) : []
		},
		body: source.slice(match[0].length),
		bodyLine: match[0].split('\n').length
	};
}

// Runs on text, not on the syntax tree: the 4-space indented body of an admonition or tab
// would otherwise be parsed as an indented code block.
function convertBlocks(lines: Line[]): Line[] {
	const output: Line[] = [];
	let openFence: string | undefined;

	for (let i = 0; i < lines.length; i++) {
		const { text: line, from } = lines[i];
		const fence = FENCE.exec(line)?.[1];

		if (openFence) {
			output.push(lines[i]);
			if (
				fence &&
				fence[0] === openFence[0] &&
				fence.length >= openFence.length &&
				line.trim() === fence
			) {
				openFence = undefined;
			}
			continue;
		}
		if (fence) {
			openFence = fence;
			output.push(lines[i]);
			continue;
		}

		const admonition = ADMONITION.exec(line);
		const tab = CONTENT_TAB.exec(line);
		if (!admonition && !tab) {
			output.push(lines[i]);
			continue;
		}

		const { body, nextIndex } = readIndentedBody(lines, i + 1);
		i = nextIndex - 1;
		const content = convertBlocks(body);
		const blank = { text: '', from };

		if (admonition) {
			const label = admonitionLabel(admonition[1], admonition[2]);
			output.push(blank, ...quote(label, content, from), blank);
		} else {
			output.push(blank, { text: `**${tab![1]}:**`, from }, blank, ...content, blank);
		}
	}
	return output;
}

function readIndentedBody(lines: Line[], start: number) {
	let end = start;
	while (end < lines.length && (lines[end].text.trim() === '' || INDENT.test(lines[end].text)))
		end++;
	while (end > start && lines[end - 1].text.trim() === '') end--;
	const body = lines
		.slice(start, end)
		.map(({ text, from }) => ({ text: text.replace(INDENT, ''), from }));
	return { body, nextIndex: end };
}

// Like MkDocs: no title shows the capitalized type, an empty title "" shows none.
function admonitionLabel(type: string, title: string | undefined): string | undefined {
	if (title === undefined) return type.charAt(0).toUpperCase() + type.slice(1);
	return title || undefined;
}

function quote(label: string | undefined, content: Line[], from: number): Line[] {
	const lines = [...content];
	if (label) {
		const tag = `**${label}:**`;
		if (lines.length > 0 && !NOT_A_PARAGRAPH.test(lines[0].text))
			lines[0] = { ...lines[0], text: `${tag} ${lines[0].text}` };
		else lines.unshift({ text: tag, from }, { text: '', from });
	}
	return lines.map((line) => ({ ...line, text: line.text === '' ? '>' : `> ${line.text}` }));
}

// Python-Markdown's toc builds the anchor from a heading's text, and an image's alt text is no
// text there: kept, it would change the anchor and every link to it. A link left empty goes too.
function dropImagesInHeadings(tree: Root) {
	visit(tree, 'heading', (heading) => {
		visit(heading, (node, index, parent) => {
			if (!parent || index === undefined) return;
			// A raw `<img>` too, which a badge of a fixed size usually is.
			if (node.type === 'html') node.value = node.value.replace(HTML_IMAGE, '');
			const empty = node.type === 'html' && node.value.trim() === '';
			if (node.type !== 'image' && node.type !== 'imageReference' && !empty) return;
			parent.children.splice(index, 1);
			return [SKIP, index];
		});
		// A link holding only an image is empty once the image is gone.
		heading.children = heading.children.filter(
			(child) =>
				!((child.type === 'link' || child.type === 'linkReference') && child.children.length === 0)
		);
		return SKIP;
	});
}

function dropImageUrlsAndComments(tree: Root) {
	visit(tree, (node, index, parent) => {
		if (!parent || index === undefined) return;
		const siblings = parent.children as RootContent[];

		if (node.type === 'image' || node.type === 'imageReference') {
			if (!node.alt) {
				siblings.splice(index, 1);
				return [SKIP, index];
			}
			siblings[index] = { type: 'text', value: node.alt };
			return;
		}

		if (node.type === 'html') {
			const value = withoutComments(node.value)
				.replace(HTML_IMAGE, (tag) => HTML_ALT.exec(tag)?.slice(1).find(Boolean) ?? '')
				.replace(HTML_PICTURE_SOURCE, '');
			if (value.trim() === '') {
				siblings.splice(index, 1);
				return [SKIP, index];
			}
			node.value = value;
		}
	});
}

// Found by position, not by a pattern: a lazy pattern searched to the end of the page again from
// every `<!--` that is never closed.
function withoutComments(html: string): string {
	let kept = '';
	let at = 0;
	for (;;) {
		const start = html.indexOf('<!--', at);
		const end = start < 0 ? -1 : html.indexOf('-->', start + 4);
		if (end < 0) return kept + html.slice(at);
		kept += html.slice(at, start);
		at = end + 3;
	}
}
