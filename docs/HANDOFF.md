# Handoff

## Where we stand

- **1.16.0 is released** with its release notes summary: the audit of 2026-11-09 (TASK-411 …
  TASK-419, all Done) and required-field markers in the source settings (TASK-410).
- Nothing is in progress.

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
- **`ConfirmDialog` with `password`** renders the field only while the dialog is open: a hidden
  required field of the form would fail the validity check that opens the dialog.
- **`deleteStaleIndex` on the unchanged path of a sync** is safe only because the queue chains
  the runs of one source and `syncSource` has no caller outside the queue. Keep it that way.
- **Search lookups run on rowid ranges per source**, cached per `index_generation`; every write of
  pages/snippets must go through `replaceSourceIndex`.
- **`--changed` misses `sync.spec.ts`** for changes in `index-source.ts` / `index-pages.ts` (the
  child loads them outside Vite): run it by name.
- **A new field on `IndexJob`** also goes into `scripts/image-smoke.sh`; `make image && make
  image-smoke` before the push.
- **`backlog cleanup` is interactive** and cannot be driven from the agent's shell; the owner runs
  it.
- **`make test TEST="<file> -t '<two words>'"` breaks** on the space; filter by one word.
- **Benchmark** takes ~12 min, timing is noisy; rerun one documentation with
  `cd app && BENCHMARK=1 TZ=UTC LANG=C npx vitest --run --project=benchmark -t "^fastapi "`.
- **Playwright MCP screenshots** only below the repository (`.playwright-mcp/`).
- **Not bugs, decided on purpose:** visitors see internal source names and stats on the start page
  (ADR 0012); "Did not fit" / "Not in any searched source" / "Found in other sources" come on top
  of the token budget; OIDC-only accounts need a password before linking, exporting or making
  admins; exclusions do not apply to includes; API keys need no password to create.
- **The agent instructions are at 995 of 999 characters** (`operations.spec.ts`).
- **The agent environment is stopped.** `make agent-start`, then `make agent-reset`.

## Working with the owner

- Replies in German, short. Source, commits, tasks, docs and release notes in English.
- Per task: targeted tests plus `make format`, local commit. Before a push: `make lint`,
  `make test`, `make e2e`; findings get their own commit.
- A fix to a feature not released yet is committed as that feature's `feat`, not `fix`.
- Push only on the owner's word. A `feat`/`fix`/`perf` push is a release: afterwards write the
  summary per `.claude/memory/release-notes.md` with `gh release edit`.
- `.claude/rules/agent-plugin-charter/` comes from a plugin, never edit it.
