# Handoff

## Where we stand

- **1.16.0 is released** with its release notes summary: the audit of 2026-11-09 (TASK-411 …
  TASK-419, all Done) and required-field markers in the source settings (TASK-410).
- **Not pushed, on purpose:** the owner releases everything together with the new UI (1.17.0 expected). The commits after
  `origin/main` hold three fixes, a `feat(mcp)`, the reworked rules and the new logo. Until then two crashes stay in
  production: the search on Start since 1.10.0, the Management overview with overlapping sources since 0.14.0.

## Next: the new UI, milestone "Night blue UI" (TASK-421 … TASK-441)

- **The tasks hold everything agreed with the owner** and name their dependencies. Start with TASK-421 (ADR) and TASK-422
  (`docs/DESIGN.md` in the format of Google's DESIGN.md, which Impeccable reads from `docs/`), then TASK-423.
- **What words cannot show:** the clickable draft, `python3 -m http.server 5190 --bind 127.0.0.1 --directory
  docs/ux/entwurf`. `docs/ux/DESIGN.md` has the decisions with their reasons and the checklist of the UX review.
- **`docs/ux/` is ignored by git and exists only on this machine.** TASK-441 deletes it at the end, after asking the owner.
- No code of the app is changed for the new design yet.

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
