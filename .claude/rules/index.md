# Project rules

- **This file holds what applies in every session.**
- **A file of its own in `.claude/rules/`** is only for rules bound to paths; it names them under
  `paths:` in its frontmatter. It loads once a matching file is opened with the Read tool, so read
  the rule itself before working on such files through the shell alone.
- **What was learned goes to `.claude/memory/`:** facts about tools, libraries and the environment.
- **Rules and memory are written in English.**
- **`agent-plugin-charter/` is delivered by a plugin:** never edit it.

## Testing strategy

While working, run the cheapest check that can catch what the change can break. The full suites run
once, before the push that ships a batch of tasks; local commits in between don't need them. CI
always runs all of them. What each run costs, and the details of specs, e2e files and the
benchmark, are in `.claude/memory/testing.md`.

### Pick the run by the change

- **`make test TEST=--changed` is the default** after editing code. Vitest follows the imports
  from the uncommitted files to the specs and stories that reach them. A test file changed on its
  own runs just that file: name it in `TEST`. It misses `sync.spec.ts` for changes in
  `index-worker.ts`, `index-source.ts` and `index-pages.ts`, which the sync loads in a process
  outside Vite: name that spec too.
- **A component or its stories:** `make test TEST=<Component>.stories.svelte`. Look at it in the
  agent environment in light and dark; axe runs in the stories.
- **A server module with specs:** its spec file, or `--changed`. In `src/lib/server/sync/`, run
  `sync-logic.spec.ts` for what a sync decides and `sync.spec.ts`, the slowest file, only when the
  change reaches Git, the indexing process or the database it writes. One failing test, by one
  word of its name (a space breaks the filter):
  `make test TEST="<spec file> -t <word>"`.
- **A page, a load or a form action:** its route spec if there is one, then try it in the agent
  environment with curl or the browser (see Agent environment below). Run the e2e file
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

### Writing tests

- A spec that needs a browser (DOM, `location`, form elements) is named `*.svelte.spec.ts`; it
  runs in Chromium in the project `browser`, not in `server`.
- A new e2e file must not depend on the state another file leaves behind: files run in parallel
  workers, in no fixed order.

### Before each task's commit

`make format` and the targeted run the change calls for (above), plus the e2e file of a flow the
task changed. No `make lint` or full `make e2e` here, and a full `make test` only for the changes
that reach every page (above): a commit that stays local
ships nothing.

### Before the push

Work in batches of a few related tasks. Before the push that ships a batch: `make lint`,
`make test` and `make e2e`, all three, after the last change. A narrow run that passed earlier does
not stand in for them. What they find is fixed in a commit of its own, never by amending, and then
all three run again.

## Agent environment

Try changes by hand in the agent environment, never in `make dev`: that one is the developer's,
with their `app/.env` and their database. The agent environment is a dev server at
`http://localhost:5174` with its own settings, database and generated files in `app/.agent/` (not
committed); `make agent-start` starts it, `make agent-stop` stops it, and `make agent-reset`
rebuilds its data – reset after anything that changed the data or the schema, before the next
check starts from an assumed state. Logins, fixture sources, mail and identity providers are in
`.claude/memory/trying-by-hand.md`.

## Dependencies

- **Pinned to an exact version, at least two weeks old:** npm packages, images in examples and
  GitHub Actions. Security fixes are the exception to the two weeks.
- **A GitHub Action is pinned by the commit SHA of its version tag**, with the tag as a comment
  (`actions/checkout@<sha> # v7.0.1`): a tag can be moved. `gh api repos/<owner>/<action>/git/ref/tags/<tag>`
  gives the SHA; an annotated tag needs one more `git/tags/<sha>` lookup.
- **Node follows its major version, not a release:** the base image of the `Dockerfile`
  (`node:24-trixie-slim`) and the Node of CI (`'24'`) take the newest release of that line at
  every build, so security fixes arrive without a change. A new major version is a change of its
  own.

## Project memory

Facts learned while building grimoire – how a tool, a library or the environment behaves – are in `.claude/memory/`,
loaded on demand: read the file before working in its area.

| File | Read before |
|---|---|
| `.claude/memory/sveltekit-server.md` | hooks, login, OIDC, CSRF, adapter-node or a `csr = false` page |
| `.claude/memory/runtime.md` | the image, child processes or code in `scripts/` |
| `.claude/memory/testing.md` | choosing or running tests, specs that mock modules, e2e files, the benchmark |
| `.claude/memory/trying-by-hand.md` | the agent environment, its fixture data, curl, the Playwright MCP browser, `docker exec` |
| `.claude/memory/ui.md` | messages, components or stories |
| `.claude/memory/database.md` | a schema change, `/setup`, export or import |
| `.claude/memory/releases-and-handbook.md` | a release or a page in `docs/handbook/` |
| `.claude/memory/release-notes.md` | writing the summary of a published release |

### Git and Backlog

- Update with `git fetch origin && git rebase origin/main`, in place of the `git pull --rebase` of
  the charter's `commits.md`. VS Code fetches in the background; a fetch at the same moment writes
  `main` twice into `.git/FETCH_HEAD`, and `git pull --rebase` stops with "Cannot rebase onto
  multiple branches", also with `origin main` named.
- `backlog task list --plain | head` crashes (Bun, "Error is not a constructor"); use `--limit`
  instead of `head`.
