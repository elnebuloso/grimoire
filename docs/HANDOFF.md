# Handoff

## Where we stand

- **1.17.0 is ready and not released on purpose.** A push to `main` releases by itself, so push only on the owner's word.
  Lint, tests, e2e, benchmark, image and its smoke test were green; after that only docs and backlog changed. Until the
  release two crashes stay in production: the search on Start, and the overview with overlapping sources.
- The Impeccable rounds and the design rules are finished (TASK-453, TASK-454). The owner wants no second pass.

## Next, in the owner's order

1. **Rebuild local development around one instance.** The owner and the agent work with the same one, so the owner sees
   what the agent sees. The agent sets it up afresh at any time by seeding; the owner then only logs in again.
   - Today there are two: `make dev` (port 5173, `app/.env`, database `app/data/grimoire.db`) and the agent environment
     (port 5174, `app/.agent/`, `make agent-start|stop|reset|many-sources`, `scripts/agent-env.sh`, `scripts/agent-seed.ts`).
   - The owner's database held nothing worth keeping: it was missing, and `make dev` created an empty one that asks for the
     setup. Ask before overwriting it if it has accounts by then.
   - The separation is written down in many places: `.claude/rules/index.md` ("Agent environment": never `make dev`),
     `.claude/memory/trying-by-hand.md`, `browser.mjs` and the briefs in `.claude/skills/impeccable-rounds/` (port 5174 and
     the logins), `Makefile`, README.
   - To settle first: which port, settings and logins stay; where the identity provider mock and the mail catcher start;
     whether a reset warns the owner, who may be looking at the page.
   - Traps: tests, lint, builds and message changes make the dev server reload or hang, which then hits the owner too; five
     wrong passwords block an account until a restart; the e2e tests keep their own servers.
   - `/setup` needs an empty database. The script for a second, empty instance lay in the scratchpad of the session only.
2. **The release, on the owner's word.** The commits stay as they are, not squashed. Afterwards a short summary stands on
   top of the release text, the generated list folded below it (`<details>`); adjust `.claude/memory/release-notes.md`.
   It has to say:
   - the new menu and wide layout, white light scheme, language and theme in the footer
   - sources in a panel, created in two steps, synced and paused from the row menu; cancelling a sync
   - dead links with their line; admins see which key and whose asked a question without a result
   - invitations with a role; the address is typed before a user with API keys is deleted
   - API keys renamed and filtered; answers begin with links to their hits
   - a form sent after the session ended no longer reports success; a password set by a mailed link ends the wait
   - **Updating:** migrations 0012 to 0016, back up first, as 1.16.0 does not start with a migrated database; sources with
     dead links are indexed again once; an exclusion that matches no page is now a sync warning
3. **The backlog with the owner:** nine ideas of low priority, TASK-374 to 377, 393 to 396 and 420.

## Open decisions (owner)

- The shortened handbook, above all `admin.md`, was not looked at yet.
- Short or long description of a source, on hold. Favoured: a textarea with up to 2000 characters, no migration; care for
  line breaks in `sources` of `agent/operations.ts`, in llms.txt and in the table on Start.
- TASK-420 only once a source with includes across directories hits the indexing deadline. Major upgrades (`croner` 11,
  TypeScript 7, `vitest` 5, paraglide 3) and measuring wrong source picks only on the owner's word.
- `INSTANCE_TITLE` in the owner's `app/.env` reads "knowlege"; they were told.
- The GitLab token in the marketplace address in `~/.claude/settings.json` was printed into a log; they were asked to
  renew it.
- `.claude/rules/browser.md` may move to the charter. Their personal browser rule is deleted, so other projects have none.

## Decided, don't reopen

- The decisions 1 to 21 in the notes of TASK-454, and `.impeccable/critique/ignore.md`.
- No page is skipped after an indexing crash; the 1 MB skip stays. No own heap limit for the indexing child.
- A cancelled commit is not synced again by the schedule. Language and theme are cookies of the browser.

## Watch out

- **Disk:** `D:` had 17 GB free; below 10 GB stop. Docker builds of other projects fill it, not grimoire.
- e2e and benchmark fail when other projects build at the same time: look at the load, then rerun alone.
- Never tried: a real screen reader, other browsers than Chrome, real identity providers, an instance without mail in the
  browser, hits that link to a real documentation site, the handbook's commands for Kubernetes and backup.
- The agent instructions are at 995 of 999 characters (`operations.spec.ts`).

## Proposed rules (ask the owner)

- `.claude/memory/trying-by-hand.md`, "Gotchas": "After a start the dev server compiles a page on its first visit, for
  several seconds. A click before that does nothing: open each page once and wait about 3 s before scripting clicks."
- Same place: "`make lint`, `make test`, a build and a message change rewrite the Paraglide files: the running dev server
  reloads once per file, hangs for a minute and drops running syncs. Restart it instead of looking for a bug."
- `.claude/memory/testing.md`, "What a run costs": "Nothing beside `make benchmark` and `make e2e`: time limits fail under
  load, also that of other projects. Rerun a failed one alone before believing it."
- `.claude/memory/testing.md`, "E2E files": "`getByLabel(/^Text/)` finds no checkbox or radio of `ChoiceField`, whose label
  starts with white space: use `getByRole('radio', { name: /^Text/ })`."

## Working with the owner

- German, short, plain words; one question at a time, as A or B with a recommendation. They prefer the simplest version
  and ask what something is good for. Recommend critically, and ask only when unsure.
- Show looks as images, dark first. Source, commits, tasks, docs and release notes in English.
