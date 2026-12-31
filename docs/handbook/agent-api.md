# MCP and HTTP interface

!!! info "Prerequisites"
    - Reader: user who builds or configures an agent.

    How to connect one is under [Connecting agents](agents.md).

Both interfaces offer the same operations with the same answers, in Markdown. An API key is sent with
every request as `Authorization: Bearer <YOUR_API_KEY>`; without one, only public sources are visible.

## Operations

| Operation | Returns |
|---|---|
| `sources` | The sources the key may read, with their short description. |
| `index` | The pages and sections of one source, with their IDs. |
| `query` | The snippets matching a search, from the sources given or all, within a token budget, default 3000. |
| `read` | A page, `auth-service/deploy`, or one section, `auth-service/deploy#rollback`. |

Every snippet starts with its title path, a `Source:` line with its ID, and an `Edit:` line with Git
URL, branch and file:

```text
### auth-service › Deployment › Rollback
Source: auth-service/deploy#rollback
Edit: https://git.example.com/platform/auth-service.git (main) docs/deploy.md
```

What an answer of `query` contains besides the snippets is under
[What an answer holds](search.md#what-an-answer-holds).

## MCP

Endpoint `/mcp`, Streamable HTTP, with the four operations as tools. `query` takes the sources as a
list, `sources: ["auth-service", "gateway"]`, and the budget as `tokens`. Each request carries one
JSON-RPC message; a batch is refused with `400`.

## HTTP

| Route | Operation |
|---|---|
| `GET /instructions` | The instructions the MCP server sends. |
| `GET /sources` | `sources` |
| `GET /query?q=<terms>&tokens=<budget>` | `query` across all sources |
| `GET /query?q=<terms>&source=<source>&source=<source>` | `query` in the sources given |
| `GET /sources/<source>` | `index` |
| `GET /sources/<source>/llms.txt` | The source's pages in the `llms.txt` format. |
| `GET /p/<source>/<page>` | `read` of a page |
| `GET /p/<source>/<page>?section=<anchor>` | `read` of one section |

HTTP clients do not send what follows `#`, so the anchor of an ID goes into `?section=`:

```bash
curl -H "Authorization: Bearer $GRIMOIRE_KEY" \
  "https://grimoire.example.com/p/auth-service/deploy?section=rollback"
```

## Errors

| Status | Text | Fix |
|---|---|---|
| `401` | ``Missing or invalid API key. Send `Authorization: Bearer <key>`.`` | Send a key. One that was sent is revoked or past its expiry date. |
| `400` | ``Missing search terms. Send `?q=<terms>`.`` | Add `q`. |
| `400` | `` `tokens` must be a positive whole number. `` | Send a whole number, such as `tokens=3000`. |
| `404` | ``Source "billing" not found. See `sources`.`` | Use a source from `sources`; the key may not include this one. |
| `404` | ``"auth-service/deploy#rolback" not found. The source's `index` lists all IDs.`` | Take the ID from `index`; the file or heading may have been renamed. |
| `500` | `The server failed to answer. Try again later.` | Try again later; tell the operator if it persists. |

Over MCP, a missing key is HTTP `401`; `404`, `500` and invalid arguments come back as tool errors. A
search without results is not an error: it answers `No results for "release train". …`
