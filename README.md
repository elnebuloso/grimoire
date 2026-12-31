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
- **grimoire only reads.** It syncs the repositories, splits every page into snippets along its
  headings and keeps them in a full-text index. MkDocs and Zensical syntax (admonitions, tabs,
  snippet includes) is understood.
- **Agents get little context.** A query returns only the matching sections within a token
  budget. Each snippet carries its ID, to read more, and the repository, branch and file, to edit
  it.
- **Humans read the docs where they already do**, for example in MkDocs or Zensical.

## Connecting agents

Without an API key, agents read and search the public sources. A key adds the internal sources and
its owner's private ones: send it as `Authorization: Bearer <key>`. Every user creates their own
keys in the management area under **My API keys**; a key opens all of these or a selection.

### MCP

The MCP server lives at `/mcp` (Streamable HTTP) and offers the tools `sources`, `index`,
`query` and `read`. Its instructions tell the agent how to use them. The API key goes in a header,
without OAuth, so any client that can send one works, for example Claude Code:

```bash
claude mcp add --transport http --scope user grimoire https://grimoire.example/mcp \
  --header "Authorization: Bearer <key>"
```

### HTTP

For agents without MCP, the same operations answer in Markdown, so `curl` or `WebFetch` is enough.

| Route | Answer |
|---|---|
| `GET /instructions` | How agents use grimoire |
| `GET /sources` | Sources with their short description |
| `GET /query?q=<terms>&tokens=<budget>` | Matching snippets from all sources, default budget 3000; `&source=<source>`, repeatable, to search only those |
| `GET /sources/<source>` | Pages and sections of a source with their IDs |
| `GET /sources/<source>/llms.txt` | The pages of a source as [llms.txt](https://llmstxt.org) |
| `GET /p/<source>/<page>` | A whole page; `?section=<anchor>` for one section |

An agent without MCP needs one line in its `CLAUDE.md` or `AGENTS.md`:

```markdown
## grimoire
Internal knowledge: read `curl -H "Authorization: Bearer $GRIMOIRE_KEY" https://grimoire.example/instructions`
once per session and follow it.
```

## Running

With Docker: the image of every release is `elnebuloso/grimoire:<version>` (no `latest`). It
expects a reverse proxy in front; the handbook has a ready
[Docker Compose setup](https://elnebuloso.github.io/grimoire/docker/#docker-compose), the
environment variables and notes for Kubernetes.

Without Docker, grimoire needs Node 24.22.1 or newer and `git`:

```bash
make setup   # creates app/.env with a new ENCRYPTION_KEY, installs the dependencies
make dev     # or: make build, then in app/: node --env-file=.env build
```

Open `/manage`, set up the admin account with the setup token from the log, add a source and
create an API key under **API keys**.

The container and the reverse proxy are described in
[docs/handbook/docker.md](docs/handbook/docker.md), the environment variables in
[docs/handbook/configuration.md](docs/handbook/configuration.md); the volume for the SQLite file, the
encryption key and backups in [docs/handbook/database.md](docs/handbook/database.md).

## Development

`make help` lists every target. The ones for daily work:

| Target | Does |
|---|---|
| `make setup` | Checks Node, creates `app/.env` with a new `ENCRYPTION_KEY`, installs the dependencies |
| `make dev` | Dev server at `http://localhost:5173` |
| `make test` | Unit tests and component stories; `TEST=<file>` runs one file |
| `make e2e` | Browser tests against the production build with a fresh database; `E2E=<file>` runs one file |
| `make lint` | Formatting, lint rules and types; `make format` fixes the formatting |
| `make storybook` | Component catalog at `http://localhost:6006` |
| `make mail-catcher` | Receives the mails of `make dev` at `http://localhost:8025` (see `app/.env.example`) |
| `make image` | Builds the image `grimoire:latest` from the checkout |

`make test` and `make e2e` download Chromium on first use. `make e2e`, `make mail-catcher` and
`make image` need Docker. How components and their stories are written:
[.claude/rules/ui-components.md](.claude/rules/ui-components.md).

### Design

The rules of the interface are in [docs/DESIGN.md](docs/DESIGN.md). For work on it with Claude Code we
recommend the plugin [Impeccable](https://github.com/pbakaus/impeccable), which checks changes against
them. The repository enables it; install it once per clone:

```bash
claude plugin marketplace add pbakaus/impeccable
claude plugin install impeccable@impeccable --scope project
```

Its hooks then run on your machine after every edit of a UI file. To work without it, set
`"enabledPlugins": { "impeccable@impeccable": false }` in `.claude/settings.local.json`.

### Schema changes

A schema change is a new migration file in `app/src/lib/server/db/migrations/`. A released
migration is never edited: it has already run on every installation.

### Commits and releases

Commits follow [Conventional Commits](https://www.conventionalcommits.org). On every push to
`main`, the `CI` workflow runs lint, unit and browser tests and then cuts a release from the
commits: `feat` raises the minor version, `fix` the patch version, other types release nothing.
Pull requests run the same checks without releasing.

## License

[MIT](LICENSE)
