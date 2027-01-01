<p align="center">
  <img src="logo.png" alt="grimoire" width="128">
</p>

<h1 align="center">grimoire</h1>

<p align="center">
  Self-hosted knowledge base for AI agents. Indexes Markdown docs from your Git repositories into
  searchable snippets and serves them via MCP and HTTP.
</p>

<p align="center">
  <a href="https://elnebuloso.github.io/grimoire/">Handbook</a> ·
  <a href="https://github.com/elnebuloso/grimoire/releases">Releases</a>
</p>

## How it works

- **Git is the source of truth.** People and agents write Markdown in Git repositories (GitLab,
  GitHub, Forgejo, Gitea …). History, review and permissions come from Git.
- **grimoire only reads.** It syncs the repositories over HTTPS, splits every page into snippets
  along its headings and keeps them in a full-text index. MkDocs and Zensical syntax (admonitions,
  tabs, snippet includes) is understood.
- **Agents get little context.** A query returns only the matching sections within a token
  budget. Each snippet carries its ID, to read more, and the repository, branch and file, to edit
  it.
- **Humans read the docs where they already do**, for example in MkDocs or Zensical.
- **The web interface is for running it.** Admins add sources, invite users, and see which syncs fail,
  which links are dead and which questions of agents found nothing. Users create API keys and try a
  search.

## Connecting agents

Without an API key, agents read and search the public sources. A key adds the internal ones, all of
them or a selection. Every user creates their own keys under **API keys** in the top menu. An agent
sends its key as `Authorization: Bearer <YOUR_API_KEY>`.

### MCP

The MCP server lives at `/mcp` (Streamable HTTP) and offers the tools `sources`, `index`,
`query` and `read`. Its instructions tell the agent how to use them. The API key goes in a header,
without OAuth, so any client that can send one works. For Claude Code, the page **API keys** has the
command with the address of your instance:

```bash
claude mcp add --transport http --scope user grimoire https://grimoire.example.com/mcp --header "Authorization: Bearer <YOUR_API_KEY>"
```

Replacing a key, other clients and checking the connection are under
[Connecting agents](https://elnebuloso.github.io/grimoire/agents/).

### HTTP

For agents without MCP, the same operations answer in Markdown, so `curl` or `WebFetch` is enough.

| Route | Answer |
|---|---|
| `GET /instructions` | How agents use grimoire |
| `GET /sources` | Sources with their short description |
| `GET /query?q=<terms>&tokens=<budget>` | Matching snippets from all sources the key reads, default budget 3000; `&source=<source>`, repeatable, to search only those |
| `GET /sources/<source>` | Pages and sections of a source with their IDs |
| `GET /sources/<source>/llms.txt` | The pages of a source as [llms.txt](https://llmstxt.org) |
| `GET /p/<source>/<page>` | A whole page; `?section=<anchor>` for one section |

An agent without MCP needs this in its `CLAUDE.md` or `AGENTS.md`:

```markdown
## grimoire
Internal knowledge: read `curl -H "Authorization: Bearer $GRIMOIRE_KEY" https://grimoire.example.com/instructions`
once per session and follow it.
```

Errors and examples are under [MCP and HTTP interface](https://elnebuloso.github.io/grimoire/agent-api/).

## Running

With Docker: the image of every release is `elnebuloso/grimoire:<version>` (no `latest`). It
expects a reverse proxy in front; the handbook has a ready
[Docker Compose setup](https://elnebuloso.github.io/grimoire/docker/#docker-compose) and a
[Kubernetes manifest](https://elnebuloso.github.io/grimoire/docker/#kubernetes).

Without Docker, grimoire needs Node 24.22.1 or newer and `git`:

```bash
make setup   # creates app/.env with a new ENCRYPTION_KEY, installs the dependencies
make dev     # serves http://localhost:5173 in the background, to try it or to work on it
```

`make dev` fills a new database with test data and prints the logins. With Docker it also starts a mail
catcher and two test identity providers.

To run it for others, replace the values in `app/.env`, which are those of `make dev`, by your own
([Configuration](https://elnebuloso.github.io/grimoire/configuration/)). Use `make build`, then `node --env-file=.env build` in `app/`. Like the container,
this needs a [reverse proxy](https://elnebuloso.github.io/grimoire/docker/#reverse-proxy) in front:
opened directly over HTTP, its forms are refused.

Open such an instance: it leads to the setup, which asks for the setup token from the log and creates the admin
account. Then add a source under **Management** > **Sources** and create a key under **API keys**.

All environment variables are under [Configuration](https://elnebuloso.github.io/grimoire/configuration/);
the volume for the SQLite file, the encryption key and backups under
[Database](https://elnebuloso.github.io/grimoire/database/).

## Development

`make help` lists every target. The ones for daily work:

| Target | Does |
|---|---|
| `make setup` | Checks Node, creates `app/.env` with a new `ENCRYPTION_KEY`, installs the dependencies |
| `make dev` | Dev server at `http://localhost:5173` with test data, in the background; its mails are at `http://localhost:8025` |
| `make dev-stop` | Stops it |
| `make dev-reset` | Replaces everything in its database by the test data |
| `make test` | Unit tests and component stories; `TEST=<file>` runs one file |
| `make e2e` | Browser tests against the production build with a fresh database; `E2E=<file>` runs one file |
| `make lint` | Formatting, lint rules and types; `make format` fixes the formatting |
| `make storybook` | Component catalog at `http://localhost:6006` |
| `make image` | Builds the image `grimoire:latest` from the checkout |

`make test` and `make e2e` download Chromium on first use. `make e2e` and `make image` need
Docker. How components and their stories are written:
[.claude/rules/ui-components.md](.claude/rules/ui-components.md).

### Design

The rules of the interface are in [docs/DESIGN.md](docs/DESIGN.md). For work on it with Claude Code we
recommend the plugin [Impeccable](https://github.com/pbakaus/impeccable), which checks changes against
them. The repository enables it; install it once per clone:

```bash
claude plugin marketplace add pbakaus/impeccable
claude plugin install impeccable@impeccable --scope project
```

Its hooks then run on your machine when a session starts, after edits and when Claude finishes. To
work without it, set
`"enabledPlugins": { "impeccable@impeccable": false }` in `.claude/settings.local.json`.

### Schema changes

A schema change is a new migration file in `app/src/lib/server/db/migrations/`. A released
migration is never edited: it has already run on every installation.

### Commits and releases

Commits follow [Conventional Commits](https://www.conventionalcommits.org). On every push to
`main`, the `CI` workflow runs lint, unit and browser tests, builds the handbook and the image, and then
cuts a release from the commits since the last one: a breaking change raises the major version, `feat`
the minor, `fix` and `perf` the patch version. `docs`, `chore` and the like release nothing by themselves.
Pull requests run the same checks without releasing.

## License

[MIT](LICENSE)
