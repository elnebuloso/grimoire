# Handoff

## Where we stand

- **1.16.0 is released.** Everything since then is local on purpose: the owner releases it together with the new UI
  (1.17.0 expected). Until then two crashes stay in production: the search on Start since 1.10.0, the Management overview
  with overlapping sources since 0.14.0.
- **Milestone "Night blue UI": TASK-421 … TASK-430 are done.** Each task has notes on what was decided on the way.

## Next: TASK-431, then TASK-432 … TASK-441

- **TASK-431** (create a source in steps): today a new source opens in the panel with all four sections open.
  `SourceSettingsForm` has the fields, `SourceSettingsFooter` the buttons outside the form (`form="source-settings"`).
- **TASK-432** (status, pages, history in the panel): the tabs already show in the panel, with their old content. "Sync now"
  sits in the panel's head on every tab. An address without a tab still means Status, while names in the list lead to Edit.
- **TASK-436:** `/manage/duplicates` is gone; the overview lists all duplicates in full until this task ranks them.
- **TASK-437:** `repositoryFileUrl()` in `app/src/lib/server/reading-links.ts` knows the file addresses of the Git hosts.
- **What words cannot show:** the clickable draft, `python3 -m http.server 5190 --bind 127.0.0.1 --directory
  docs/ux/entwurf`. Where it differs from `docs/DESIGN.md`, `docs/DESIGN.md` wins, e.g. the current tab has a line in the
  text colour, not coral. The checklist of the UX review in `docs/ux/DESIGN.md` is not ticked off yet.
- **`docs/ux/` is ignored by git and exists only on this machine.** TASK-441 deletes it at the end, after asking the owner.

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
