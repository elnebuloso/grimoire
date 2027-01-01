# Configuration

!!! info "Prerequisites"
    - Reader: operator.

    How to start the container is under [Running grimoire](docker.md).

Every setting of the container is an environment variable, read at the start.

## Environment variables

### Instance

| Variable | Default | Meaning |
|---|---|---|
| `ENCRYPTION_KEY` | none, required | Encrypts the Git access tokens of all sources: 32 random bytes, base64. Every start needs the same key (see [Encryption key](database.md#encryption-key)). |
| `DATABASE_PATH` | `/data/grimoire.db` | Path of the database file, in a directory of its own (see [Volume](database.md#volume)). |
| `BASE_URL` | none | Where grimoire is reached, such as `https://grimoire.example.com`. Required for mail and for identity providers. Links in mails, in `llms.txt` and in the `claude mcp add` command use it. |
| `INSTANCE_TITLE` | `grimoire` | Title people see in the pages and in mails, such as `Acme Docs`. |
| `INSTANCE_NAME` | `grimoire` | Name agents see: the MCP server and its instructions, such as `acme-docs`. Changing it breaks no connection or key. |
| `DEFAULT_LANGUAGE` | the browser's | Language for everyone who has not picked one in the footer: `en` or `de`. Without it, the language the browser asks for, else English. |
| `DEFAULT_THEME` | `system` | Colour scheme for everyone who has not picked one in the footer: `system`, `light` or `dark`. |
| `TZ` | UTC | IANA time zone, such as `Europe/Berlin`, for schedules, the times shown and the expiry of API keys. |
| `PORT` | `3000` | Port the server listens on. |
| `MIGRATE_ONLY` | `false` | `true`: update the database schema and exit. |
| `BODY_SIZE_LIMIT` | `512K` | Largest upload, such as `10M`. Only the import of a large export needs more (see [Moving an instance](moving.md#on-the-setup-page)). |
| `GRIMOIRE_VERSION` | the release | Set by the image; leave it alone. |

### Syncs

| Variable | Default | Meaning |
|---|---|---|
| `SYNC_SCHEDULE` | `*/5 * * * *` | When sources without a schedule of their own are checked for new commits: cron with five fields, in `TZ`. |
| `INDEXING_DEADLINE_MINUTES` | `10` | How long indexing one source may take before its sync fails, 1 to 1440. All other sources wait that long behind it. |
| `GIT_ALLOWED_HOSTS` | none | Git hosts that may be reached on any address and port: exact host names, separated by commas, without scheme, port or wildcard (see [Git servers](docker.md#git-servers)). |
| `INCLUDE_URL_ALLOW` | none | Origins pages may include files from by URL, separated by commas, such as `https://docs.example.com`. `https` only; redirects are not followed. |

### Reverse proxy headers

| Variable | Default | Meaning |
|---|---|---|
| `PROTOCOL_HEADER` | none | Header with the original protocol, such as `x-forwarded-proto`. Without it, grimoire assumes `https`. |
| `ADDRESS_HEADER` | none | Header with the client address, such as `x-forwarded-for`. The proxy must send it, or logins fail. |
| `XFF_DEPTH` | `1` | With `ADDRESS_HEADER=x-forwarded-for`: which address, counted from the right, is the client's. `2` behind two proxies, such as a CDN and Caddy. |
| `HOST_HEADER` | `Host` | Header with the original host, for a proxy that rewrites `Host`. |

### Mail variables

| Variable | Default | Meaning |
|---|---|---|
| `SMTP_HOST` | none | Mail server. Without it no mail is sent. Requires `SMTP_FROM` and `BASE_URL`. |
| `SMTP_PORT` | `587` | `465` uses TLS from the start, any other port STARTTLS. |
| `SMTP_USER`, `SMTP_PASSWORD` | none | Login at the mail server; without `SMTP_USER` there is none. |
| `SMTP_FROM` | none | Sender, such as `grimoire <grimoire@example.com>`. |
| `SMTP_ALLOW_PLAINTEXT` | none | `true`: send without TLS when the server offers no STARTTLS. |

### Identity providers

`<KEY>` is the key of the provider in uppercase: the key `gitlab` reads `OIDC_GITLAB_ISSUER`. How to
set up a provider is under [Single sign-on](sso.md).

| Variable | Default | Meaning |
|---|---|---|
| `OIDC_PROVIDERS` | none | Keys of the providers, separated by spaces or commas, such as `gitlab entra`: lowercase letters and digits, a letter first. Requires `BASE_URL`. |
| `OIDC_<KEY>_ISSUER` | none, required | Issuer URL, exactly as the provider's discovery document states it, trailing slash included. `https` only, except for `localhost`. |
| `OIDC_<KEY>_CLIENT_ID` | none, required | Client ID of the registered application. |
| `OIDC_<KEY>_CLIENT_SECRET` | none, required | Client secret of the registered application. |
| `OIDC_<KEY>_LABEL` | the key | Name on the login button. |
| `OIDC_<KEY>_ALLOWED_DOMAINS` | none | Domains whose verified addresses get an account at their first login, such as `example.com,example.org`; `*` for any. Empty: the provider creates no accounts. |
| `OIDC_<KEY>_REQUIRED_CLAIMS` | none | Claims every login must carry with exactly this value, as `name=value` separated by spaces, such as `hd=example.com`. |

### Log variables

| Variable | Default | Meaning |
|---|---|---|
| `LOG_FORMAT` | `ecs` | `ecs`: one JSON object per line. `pretty`: readable text. |
| `LOG_LEVEL` | `info` | Lowest level written: `error`, `warn`, `info` or `debug`. |

## Logs

grimoire logs to standard output. With `LOG_FORMAT=ecs` every entry is one JSON line in the Elastic
Common Schema: `@timestamp`, `log.level`, `message`, `ecs.version`, `service.name` (`grimoire`), and
for errors `error.type`, `error.message` and `error.stack_trace`. Git access tokens and credentials in
Git URLs are removed before logging.

## Memory and CPU

Measured with the Kubernetes documentation as one source (1722 pages, 13,160 snippets), while agents
searched every 25 ms:

| Limits | Sync | Searches, 99 % / slowest | Memory, peak |
|---|---|---|---|
| none | 76 s | 44 ms / 365 ms | 923 MiB |
| 1 CPU, 512 MiB | 149 s | 70 ms / 800 ms | 437 MiB |
| 0.5 CPU, 256 MiB | 426 s | 178 ms / 953 ms | 256 MiB, at the limit |

| Below | Effect |
|---|---|
| the memory a source needs, from 512 MiB on | Its sync fails with `indexing ended with … before it finished, out of memory for example`. The source keeps its previous index, and grimoire keeps answering. |
| 512 MiB | Syncs get slower, and the kernel can stop one that does not fit. On Kubernetes 1.28 and later with cgroup v2 that restarts the container, and no sync error is recorded. |
| 1 CPU | Searches wait for CPU time during a sync. A large source can exceed `INDEXING_DEADLINE_MINUTES`; raise it. |
