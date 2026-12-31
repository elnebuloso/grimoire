<script lang="ts">
	import type { RootContent } from 'mdast';
	import { m } from '#lib/paraglide/messages.js';
	import { isWebUrl } from '#lib/source-fields.js';

	/**
	 * Parsed Markdown as text to read, built from its nodes: HTML in it shows as text and never runs.
	 * A link that is no web address, such as one to a page by its ID, shows as text too.
	 */
	let { nodes }: { nodes: RootContent[] } = $props();
</script>

{#snippet children(nodes: RootContent[])}
	{#each nodes as node, index (index)}{@render one(node)}{/each}
{/snippet}

{#snippet one(node: RootContent)}
	{#if node.type === 'text' || node.type === 'html'}{node.value}
	{:else if node.type === 'inlineCode'}<code>{node.value}</code>
	{:else if node.type === 'code'}<pre><code>{node.value}</code></pre>
	{:else if node.type === 'paragraph'}<p>{@render children(node.children)}</p>
	{:else if node.type === 'heading'}<p class="heading">{@render children(node.children)}</p>
	{:else if node.type === 'strong'}<strong>{@render children(node.children)}</strong>
	{:else if node.type === 'emphasis'}<em>{@render children(node.children)}</em>
	{:else if node.type === 'delete'}<s>{@render children(node.children)}</s>
	{:else if node.type === 'link' && isWebUrl(node.url)}<a href={node.url} rel="external"
			>{@render children(node.children)}</a
		>
	{:else if node.type === 'list'}
		<svelte:element this={node.ordered ? 'ol' : 'ul'} start={node.start ?? undefined}>
			{#each node.children as item, index (index)}<li>{@render children(item.children)}</li>{/each}
		</svelte:element>
	{:else if node.type === 'blockquote'}<blockquote>{@render children(node.children)}</blockquote>
	{:else if node.type === 'table'}
		<!-- Focusable, so a keyboard can scroll it. A group: a region each would crowd the landmarks. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table" role="group" aria-label={m.markdown_table()} tabindex="0">
			<table>
				<tbody>
					{#each node.children as row, rowIndex (rowIndex)}
						<tr>
							{#each row.children as cell, index (index)}
								{#if rowIndex === 0}<th scope="col">{@render children(cell.children)}</th>
								{:else}<td>{@render children(cell.children)}</td>{/if}
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else if node.type === 'break'}<br />
	{:else if node.type === 'thematicBreak'}<hr />
	{:else if node.type === 'image'}{node.alt ?? ''}
	{:else if 'children' in node}{@render children(node.children)}
	{/if}
{/snippet}

<div class="markdown">{@render children(nodes)}</div>

<style>
	.markdown {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--s3);
		max-width: 72ch;
		overflow-wrap: anywhere;
	}
	.heading,
	th {
		font-weight: 600;
	}
	ul,
	ol {
		display: grid;
		gap: var(--s1);
		padding-inline-start: var(--s5);
	}
	blockquote {
		display: grid;
		gap: var(--s2);
		margin: 0;
		padding-inline-start: var(--s4);
		border-inline-start: 2px solid var(--line);
	}
	.table {
		overflow-x: auto;
		/* Else a cell shrinks to single letters before the table scrolls. */
		overflow-wrap: break-word;
	}
	hr {
		width: 100%;
		border: 0;
		border-top: 1px solid var(--line);
	}
</style>
