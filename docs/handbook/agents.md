# Connecting agents

!!! info "Prerequisites"
    - Reader: user.
    - The address of your instance, such as `https://grimoire.example.com`.
    - For internal sources an [API key](users.md#api-keys). Public sources need none.

    New to grimoire? Read [Concepts](index.md) first.

Keep the key in an environment variable such as `GRIMOIRE_KEY`, never in a file you commit.

## MCP

The page **API keys** has the command for Claude Code with the address of your instance. Right after you
create a key, the command contains the key too. It works in every shell:

```bash
claude mcp add --transport http --scope user grimoire https://grimoire.example.com/mcp --header "Authorization: Bearer <YOUR_API_KEY>"
```

`--scope user` makes grimoire available in all your projects; leave it out for the current one only.

### Replacing the key

`claude mcp add` does not change an existing connection. If grimoire is already connected, for example
with a key you replace, remove the connection first, then run the command. Use the name from your
command:

```bash
claude mcp remove --scope user grimoire
```

### Other clients

In any other client, enter:

- the address `https://grimoire.example.com/mcp`, transport Streamable HTTP;
- the header `Authorization: Bearer <YOUR_API_KEY>`. OAuth is not supported.

The agent gets its instructions on connecting, so it needs nothing about grimoire in its `CLAUDE.md`.

## The `CLAUDE.md` snippet

An agent without MCP can use grimoire through `curl`. Add this to its `CLAUDE.md` or `AGENTS.md`:

```markdown
## grimoire
Internal knowledge: read `curl -H "Authorization: Bearer $GRIMOIRE_KEY" https://grimoire.example.com/instructions`
once per session and follow it.
```

The routes are under [MCP and HTTP interface](agent-api.md).

## Checking the connection

With Claude Code, `claude mcp list` shows `Connected` once the key is accepted, or that the server
rejected it.

Then ask the agent which sources grimoire has. If it names none or fewer than you expect, check under
**API keys** what its key reads. Errors are explained under [Errors](agent-api.md#errors).

If it finds nothing on a topic, ask the same question on the start page of grimoire. When you are logged
in, you search all sources there. How the search picks its answers is under [Search and
index](search.md).

## Changing documentation

grimoire only reads. An agent changes documentation in the Git repository named in the `Edit:` line of
every answer, and needs write access there. The change reaches agents with the next sync, within 5
minutes unless the source has another schedule.
