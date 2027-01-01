# Handoff

## Where we stand

- **1.16.0 is released, everything since then is local on purpose:** the owner releases it with the new UI (1.17.0
  expected). Until then two crashes stay in production: the search on Start since 1.10.0, the Management overview with
  overlapping sources since 0.14.0.
- **Done:** cancelling a sync (TASK-442), the wide frame, Start and the list pages (TASK-448 to TASK-450), Impeccable
  with `docs/PRODUCT.md` and `docs/DESIGN.md` (TASK-451, TASK-452), the Impeccable rounds through all eight areas with the
  three features the owner approved (TASK-454), the places that broke the design rules (TASK-453), the README.
- **The last full run was green** on f5ae713: lint, 2050 tests, 37 e2e, benchmark.
- **The logo is settled:** it stays, for recognising an open source project; registers were not searched.

## Next, in the owner's order

1. **The release, on the owner's word.** A push to `main` releases by itself once CI is green. Before it: `make image`,
   `make image-smoke`, `make lint`, `make test`, `make e2e`, `make benchmark` after the last change. Afterwards a short
   summary stands on top of the release, the generated list folded below it (`<details>`); adjust
   `.claude/memory/release-notes.md` to that.
   The summary has to say:
   - the new menu and wide layout, a white light scheme, language and theme in the footer
   - sources in a panel, created in two steps, synced and paused from the row menu; cancelling a sync
   - dead links with their line; admins see which key and whose asked a question without a result
   - invitations with a role; the address is typed before a user with API keys is deleted
   - API keys renamed, and filtered by expired, expiring soon and unused; answers with links to their hits
   - a form sent after the session ended no longer reports success; a password set by a mailed link ends the wait after
     wrong ones
   - **Updating:** the migrations 0012 to 0016 (an older version does not start with a migrated database, so back up
     first); sources with dead links are indexed again once; an exclusion that matches no page is now a sync warning
2. **The backlog with the owner:** nine ideas of low priority, TASK-374 to TASK-377, TASK-393 to TASK-396 and TASK-420.

## Open decisions (owner)

- **Not looked at yet by the owner:** the shortened handbook, `admin.md` above all, where most was cut.
- **An existing overlap** still shows without the line that resolves it on the Status tab; only the form offers it
  (TASK-445 asked for no more).
- **Short / long description of a source, on hold.** The goal: help an agent tell whether a documentation fits. No separate
  page in the search index. Favoured: the short description as a textarea with up to 2000 characters (`description` is
  `TEXT`, no migration). Then three places need care: `sources` in `agent/operations.ts` (collapse line breaks), the
  llms.txt blockquote (`>` per line), the table on Start in `routes/+page.svelte` (line clamp).
- **TASK-420** (read include targets as single blobs): only once a monorepo source with includes across directories shows up
  or hits the indexing deadline.
- **Spikes TASK-374 … TASK-377 and TASK-393 … TASK-396**, **measuring wrong source picks** (needs production
  `missed_queries`: read-only script or DB copy), **major upgrades** (`croner` 11 first, then TypeScript 7 spike, `vitest` 5
  no longer has to wait, `@inlang/paraglide-js` 3 last; `@types/node` stays 24): all only on the owner's word.
- **The GitLab token in the marketplace address of `thoemo`** in the owner's `~/.claude/settings.json` was printed into a
  session log: they were asked to renew it.

## Decided, don't reopen

- **The design decisions of the rounds** are in the notes of TASK-454 (numbers 1 to 21) and, for critics, in
  `.impeccable/critique/ignore.md`. No area reached the 36 points wanted; the best was 32, none has a P0 or P1. The owner
  wants no second pass.

- **No page is skipped after an indexing crash**; the 1 MB skip (`MAX_PAGE_BYTES`) stays and counts a page with its includes.
- **No own heap limit for the indexing child**: Node 24 sizes the heap to about half the cgroup limit; any future limit may
  only lower it.

- **A cancelled commit is not synced again by the schedule**, only by a new commit, "Sync now" or changed settings.
- **Language and theme are cookies of the browser**, not saved with the account.

## Watch out

- **Not tried for the new interface:** a real screen reader, browsers other than Chrome, real identity providers (only a
  mock), a real password manager, an instance without a mail server in the browser.

- **`make dev` migrates the owner's own database** at its next start; going back to 1.16.0 then needs a backup.
- **Paused sources keep dead links without a line** until "Sync now" or a new commit: the migration leaves them alone.
- **Lines on Git hosts:** Bitbucket shows Markdown only rendered, so its links open the blame view on purpose. Tried on
  public files of GitLab and Bitbucket; for Gitea only that the line anchors are in the page, for GitHub from its
  documentation; Codeberg blocked the check.
- **Never seen in a browser:** a dead link from an included file, a question whose key was revoked, more than three keys
  on one question. Specs cover the data.
- **Old bookmarks into the handbook:** some sections moved to `configuration.md`, `sync-errors.md` and `agent-api.md`; the
  pages kept their addresses. The commands for Docker, Kubernetes, backup and import were taken over without running them,
  the settings for GitLab, Entra and Google without checking them again.
- **Unproven:** hits on Start link to a documentation site at the address MkDocs and Zensical give by default. Not tried on a
  real site; a site with `use_directory_urls: false` gets dead links (the handbook says so).
- **Not measured:** a question of a limited key that misses something is searched a second time, for the record only
  (`agentQuery`).
- **Not tested:** changing a key that already has a public source chosen.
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
- **`doctor` of Impeccable keeps two remarks that are no drift:** the length of `docs/DESIGN.md`, and `projectRoots` in
  `.impeccable/config.json`, which has to stay.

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
