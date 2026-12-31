import type { Definition, FootnoteDefinition, Heading, Nodes, Root, RootContent } from 'mdast';
import { toString } from 'mdast-util-to-string';
import { visit, SKIP } from 'unist-util-visit';
import { parseMarkdown, stringifyMarkdown } from './markdown.ts';
import { visitLinks, type PreprocessedPage, type WrittenLink } from './preprocess.ts';
import { pythonMarkdownSlugify, type Slugify } from './slugs.ts';

export interface Snippet {
	/** Undefined for the overview snippet, which has no heading of its own. */
	anchor?: string;
	/** Anchors of small subsections merged into this snippet. */
	aliases: string[];
	titlePath: string[];
	/** Which part of its section this is, counted from 1, when the section was split. */
	part: number;
	parts: number;
	file: string;
	/** Markdown of the section without its own heading line. */
	content: string;
	tokens: number;
	/** The links of `content` as their author wrote them. */
	links: WrittenLink[];
}

export interface ChunkedPage {
	title: string;
	/** Anchor of the `#` heading that became the title; MkDocs renders it, but it is no snippet. */
	titleAnchor?: string;
	description?: string;
	snippets: Snippet[];
}

interface Section {
	heading?: Heading;
	title: string;
	anchor?: string;
	aliases: string[];
	nodes: RootContent[];
	children: Section[];
}

const MIN_TOKENS = 50;
const MAX_TOKENS = 800;

export function estimateTokens(text: string): number {
	return Math.ceil(text.length / 4);
}

/**
 * Splits a preprocessed page into snippets: one per heading, small sections merged into their
 * parent, large ones split at block boundaries. Anchors match the page MkDocs renders with the
 * given slug function.
 */
export function chunkPage(
	page: PreprocessedPage,
	/** Path relative to the source path, e.g. `deploy.md`. */
	file: string,
	slugify: Slugify = pythonMarkdownSlugify
): ChunkedPage {
	const tree = parseMarkdown(page.markdown);
	const written = matchLinks(tree, page.links);
	const definitions = takeDefinitions(tree);
	const nodes = tree.children;
	// Every heading in document order, those inside an admonition or a list too: MkDocs anchors
	// and counts them all, though only top-level ones start a snippet.
	const headings: Heading[] = [];
	visit(tree, 'heading', (heading) => {
		headings.push(heading);
	});
	const anchors = assignAnchors(headings, slugify);

	const root: Section = { title: 'Overview', aliases: [], nodes: [], children: [] };
	const stack: { depth: number; section: Section }[] = [{ depth: 0, section: root }];
	let firstH1: string | undefined;
	let titleAnchor: string | undefined;

	for (const node of nodes) {
		if (node.type !== 'heading') {
			const section = stack[stack.length - 1].section;
			section.nodes.push(node);
			// A heading nested in the block is no snippet of its own; a link to it lands here.
			visit(node, 'heading', (heading) => {
				const anchor = anchors.get(heading);
				if (anchor) section.aliases.push(anchor);
			});
			continue;
		}
		if (node.depth === 1 && firstH1 === undefined && stack.length === 1) {
			firstH1 = toString(node, { includeHtml: false });
			titleAnchor = anchors.get(node);
			continue;
		}
		while (stack[stack.length - 1].depth >= node.depth) stack.pop();
		const section: Section = {
			heading: node,
			title: toString(node, { includeHtml: false }),
			anchor: anchors.get(node),
			aliases: [],
			nodes: [],
			children: []
		};
		stack[stack.length - 1].section.children.push(section);
		stack.push({ depth: node.depth, section });
	}

	const firstParagraph = root.nodes.find((node) => node.type === 'paragraph');
	const description =
		page.description ?? (firstParagraph && toString(firstParagraph, { includeHtml: false }));
	const title = page.title ?? firstH1 ?? file.replace(/\.md$/, '');

	mergeSmallSections(root);
	const snippets: Snippet[] = [];
	collectSnippets(root, [title], file, { definitions, written }, snippets);
	return { title, titleAnchor, description: description || undefined, snippets };
}

// Written and parsed again, a page has the same links in the same order. Should one be missing, the
// next few are tried: searching all of them for each link took quadratic time on a page of links.
const LINKS_AHEAD = 20;

function matchLinks(tree: Root, links: WrittenLink[]): Map<Nodes, WrittenLink> {
	const matched = new Map<Nodes, WrittenLink>();
	let next = 0;
	visitLinks(tree, (node) => {
		const ahead = links.slice(next, next + LINKS_AHEAD).findIndex((link) => link.url === node.url);
		if (ahead === -1) return;
		matched.set(node, links[next + ahead]);
		next += ahead + 1;
	});
	return matched;
}

/**
 * The anchor of every heading, as Python-Markdown makes them: ids from attribute lists (`{#id}`)
 * are reserved first, then every heading in document order gets its slug, made unique with `_1`,
 * `_2`.
 */
export function assignAnchors(headings: Heading[], slugify: Slugify): Map<Heading, string> {
	const customIds = new Map(headings.map((heading) => [heading, takeAttributeListId(heading)]));
	const used = new Set([...customIds.values()].filter((id) => id !== undefined));
	const anchors = new Map<Heading, string>();
	// Per taken slug, the suffix to try next: counting up from `_1` again for every repeat of the
	// same heading took quadratic time.
	const nextSuffix = new Map<string, number>();

	for (const heading of headings) {
		const customId = customIds.get(heading);
		if (customId) {
			anchors.set(heading, customId);
			continue;
		}
		let anchor = slugify(toString(heading, { includeHtml: false }));
		if (!anchor || used.has(anchor)) {
			const numbered = /^(.*)_(\d+)$/.exec(anchor);
			const base = numbered ? numbered[1] : anchor;
			let suffix = nextSuffix.get(anchor) ?? (numbered ? Number(numbered[2]) + 1 : 1);
			while (used.has(`${base}_${suffix}`)) suffix++;
			nextSuffix.set(anchor, suffix + 1);
			anchor = `${base}_${suffix}`;
		}
		used.add(anchor);
		anchors.set(heading, anchor);
	}
	return anchors;
}

/** Removes a trailing `{#id .class}` from the heading text and returns its id. */
function takeAttributeListId(heading: Heading): string | undefined {
	const last = heading.children.at(-1);
	if (last?.type !== 'text') return undefined;
	// By hand rather than `/\s*\{([^}]*)\}\s*$/`, which retries from every position and so takes
	// time quadratic in the length of the heading.
	const text = last.value.trimEnd();
	if (!text.endsWith('}')) return undefined;
	const inner = text.slice(0, -1);
	const open = inner.indexOf('{', inner.lastIndexOf('}') + 1);
	// attr_list reads braces as attributes only after a space: `Map{key}` is heading text.
	if (open < 1 || inner[open - 1] !== ' ') return undefined;
	const attributes = inner.slice(open + 1);
	last.value = last.value.slice(0, open).trimEnd();
	return /#([^\s}]+)/.exec(attributes)?.[1];
}

function mergeSmallSections(section: Section) {
	section.children.forEach(mergeSmallSections);
	const kept: Section[] = [];
	for (const child of section.children) {
		if (child.children.length > 0 || tokensOf(child.nodes) >= MIN_TOKENS) {
			kept.push(child);
			continue;
		}
		section.nodes.push(child.heading!, ...child.nodes);
		section.aliases.push(child.anchor!, ...child.aliases);
	}
	section.children = kept;
}

// Definitions and footnotes usually sit at the end of a page, far from the sections that use them,
// and a snippet is delivered alone: each one gets its own copy of the ones it references. Keyed by
// type and identifier: a footnote `[^1]` and a link definition `[1]` are different things.
type Definitions = Map<string, Definition | FootnoteDefinition>;

function takeDefinitions(tree: Root): Definitions {
	const definitions: Definitions = new Map();
	visit(tree, (node, index, parent) => {
		if (node.type !== 'definition' && node.type !== 'footnoteDefinition') return;
		const key = `${node.type}:${node.identifier}`;
		if (!definitions.has(key)) definitions.set(key, node);
		parent!.children.splice(index!, 1);
		return [SKIP, index!];
	});
	return definitions;
}

function definitionsUsedBy(nodes: RootContent[], definitions: Definitions) {
	const used: Definitions = new Map();
	// A footnote brought along can reference further definitions, which come along too.
	const pending: RootContent[] = [...nodes];
	for (let node = pending.shift(); node; node = pending.shift()) {
		visit(node, (reference) => {
			const type =
				reference.type === 'linkReference'
					? 'definition'
					: reference.type === 'footnoteReference'
						? 'footnoteDefinition'
						: undefined;
			if (!type) return;
			const key = `${type}:${(reference as { identifier: string }).identifier}`;
			const definition = definitions.get(key);
			if (!definition || used.has(key)) return;
			used.set(key, definition);
			if (definition.type === 'footnoteDefinition') pending.push(definition);
		});
	}
	return [...used.values()];
}

function collectSnippets(
	section: Section,
	titlePath: string[],
	file: string,
	page: { definitions: Definitions; written: Map<Nodes, WrittenLink> },
	out: Snippet[],
	anchorsAbove: string[] = []
) {
	const path = [...titlePath, section.title];
	const parts = splitAtBlocks(section.nodes);
	const aliases = [...anchorsAbove, ...section.aliases];

	parts.forEach((part, index) => {
		const root: Root = {
			type: 'root',
			children: [...part, ...definitionsUsedBy(part, page.definitions)]
		};
		const content = stringifyMarkdown(root);
		const links: WrittenLink[] = [];
		visitLinks(root, (node) => {
			const link = page.written.get(node);
			if (link) links.push(link);
		});
		out.push({
			anchor: section.anchor,
			aliases,
			titlePath: path,
			part: index + 1,
			parts: parts.length,
			file,
			content,
			tokens: estimateTokens(content),
			links
		});
	});

	// A heading with only subheadings below it has no snippet of its own, but MkDocs renders its
	// anchor: the first subsection answers to it, so links to it and `read` find that.
	const passedOn = parts.length === 0 && section.anchor ? [...aliases, section.anchor] : [];
	section.children.forEach((child, index) => {
		const childPath = section.heading ? path : titlePath;
		collectSnippets(child, childPath, file, page, out, index === 0 ? passedOn : []);
	});
}

// Code blocks, tables and lists are single nodes, so cutting between nodes never splits them.
function splitAtBlocks(nodes: RootContent[]): RootContent[][] {
	const parts: RootContent[][] = [];
	let current: RootContent[] = [];
	let currentTokens = 0;

	for (const node of nodes) {
		const tokens = tokensOf([node]);
		if (current.length > 0 && currentTokens + tokens > MAX_TOKENS) {
			parts.push(current);
			current = [];
			currentTokens = 0;
		}
		current.push(node);
		currentTokens += tokens;
	}
	if (current.length > 0) parts.push(current);
	return parts;
}

function tokensOf(nodes: RootContent[]): number {
	return estimateTokens(stringifyMarkdown({ type: 'root', children: nodes }));
}
