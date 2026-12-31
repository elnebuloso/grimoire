# Concepts

grimoire serves the Markdown documentation in your Git repositories to AI agents. An agent asks a
question and gets the few sections that answer it, not a whole documentation set. The documentation
stays in Git: people and agents change it there, and grimoire only reads it. People read it as before,
for example on a site built with MkDocs or Zensical.

## Roles

In a small team one person often holds several roles; each page is written for one of them.

**Operator**: runs the container.

| Page | What it holds | Type |
|---|---|---|
| [Running grimoire](docker.md) | Starting it with Docker or Kubernetes, reverse proxy, mail, Git servers | How-to |
| [Configuration](configuration.md) | All environment variables, logs, memory and CPU | Reference |
| [Database](database.md) | Encryption key, updates, backup and restore | How-to |
| [Moving an instance](moving.md) | Export and import, changing the encryption key | How-to |
| [Single sign-on](sso.md) | Login through GitLab, Entra ID, Google and others | How-to |

**Admin**: manages sources and users in the interface.

| Page | What it holds | Type |
|---|---|---|
| [Management area](admin.md) | Adding sources, inviting users, checking what agents get | How-to |
| [Source errors](sync-errors.md) | Messages of the connection test and failed syncs, with their fixes | Reference |
| [How grimoire reads Markdown](writing.md) | How pages are split, supported syntax, sync warnings | Reference |

**User**: connects an agent.

| Page | What it holds | Type |
|---|---|---|
| [Your account and API keys](users.md) | Logging in, identity providers, API keys | How-to |
| [Connecting agents](agents.md) | Claude Code, other MCP clients, agents without MCP | How-to |
| [MCP and HTTP interface](agent-api.md) | Operations, routes, errors | Reference |
| [Search and index](search.md) | Which words count, what an answer holds | Reference |

## How the parts fit

```text
Git repository ──sync──▶ source ─┐
Git repository ──sync──▶ source ─┴─▶ search, read ──▶ agent (API key)
                           │
             pages ─▶ snippets with IDs
```

- **Source**: one path on one branch of a Git repository, such as `docs` on `main`. Agents search all
  sources or name the ones they want.
- **Visibility**: an internal source is read with an API key, a public one without.
- **Sync**: grimoire checks every source on a schedule and reads it again when its branch has a new
  commit. If that fails, agents keep getting the last good state.
- **Snippet**: one heading with the text below it. It is what a search returns.
- **ID**: names a page or snippet, such as `auth-service/deploy#rollback`. Agents read on with it.
- **Token budget**: how much text an agent accepts per search. grimoire returns the best matches that
  fit and names the others.

## Getting started

1. The operator [starts the container](docker.md#docker-compose) and passes the setup token from its
   log to the admin.
2. The admin [creates the admin account](admin.md#first-start), adds the sources and invites the users.
3. Users [create an API key](users.md#api-keys) and [connect their agent](agents.md).
