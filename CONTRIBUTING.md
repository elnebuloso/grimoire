# Contributing

Bug reports and ideas are welcome as [issues](https://github.com/elnebuloso/grimoire/issues). To work on the
code you need Node 24.22.1 or newer and `git`:

```bash
make setup
make dev     # http://localhost:5173 with test data, prints the logins
```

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

## Design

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

## Schema changes

A schema change is a new migration file in `app/src/lib/server/db/migrations/`. A released
migration is never edited: it has already run on every installation.

## Commits and releases

Commits follow [Conventional Commits](https://www.conventionalcommits.org). On every push to
`main`, the `CI` workflow runs lint, unit and browser tests, builds the handbook and the image, and then
cuts a release from the commits since the last one: a breaking change raises the major version, `feat`
the minor, `fix` and `perf` the patch version. `docs`, `chore` and the like release nothing by themselves.
Pull requests run the same checks without releasing.
