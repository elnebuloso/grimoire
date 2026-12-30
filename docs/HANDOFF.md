# Handoff

## Where we stand

- **1.16.0 is released** with its release notes summary: the audit of 2026-11-09 (TASK-411 …
  TASK-419, all Done) and required-field markers in the source settings (TASK-410).
- **Not pushed yet:** the commits after `origin/main` hold three fixes, a `feat(mcp)`, the reworked rules and
  the new logo. Pushing cuts a release (1.17.0 expected). Two of the fixes are crashes that very likely hit production:
  the search on Start since 1.10.0, the Management overview with overlapping sources since 0.14.0. So push before
  the redesign ships. Run
  `make lint`, `make test`, `make e2e` first.

## Next: redesign of the UI

- **Read `docs/ux/DESIGN.md` first**, from the top; section 8 has the order of work and the traps. The clickable draft
  is `docs/ux/entwurf/index.html`. Both are ignored by git and exist only on this machine.
- The design is agreed with the owner, no code of the app is changed for it yet, and there are no tasks.
- The new logo is in `docs/brand/logo/`; the app, the README and the handbook still show the old one.
- First step: cut the work into Backlog tasks along section 8 and show them to the owner.

## Open decisions (owner)

- **Short / long description of a source, on hold, the owner is thinking it over.** The goal: help
  an agent tell whether a documentation fits and whether it is on the right track. Agreed so far:
  no separate long-description page in the search index (it would compete with real content). The
  favoured option is the existing short description as a textarea with up to 2000 characters (the
  `description` column is `TEXT`, so no migration). If it comes, three places need care: `sources`
  in `agent/operations.ts` prints `- slug: description` on one line (collapse line breaks), the
  llms.txt `> description` blockquote needs `>` per line, and the start page
  (`routes/+page.svelte`) needs a line clamp.
- **TASK-420** (read include targets as single blobs): build only once a monorepo source with
  includes across directories shows up or hits the indexing deadline.
- **Spikes TASK-374 … TASK-377 and TASK-393 … TASK-396**, **measuring wrong source picks** (needs production
  `missed_queries`: read-only script or DB copy), **major upgrades** (`croner` 11 first, then
  TypeScript 7 spike, `vitest` 5 no longer has to wait, `@inlang/paraglide-js` 3 last; `@types/node`
  stays 24): all only on the owner's word.

## Decided, don't reopen

- **No page is skipped after an indexing crash**; the 1 MB skip (`MAX_PAGE_BYTES`) stays, and it
  now counts a page together with its includes.
- **No own heap limit for the indexing child**: Node 24 sizes the heap to about half the cgroup
  limit; any future limit may only lower it.

## Watch out

- **New skill `.claude/skills/ponytail-audit-to-backlog-tasks/`**: kept generic on purpose (no
  grimoire specifics); the owner moves it to `~/.claude/skills/` later. Not yet run for real.
- **`backlog cleanup` is interactive** and cannot be driven from the agent's shell; the owner runs
  it.
- **Not bugs, decided on purpose:** visitors see internal source names and stats on the start page
  (ADR 0012); "Did not fit" / "Not in any searched source" / "Found in other sources" come on top
  of the token budget; OIDC-only accounts need a password before linking, exporting or making
  admins; exclusions do not apply to includes; API keys need no password to create.
- **The agent instructions are at 995 of 999 characters** (`operations.spec.ts`).
- **The agent environment** may still run with data left by the UX review: `make agent-reset` first. After a restart its
  sync begins with the first page view.

## Working with the owner

- Replies in German, very short, one small question at a time, best as A or B with a recommendation. Show looks as an
  image or in the browser, dark first; the draft is there for that.
- Compare a look with similar products (context7.com) before proposing it.
- Source, commits, tasks, docs and release notes in English.
- Per task: targeted tests plus `make format`, local commit. Before a push: `make lint`,
  `make test`, `make e2e`; findings get their own commit.
- A fix to a feature not released yet is committed as that feature's `feat`, not `fix`.
- Push only on the owner's word. A `feat`/`fix`/`perf` push is a release: afterwards write the
  summary per `.claude/memory/release-notes.md` with `gh release edit`.
- `.claude/rules/agent-plugin-charter/` comes from a plugin, never edit it.
