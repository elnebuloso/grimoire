# Handoff

## Where we stand

- **1.17.0 is ready and not released on purpose.** A push to `main` releases by itself, so push only on the owner's word.
  Lint, tests, e2e, benchmark, image and its smoke test were green; after that docs, backlog and the setup of local
  development (TASK-455, `app/vite.config.ts` too) changed: run lint, test and e2e again before the push. Until the
  release two crashes stay in production: the search on Start, and the overview with overlapping sources.
- 79 interface texts were reworded (TASK-457). `docs/DESIGN.md` and `.impeccable/design.json` still quote a few old ones as
  examples; the next `document` of the skill refreshes them.
- The Impeccable rounds and the design rules are finished (TASK-453, TASK-454). The owner wants no second pass.
- Local development is one instance, `make dev` on port 5173, shared by the owner and the agent (TASK-455). Tell the owner
  before `make dev-reset`: it logs them out. An empty instance to try `/setup` was left out.

## Next, in the owner's order

1. **The release, on the owner's word.** The commits stay as they are, not squashed. Afterwards a short summary stands on
   top of the release text, the generated list folded below it (`<details>`); adjust `.claude/memory/release-notes.md`.
   It has to say:
   - the new menu and wide layout, white light scheme, language and theme in the footer
   - sources in a panel, created in two steps, synced and paused from the row menu; cancelling a sync
   - dead links with their line; admins see which key and whose asked a question without a result
   - invitations with a role; the address is typed before a user with API keys is deleted
   - API keys renamed and filtered; answers begin with links to their hits
   - `DEFAULT_LANGUAGE` and `DEFAULT_THEME` set both for browsers in which nobody picked one; a browser that visited
     before keeps the language stored then
   - a form sent after the session ended no longer reports success; a password set by a mailed link ends the wait
   - **Updating:** migrations 0012 to 0016, back up first, as 1.16.0 does not start with a migrated database; sources with
     dead links are indexed again once; an exclusion that matches no page is now a sync warning
2. **The backlog with the owner:** nine ideas of low priority, TASK-374 to 377, 393 to 396 and 420.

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

## Working with the owner

- German, short, plain words; one question at a time, as A or B with a recommendation. They prefer the simplest version
  and ask what something is good for. Recommend critically, and ask only when unsure.
- Show looks as images, dark first. Source, commits, tasks, docs and release notes in English.
