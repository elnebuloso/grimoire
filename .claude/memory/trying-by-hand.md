# Trying things by hand

## Local instance

- `make dev` starts it at `http://localhost:5173` in the background, for the developer and the agent
  alike. Settings come from `app/.env`, which is not committed: a new setting goes into
  `app/.env.example` and by hand into `app/.env`, both with the same structure and comments. A change
  takes effect after `make dev-stop && make dev`.
- Its log is `app/data/dev-server.log`, its database `app/data/grimoire.db`. `make dev` fills in the
  fixture data below when the database is missing. `make dev-reset` rebuilds it from the migrations at
  any time, whether the server runs or not; everyone has to log in again. It refuses to run unless
  `BASE_URL` is on localhost.
- Sources sync from `https://github.com/elnebuloso/grimoire-fixture-docs` and need network. Its
  `README.md` lists the pages, snippet IDs and dead links each source path produces.

## Fixture data

| What | Value |
|---|---|
| Admin login | `agent@example.com` / `agent-password` |
| User login (no role) | `user@example.com` / `user-password` |
| API key of the admin (all sources) | `grimoire_agent-fixture-key` |
| API key of the user (all sources) | `grimoire_user-fixture-key` |
| Settings | defaults: syncs not paused |

| Source | Path in the fixture repository | Visibility | State after a reset |
|---|---|---|---|
| `platform-docs` | `zensical/docs` | internal | synced within about 15 s of a reset, pages, snippets and 3 dead links |
| `billing-docs` | `mkdocs/docs` | public | synced within about 15 s of a reset, pages, snippets and 3 dead links |
| `billing-archive` | `archive/docs` (does not exist) | internal | sync fails with an error |
| `platform-next` | `zensical/docs` | internal | paused and never synced; only "sync now" syncs it; duplicates `platform-docs` on purpose, written past the duplicate check, so the overview has a pair to show |

## Mail

`make dev` also starts a mail catcher (`axllent/mailpit`), SMTP on port 1025, and
`make dev-stop` stops it. Invitations and password reset links land in its inbox at
`http://localhost:8025`, also readable as JSON at `http://localhost:8025/api/v1/messages`.

## Identity providers

`make dev` also starts an OIDC mock (`ghcr.io/navikt/mock-oauth2-server`) at
`http://localhost:8090`; `make dev-stop` stops it. Every path is its own issuer:

| Provider key | Issuer | Login button | Rule |
|---|---|---|---|
| `gitlab` | `http://localhost:8090/gitlab` | GitLab | sign-up for verified addresses at `example.com` |
| `entra` | `http://localhost:8090/entra` | Microsoft | every login needs the claim `hd=example.com`; no sign-up |

The mock's login form takes a `username`, which becomes the subject (`sub`), and the claims as JSON,
e.g. `{"email": "new@example.com", "email_verified": true}`. The same username at the same
provider is the same identity. The mock overwrites `tid` with the path, so test required claims
with another claim. The per-provider variables are in `app/.env`, which
`scripts/dev-env.sh` loads with `node --env-file`: SvelteKit itself reads only declared variables from
there.

The dev server runs over plain `http`, so curl needs no `X-Forwarded-Proto` header here; the
curl notes below apply otherwise.

## Gotchas

- Admin forms with curl: a POST without a body gets 415, send `-d ""`. Over plain `http` add
  `-H X-Forwarded-Proto:http -H Origin:<url>` (server with `PROTOCOL_HEADER=x-forwarded-proto`);
  `-H 'x-sveltekit-action: true'` returns the action result as JSON.
- MCP with curl needs `Accept: application/json, text/event-stream`, or the transport rejects the
  request.
- Stop a test server by the PID `ss -ltnp` shows for its port, not by `$!`, which is the PID of
  the wrapping shell or npm. `pkill -f <pattern>` kills the agent's own shell, whose command line
  contains the pattern.
- `docker exec -it` needs a terminal; without one:
  `printf 'new password\nnew password\n' | script -qec "docker exec -it <container> node scripts/grant-admin.ts <email> --password" /dev/null`.
  The output then shows the piped passwords: the pseudo terminal echoes them before the script
  turns echo off. Typed by hand, they stay hidden.
- The OIDC callback page continues by `<meta http-equiv="refresh">`, not by a redirect: curl
  stops there. A login is complete at that point; a link is not until the page's
  `/account/link` is requested with the same cookies.
- The Playwright MCP browser saves screenshots only inside the repository (`.playwright-mcp/`,
  ignored by git), not in the scratchpad.
- A dev server started before an update can run old server code against a newer indexing
  worker, which is read from disk at every sync: after a pull that touches `sync/`, restart
  it (`make dev-stop && make dev`).
- Open no browser with a window: it comes to the front and takes the keyboard from the user. Scripts
  use `open` of `.claude/skills/impeccable-rounds/browser.mjs`; the Playwright MCP browser runs without a
  window only when the session was started with `PLAYWRIGHT_MCP_HEADLESS=true`.
- A hung page in the Playwright MCP browser blocks every later call until `browser_close`.
- Never click a destructive action with the Playwright MCP browser outside the local instance.
- Sources added to the database by hand with made-up Git URLs are synced by its scheduler
  within seconds and end with a sync error; reset afterwards. `make dev-many-sources` adds 500
  paused ones, which the scheduler leaves alone; `make dev-reset` removes them.
- A Playwright click on a button that opens a dialog does nothing before hydration: load the page
  with `waitUntil: 'networkidle'` first.
- After a start the dev server compiles a page on its first visit, for several seconds. A click before
  that does nothing: open each page once and wait about 3 s before scripting clicks.
- `make lint`, `make test`, a build and a message change rewrite the Paraglide files: the running dev
  server reloads once per file, hangs for a minute and drops running syncs. Restart it instead of
  looking for a bug.
