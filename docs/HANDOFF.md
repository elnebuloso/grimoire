# Handoff

## Where we stand

- **1.16.0 is released.** Everything since then is local on purpose: the owner releases it together with the new UI
  (1.17.0 expected). Until then two crashes stay in production: the search on Start since 1.10.0, the Management overview
  with overlapping sources since 0.14.0.
- **Milestone "Night blue UI" is built:** TASK-421 … TASK-440 are done, each with notes on what was decided on the way.
- **TASK-441 is open for one step:** the owner looks at what is left of the UX review (list in the notes of TASK-441), then
  `docs/ux/` is deleted together with its lines in `.gitignore` and here. It is not in Git, so it is gone for good.

## Before the release

- **Two migrations** (0012 role of an invitation, 0013 scope of a query without results): an older version does not start
  with a database that has them.
- **The release notes need** the changed menu, the steps for a new source, and what is under "Watch out" below.
- **The mark was not searched for similar protected logos** (`docs/brand/logo/guidelines.md`): remind the owner.
- `make lint`, `make test`, `make e2e`, and `make image && make image-smoke`, after the last change.

## Open decisions (owner)

- **Short / long description of a source, on hold.** The goal: help an agent tell whether a documentation fits. No separate
  page in the search index. Favoured: the short description as a textarea with up to 2000 characters (`description` is
  `TEXT`, no migration). Then three places need care: `sources` in `agent/operations.ts` (collapse line breaks), the
  llms.txt blockquote (`>` per line), the table on Start in `routes/+page.svelte` (line clamp).
- **TASK-420** (read include targets as single blobs): only once a monorepo source with includes across directories shows up
  or hits the indexing deadline.
- **Spikes TASK-374 … TASK-377 and TASK-393 … TASK-396**, **measuring wrong source picks** (needs production
  `missed_queries`: read-only script or DB copy), **major upgrades** (`croner` 11 first, then TypeScript 7 spike, `vitest` 5
  no longer has to wait, `@inlang/paraglide-js` 3 last; `@types/node` stays 24): all only on the owner's word.

## Decided, don't reopen

- **No page is skipped after an indexing crash**; the 1 MB skip (`MAX_PAGE_BYTES`) stays and counts a page with its includes.
- **No own heap limit for the indexing child**: Node 24 sizes the heap to about half the cgroup limit; any future limit may
  only lower it.

## Watch out

- **Unproven:** hits on Start link to a documentation site at the address MkDocs and Zensical give by default. Not tried on a
  real site; a site with `use_directory_urls: false` gets dead links (the handbook says so).
- **For the release notes:** an exclusion that matches no page is now a sync warning, so existing sources may show up under
  "Needs attention" after their next indexing.
- **Not tried by hand:** setup, password reset and invitation pages after the change of the form errors (specs and e2e only),
  and nothing with a screen reader.
- **Not bugs, decided on purpose:** visitors see internal source names and page counts on Start (ADR 0016); "Did not fit" /
  "Not in any searched source" / "Found in other sources" come on top of the token budget; OIDC-only accounts need a password
  before linking, exporting or making admins; exclusions do not apply to includes; API keys need no password to create.
- **The agent instructions are at 995 of 999 characters** (`operations.spec.ts`).
- **Entries of queries without results from before 0013** do not know what their key could read.
- **A sync the schedule starts while a page is open** shows there only after the next page load.
- **Skill `.claude/skills/ponytail-audit-to-backlog-tasks/`** is generic on purpose; the owner moves it to
  `~/.claude/skills/` later. Not yet run for real.
- **`backlog cleanup` is interactive**: the owner runs it.

## Proposed rules (not written yet, ask the owner)

- For `.claude/memory/trying-by-hand.md`, under "Gotchas":
  "After `make agent-start` the dev server compiles a page on its first visit, for several seconds. A click before that does
  nothing, and `networkidle` may time out: open each page once and wait about 3 s before scripting clicks, or a working
  feature looks broken."

## Working with the owner

- Replies in German, short, one small question at a time, best as A or B with a recommendation. Say in plain words what a
  long check is for before starting it. Show looks as an image or in the browser, dark first.
- Compare a look with similar products (context7.com) before proposing it.
- Source, commits, tasks, docs and release notes in English.
- Per task: targeted tests plus `make format`, local commit. Before a push: `make lint`, `make test`, `make e2e`; findings get
  their own commit.
- A fix to a feature not released yet is committed as that feature's `feat`, not `fix`.
- Push only on the owner's word. A `feat`/`fix`/`perf` push is a release: afterwards write the summary per
  `.claude/memory/release-notes.md` with `gh release edit`.
- `.claude/rules/agent-plugin-charter/` comes from a plugin, never edit it.
