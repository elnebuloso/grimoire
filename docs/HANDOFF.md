# Handoff

## Where we stand

- **1.16.0 is released, everything since then is local on purpose:** the owner releases it with the new UI (1.17.0
  expected). Until then two crashes stay in production: the search on Start since 1.10.0, the Management overview with
  overlapping sources since 0.14.0.
- **The milestone "Night blue UI" is finished.** Each of its tasks has notes on what was decided on the way.

## Next, in the owner's order

1. **TASK-447, the documentation.** The task has the notes. First settle the audiences in `.werkbank.yaml` with the owner:
   it names one, "Endnutzer, Betreiber", for a handbook with five roles. Then write with `/werkbank:write-documentation`.
   The UI names in the handbook were checked and are right; it is the length and the detail that has to go.
2. **TASK-442 … TASK-446, left from the UX review.** Suggested: 446 and 445 first (small), then 443, 444, 442.
   443 and 444 need a migration each; 444 also a new indexing and `make benchmark`. Handbook changes follow the
   style TASK-447 sets.
3. **The release, on the owner's word**, at the end or any time in between:
   - The owner clarifies the logo first: nobody searched for similar protected marks (`docs/brand/logo/guidelines.md`).
   - `make image && make image-smoke`: last run at TASK-433, before migrations 0012 and 0013. Then `make lint`, `make test`,
     `make e2e`.
   - The summary has to say: the new menu, sources in the panel and created in two steps, invitations with a role; the
     migrations (an older version does not start with a migrated database, so back up first); an exclusion that matches no
     page is now a sync warning, so existing sources may show up under "Housekeeping" after their next indexing.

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

- **`make dev` migrates the owner's own database** at its next start; going back to 1.16.0 then needs a backup.
- **Unproven:** hits on Start link to a documentation site at the address MkDocs and Zensical give by default. Not tried on a
  real site; a site with `use_directory_urls: false` gets dead links (the handbook says so).
- **Not measured:** a question of a limited key that misses something is searched a second time, for the record only
  (`agentQuery`).
- **Not tested:** nothing with a screen reader; changing a key that already has a public source chosen.
- **Not bugs, decided on purpose:** visitors see internal source names and page counts on Start (ADR 0016); "Did not fit" /
  "Not in any searched source" / "Found in other sources" come on top of the token budget; OIDC-only accounts need a password
  before linking, exporting or inviting and making admins; exclusions do not apply to includes; API keys need no password to
  create; a sign-up through an allowed domain gives no role, even with an admin invitation waiting; a sync the schedule
  starts while a page is open shows there only after the next page load; the page count of a new source leaves out
  directories linked by a symlink.
- **The agent instructions are at 995 of 999 characters** (`operations.spec.ts`).
- **Skill `.claude/skills/ponytail-audit-to-backlog-tasks/`** is generic on purpose; the owner moves it to
  `~/.claude/skills/` later. Not yet run for real.
- **`backlog cleanup` is interactive**: the owner runs it.

## Proposed rules (not written yet, ask the owner)

- For `.claude/memory/trying-by-hand.md`, under "Gotchas":
  "After `make agent-start` the dev server compiles a page on its first visit, for several seconds. A click before that does
  nothing, and `networkidle` may time out: open each page once and wait about 3 s before scripting clicks, or a working
  feature looks broken."
- For the same place:
  "`make lint`, `make test`, `make format` after a message change and a build rewrite the Paraglide files, and the running
  dev server reloads once per file: it hangs for a minute and drops running syncs (`ENOENT … grimoire-sync-…`). Restart the
  agent environment afterwards instead of looking for a bug."
- For `.claude/memory/testing.md`, under "What a run costs":
  "Nothing beside `make benchmark`: its time and memory checks fail under load. Rerun a failed one alone before believing
  it. The same goes for `make e2e`, whose server has 60 s to start."
- For `.claude/memory/testing.md`, under "E2E files":
  "`getByLabel(/^Text/)` finds no checkbox or radio of `ChoiceField`, whose label starts with white space: use
  `getByRole('radio', { name: /^Text/ })`."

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
