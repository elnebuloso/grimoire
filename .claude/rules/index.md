# Project rules

- **This file holds what applies in every session.**
- **A file of its own in `.claude/rules/`** is only for rules bound to paths; it names them under
  `paths:` in its frontmatter. It loads once a matching file is opened with the Read tool, so read
  the rule itself before working on such files through the shell alone.
- **`browser.md` is the exception:** it applies in every session and stands alone, as it may move to
  the charter.
- **What was learned goes to `.claude/memory/`:** facts about tools, libraries and the environment.
- **Rules and memory are written in English.**
- **`agent-plugin-charter/` is delivered by a plugin:** never edit it.

## Testing strategy

While working, run the cheapest check that can catch what the change can break; CI always runs
all of them. What each run costs is in `.claude/memory/testing.md`.

### Pick the run by the change

- **`make test TEST=--changed` is the default** after editing code. Vitest follows the imports
  from the uncommitted files to the specs and stories that reach them. A test file changed on its
  own runs just that file: name it in `TEST`. It misses `sync.spec.ts` for changes in
  `index-worker.ts`, `index-source.ts` and `index-pages.ts`, which the sync loads in a process
  outside Vite: name that spec too.
- **A component or its stories:** `make test TEST=<Component>.stories.svelte`. Look at it in the
  local instance in light and dark; axe runs in the stories.
- **A server module with specs:** its spec file, or `--changed`. In `src/lib/server/sync/`, run
  `sync-logic.spec.ts` for what a sync decides and `sync.spec.ts`, the slowest file, only when the
  change reaches Git, the indexing process or the database it writes. One failing test, by one
  word of its name (a space breaks the filter):
  `make test TEST="<spec file> -t <word>"`.
- **A page, a load or a form action:** its route spec if there is one, then try it in the local
  instance with curl or the browser (see Local instance below). Run the e2e file
  covering the page when the change alters a flow the e2e tests walk through.
- **A message text:** search the old text in `*.e2e.ts`, `*.spec.ts` and `*.stories.svelte`; only
  files that assert it need to run.
- **Styles only:** no test catches a look; check the screen in both schemes instead, and the
  stories of a changed component.
- **`hooks.server.ts`, `app.html`, the root layout, `vite.config.ts`, a
  dependency or a migration:** these reach every page; run `make test` in full before the task's
  commit. `make e2e` waits for the push.
- **Types:** svelte-check sees the whole project; it runs with `make lint`, at the end.
- **Parsing, sync or search:** `make benchmark` after the change and before a release. An intended
  difference is written with `make benchmark-update` and committed with the change.

### Before each task's commit

`make format` and the targeted run the change calls for (above), plus the e2e file of a flow the
task changed. No `make lint` or full `make e2e` here, and a full `make test` only for the changes
that reach every page (above): a commit that stays local ships nothing.

### Before the push

Work in batches of a few related tasks. Before the push that ships a batch: `make lint`,
`make test` and `make e2e`, all three, after the last change. A narrow run that passed earlier does
not stand in for them. What they find is fixed in a commit of its own, never by amending, and then
all three run again.

## Local instance

The developer and the agent work with the same instance, `make dev` at `http://localhost:5173`, with the
settings of `app/.env` and the same admin login, so the developer sees what the agent sees. `make dev`
starts it in the background and `make dev-stop` stops it. Run `make dev-reset` after anything that
changed its data or the schema, and **tell the developer before**: it deletes what they entered and logs
them out. A subagent never resets, restarts or stops it; it reports what it changed. Read
`.claude/memory/trying-by-hand.md` first.

Look at pages through `open` of `.claude/skills/impeccable-rounds/browser.mjs`, which keeps to
`browser.md`; the Playwright MCP browser does so only with `PLAYWRIGHT_MCP_HEADLESS=true`.

## Design

- **Work on the interface goes through the skill `impeccable:impeccable`,** enabled in
  `.claude/settings.json`, with the command that fits, such as `polish` or `audit`. Run it from the
  root of the repository: from `app/` it keeps a second `.impeccable/` there.
- **`DESIGN.md` and `PRODUCT.md` lie in `docs/`, never in the root.** The skill writes a new
  `PRODUCT.md` into the root unless told otherwise, and there it hides `docs/DESIGN.md`.
- **`docs/DESIGN.md` and `.impeccable/design.json` are written by `document` of the skill,** not by
  hand: change the interface first, then let it refresh both. It records what the code does, so compare
  the result with the version before. A rule that got lost or softer because the code breaks it goes
  back to the skill as a requirement, and the code is what gets fixed.
- **`"projectRoots": ["."]` in `.impeccable/config.json` stays:** without it the hook of the plugin
  silently checks nothing while the working directory is `app/`.
- **A new kind of shared file below `.impeccable/`** needs a line in `.gitignore`, which leaves out
  everything it does not name.

## Dependencies

- **Pinned to an exact version, at least two weeks old:** npm packages, images in examples and
  GitHub Actions. Security fixes are the exception to the two weeks.

## Project memory

Facts learned while building grimoire are in `.claude/memory/`, loaded on demand: read the file
before working in its area.

| File | Read before |
|---|---|
| `.claude/memory/sveltekit-server.md` | hooks, login, OIDC, CSRF, adapter-node or a `csr = false` page |
| `.claude/memory/runtime.md` | the image, child processes or code in `scripts/` |
| `.claude/memory/testing.md` | choosing, running or writing tests, specs that mock modules, e2e files, the benchmark |
| `.claude/memory/trying-by-hand.md` | the local instance, its fixture data, curl, the Playwright MCP browser, `docker exec` |
| `.claude/memory/ui.md` | messages, components or stories |
| `.claude/memory/database.md` | a schema change, `/setup`, export or import |
| `.claude/memory/sync-and-search.md` | the sync, the indexing process or the search index |
| `.claude/memory/releases-and-handbook.md` | a release or a page in `docs/handbook/` |
| `.claude/memory/release-notes.md` | writing the summary of a published release |

## Git

Update with `git fetch origin && git rebase origin/main`, in place of the `git pull --rebase` of the
charter's `commits.md`: VS Code fetches in the background, and a pull at the same moment stops with
"Cannot rebase onto multiple branches".
