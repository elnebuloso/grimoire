<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import type { QueryFormAnswer } from '#lib/server/query-form.js';
	import Markdown from './Markdown.svelte';

	/** What a question found, to read: each hit with the way to where it stands. */
	let {
		question,
		answer,
		showAllHref,
		publicOnly
	}: {
		question: string;
		answer: QueryFormAnswer;
		/** Back to the sources. */
		showAllHref: string;
		/** Set for a visitor while internal sources were left out. */
		publicOnly?: { loginHref: string };
	} = $props();

	const title = $derived.by(() => {
		if (answer.hits.length > 0) return m.query_answer_hits({ count: answer.hits.length });
		return answer.skipped.length > 0 ? m.query_answer() : m.query_answer_none();
	});

	/** What was searched in place of an unknown word, said in brackets behind it. */
	function instead(searchedAs?: string): string {
		if (!searchedAs) return '';
		const said = searchedAs.endsWith('*')
			? m.query_searched_as_start({ start: searchedAs.slice(0, -1) })
			: m.query_searched_as({ word: searchedAs });
		return ` (${said})`;
	}

	// Three hits together are nearly always higher than the window, two mostly fit into it.
	const LINKS_FROM = 3;
	const severalSources = $derived(new Set(answer.hits.map(({ source }) => source)).size > 1);
	const names = $derived(
		answer.hits.map(({ source, titlePath }) => [source, ...titlePath].join('\n'))
	);
	// The `id` of each heading, after the hit and not its position: who opens a shared link may search
	// other sources. An `id` holds no spaces, and a page may give two sections the same one.
	const anchors = $derived.by(() => {
		const taken: string[] = [];
		for (const { id } of answer.hits) {
			let anchor = id.replace(/\s/g, '+');
			while (taken.includes(anchor)) anchor += '+';
			taken.push(anchor);
		}
		return taken;
	});

	let heading = $state<HTMLHeadingElement>();
	/** The heading of the hit the address names. */
	function namedHit(): HTMLElement | null {
		const named = anchors.find((anchor) => location.hash === `#${encodeURIComponent(anchor)}`);
		return named ? document.getElementById(named) : null;
	}
	// The answer takes the place of the sources: the focus leads there, and a screen reader says so.
	function focusAnswer() {
		(namedHit() ?? heading)?.focus({ preventScroll: true });
	}
	$effect(focusAnswer);
	// SvelteKit can take going back to the same answer for a navigation, which ends by resetting the focus.
	afterNavigate(({ type }) => {
		if (type === 'popstate') focusAnswer();
	});

	// Going back from hit to hit restores where one had scrolled to, which may be another hit, and
	// takes the focus away.
	function onhashchange() {
		focusAnswer();
		namedHit()?.scrollIntoView();
	}
</script>

<svelte:window {onhashchange} />

<div class="head">
	<h2 tabindex="-1" bind:this={heading}>{title}</h2>
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
	<a href={showAllHref}>{m.query_show_sources()}</a>
</div>

{#if publicOnly}
	<p class="notice">
		{m.query_public_only()}
		<!-- A full request, as for the login in the top menu. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
		<a href={publicOnly.loginHref} data-sveltekit-reload>{m.query_log_in()}</a>
	</p>
{/if}

{#if answer.leftOut.length > 0}
	<p class="notice">{m.query_left_out({ words: answer.leftOut.join(', ') })}</p>
{/if}

{#if answer.unknown.length > 0}
	<p class="notice warn">
		{publicOnly ? m.query_unknown_public() : m.query_unknown()}
		{#each answer.unknown as { word, searchedAs }, index (word)}{index > 0 ? ', ' : ''}<strong
				>{word}</strong
			>{instead(searchedAs)}{/each}
	</p>
{/if}

{#if answer.hits.length === 0}
	{#if answer.skipped.length > 0}
		<p class="muted">{m.query_none_fit({ count: answer.skipped.length })}</p>
	{:else if answer.leftOut.length === 0}
		<p class="muted">{m.query_nothing_found({ question: question.trim() })}</p>
	{/if}
{:else}
	{#if answer.hits.length >= LINKS_FROM}
		<!-- The space before a source is for who hears the link: between the two it would be underlined. -->
		<nav aria-label={m.query_hit_links()}>
			<ul>
				{#each answer.hits as hit, index (index)}
					<li>
						<a href="#{encodeURIComponent(anchors[index])}"
							><span class="path">{hit.titlePath.join(' › ')}</span>{#if severalSources}<span
									class="from">{` ${hit.source}`}</span
								>{/if}{#if names.indexOf(names[index]) !== names.lastIndexOf(names[index])}<span
									class="from">{` ${anchors[index]}`}</span
								>{/if}</a
						>
					</li>
				{/each}
			</ul>
		</nav>
	{/if}
	<!-- By index: the parts of a split section share one address. -->
	{#each answer.hits as hit, index (index)}
		<article>
			<h3 id={anchors[index]} tabindex="-1">{hit.titlePath.join(' › ')}</h3>
			<p class="from">{hit.source}</p>
			<Markdown nodes={hit.content} />
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- outside this site -->
			<a href={hit.href} rel="external" aria-describedby={anchors[index]}
				>{hit.onSite ? m.query_read_on_site() : m.query_open_file()}</a
			>
		</article>
	{/each}
	{#if answer.skipped.length > 0}
		<p class="muted">{m.query_skipped({ count: answer.skipped.length })}</p>
	{/if}
{/if}
{#if answer.skipped.length > 0}
	<ul>
		{#each answer.skipped as { titlePath, source, href }, index (index)}
			<li>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- outside this site -->
				<a {href} rel="external">{titlePath.join(' › ')}</a>
				<span class="from">{source}</span>
			</li>
		{/each}
	</ul>
{/if}
{#if answer.hits.length > 0 || answer.skipped.length > 0}
	<details>
		<summary>{m.query_raw()}</summary>
		<pre>{answer.raw}</pre>
	</details>
{/if}

<style>
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--s4);
	}
	h2:focus {
		outline: none;
	}
	p {
		overflow-wrap: anywhere;
	}
	article {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		gap: var(--s2);
		padding-bottom: var(--s5);
		border-bottom: 1px solid var(--line);
	}
	h3 {
		font-size: var(--fs-7);
		overflow-wrap: anywhere;
	}
	ul {
		display: grid;
		gap: var(--s2);
		list-style: none;
		overflow-wrap: anywhere;
	}
	nav ul {
		columns: 15rem;
		display: block;
		margin-bottom: calc(-1 * var(--s2));
		font-size: var(--fs-5);
		line-height: 1.25;
	}
	nav li {
		break-inside: avoid;
		padding-bottom: var(--s2);
	}
	nav .path {
		margin-inline-end: var(--s1);
	}
	/* In one piece, and not underlined with the title. */
	nav .from {
		display: inline-block;
		margin-inline-end: var(--s1);
	}
	p + ul {
		margin-top: calc(-1 * var(--s3));
	}
	li a {
		margin-inline-end: var(--s2);
	}
	.from {
		color: var(--muted);
		font-size: var(--fs-5);
	}
	details pre {
		margin-top: var(--s2);
	}
</style>
