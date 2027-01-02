<p align="center">
  <img src="logo.png" alt="" width="128">
</p>

<h1 align="center">grimoire</h1>

<p align="center">
  <strong>Self-hosted MCP server for the Markdown docs in your Git repositories.</strong><br>
  Your AI agent asks a question and gets the few sections that answer it, not the whole documentation.
</p>

<p align="center">
  <a href="https://github.com/elnebuloso/grimoire/releases"><img src="https://img.shields.io/github/v/release/elnebuloso/grimoire?label=release" alt="Latest release"></a>
  <a href="https://github.com/elnebuloso/grimoire/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/elnebuloso/grimoire/ci.yml?branch=main&label=CI" alt="CI status"></a>
  <a href="https://hub.docker.com/r/elnebuloso/grimoire"><img src="https://img.shields.io/docker/pulls/elnebuloso/grimoire" alt="Docker pulls"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/elnebuloso/grimoire" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="https://elnebuloso.github.io/grimoire/">Handbook</a> ·
  <a href="https://github.com/elnebuloso/grimoire/releases">Releases</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/search-dark.png">
  <img src="docs/images/search-light.png" alt="A question on the start page of grimoire, and the sections of the documentation that answer it">
</picture>

## Why grimoire

- **Little context, the right one.** An agent gets only the matching sections, within a token budget it
  sets. What did not fit is named, so the agent can read on.
- **Git stays the source of truth.** grimoire only reads. Every answer names the repository, branch and
  file, so an agent knows where to change the documentation.
- **No embeddings, no vector database, no model.** One container with a full-text index in SQLite. The
  search matches words, not meaning.
- **You see what is missing.** Admins get the questions the documentation did not answer, the links that
  lead nowhere and the sources that fail to sync.
- **Made for teams.** Public and internal sources, an API key per agent, login through GitLab, Microsoft
  Entra ID, Google or any other OpenID Connect provider.
- **Your docs stay as they are.** Plain Markdown works, and so does most MkDocs and Zensical syntax.
  Repositories can be on GitHub, GitLab, Forgejo, Gitea or any other Git server with HTTPS.

## What an agent gets

For the question "how do I roll back a deploy", the first section of the answer is:

```markdown
### platform-docs › Rolling back a deploy › When to roll back
Source: platform-docs/runbooks/rollback#when_to_roll_back
Edit: https://github.com/elnebuloso/grimoire-fixture-docs (main) zensical/docs/runbooks/rollback.md

Roll back as soon as a deploy causes errors that users see, or when the health checks of a service
stay red for more than five minutes after a deploy. […]
```

## Quick start

You need Docker. Save this as `compose.yaml`:

```yaml
services:
  grimoire:
    image: elnebuloso/grimoire:1.17.0
    environment:
      ENCRYPTION_KEY: ${ENCRYPTION_KEY:?}
      PROTOCOL_HEADER: x-forwarded-proto
      ADDRESS_HEADER: x-forwarded-for
    volumes:
      - grimoire-data:/data
  proxy:
    image: caddy:2.11.7
    command: caddy reverse-proxy --from :8080 --to grimoire:3000
    ports:
      - "8080:8080"
volumes:
  grimoire-data:
```

Create the encryption key, start, and read the setup token from the log:

```bash
echo "ENCRYPTION_KEY=$(openssl rand -base64 32)" > .env
docker compose up --detach
docker compose logs grimoire
```

1. Open `http://localhost:8080`, enter the setup token and create the admin account.
2. Add a source under **Management** > **Sources**: a Git URL, a branch and the folder with the Markdown
   files.
3. Create a key under **API keys** and run the command shown there. It connects Claude Code.

Keep the `.env` file: every start needs the same key. For a real domain with TLS, Kubernetes, backups and
mail, see [Running grimoire](https://elnebuloso.github.io/grimoire/docker/).

## Connecting agents

Without an API key, agents read and search the public sources. A key adds the internal ones, all of
them or a selection.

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

## The management area

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/overview-dark.png">
  <img src="docs/images/overview-light.png" alt="The overview names a source that fails to sync, why it fails and how to fix it">
</picture>

Admins add sources, invite users and see what needs attention. The interface is in English and German.

## Without Docker

grimoire needs Node 24.22.1 or newer and `git`:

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

## Contributing

Bug reports and ideas are welcome as [issues](https://github.com/elnebuloso/grimoire/issues). How to work on
the code is in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
