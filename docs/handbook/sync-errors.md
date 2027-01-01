# Source errors

!!! info "Prerequisites"
    - Reader: admin.

    How to add and change sources is under [Management area](admin.md#sources). Warnings about single
    pages are under [Sync warnings](writing.md#sync-warnings).

While a source has an error, agents keep getting answers from its last successful sync.

## Test connection

Messages of **Test connection**, and of saving a source.

| Message | Fix |
|---|---|
| `The repository has no branch main.` | Correct **Branch**. |
| `The path docs does not exist on branch main.` | Correct **Path in the repository**: it is relative to the repository root and names a directory. |
| `Access refused, or there is no repository at this URL. …` | Check the Git URL. For a private repository, enter a username and token. |
| `The Git server refuses this username and token: …` | Check both, and whether the token has expired or lacks access to this repository (see [Access tokens per Git host](admin.md#access-tokens-per-git-host)). Then check the Git URL: a missing repository is refused the same way. |
| `The Git server cannot be reached. …` | Check the host name in the Git URL. |
| `The Git server redirects this URL to <url>. …` | Enter the URL named. GitLab redirects a project path without `.git`, and the old path of a moved project. |
| `The Git server redirects this URL elsewhere (HTTP 301). …` | Copy the clone URL from the **Clone** button of the repository. |
| `The server may not connect to <host>. …` | The address is an IP address, uses another port than 443, or leads into an internal network. Ask the operator to allow the host (see [Git servers](docker.md#git-servers)). |
| `The stored access token cannot be decrypted with the current key. …` | Enter the token again, or remove it. |
| `The Git URL points to another server: enter the token again or remove it.` | Enter the token again or remove it. A token is sent only to the server it was entered for. |
| `This documentation is already registered as "<name>": …` | Use that source; to read another version, change its branch. |
| `The path overlaps with "<name>": …` | See [Duplicate sources](admin.md#duplicate-sources). |
| `There is no Markdown file under this path, or the exclusions leave none. …` | Correct **Path in the repository** or the exclusions, or tick the box to save anyway. |
| `Someone else changed this source while it was being saved. …` | Nothing was saved. Reload, check the other change, and enter yours again. |

## Sync errors

| Summary | Error, for example | Fix |
|---|---|---|
| `The Git server refused access.` | `the Git server refused the username and token: …` | Create a new token (see [Access tokens per Git host](admin.md#access-tokens-per-git-host)) and enter it. |
| `The Git server refused access.` | `the Git server asks for a username and token: …` | The repository is private or does not exist: enter a username and token, or correct the Git URL. |
| `The Git server refused access.` | `the stored access token cannot be decrypted with the current key: …` | Enter the token again. If every source with a token shows this, ask the operator whether the encryption key was replaced. |
| `The branch was not found in the repository.` | `branch "main" not found in https://…` | Correct **Branch**. |
| `The path does not exist in the repository.` | `source path "docs" does not exist in the repository` | Correct **Path in the repository**. |
| `The Git server redirects this URL elsewhere.` | `the Git server redirects this URL elsewhere (HTTP 301): …` | Run **Test connection** on the source: it names the new URL where it can. |
| `grimoire may not connect to this Git server.` | `The server may not connect to <host>. …` | Check the Git URL. If it is right, ask the operator to allow the host (see [Git servers](docker.md#git-servers)). |
| `The host name of the Git server does not resolve.` | `git.acme.example has no address`, `getaddrinfo ENOTFOUND git.acme.example` | Check the host name. If it is right, ask the operator whether the instance can resolve internal names. |
| `The Git server could not be reached.` | `git ls-remote failed: no answer within 30 s` | Check the Git URL. If it is right, the next check tries again. |
| `No page could be indexed.` | `no page could be indexed, …` | The path holds no `.md` file, the exclusions cover every page, or every page was skipped. Correct the path or the exclusions, or have the pages fixed (see [Sync warnings](writing.md#sync-warnings)). |
| `Indexing took too long.` | `indexing took longer than 10 minutes` | Have the page named split if it is huge, or split the source into smaller paths. Otherwise ask the operator to raise `INDEXING_DEADLINE_MINUTES`. |
| `Indexing stopped before it finished.` | `indexing ended with … before it finished, out of memory for example` | Have the page named split if it is huge. Otherwise ask the operator for more memory (see [Memory and CPU](configuration.md#memory-and-cpu)). |
| none | `invalid cron expression "0 25 * * *": …` | Correct **Schedule**. |

## When a failed sync is tried again

| Error | Tried again |
|---|---|
| The path is missing, no page could be indexed, indexing took too long or stopped, or cloning took longer than 5 minutes | When the branch has a new commit, on **Sync now**, and when the source is saved. |
| Any other | At the next scheduled check. |

A cancelled sync is not an error. When it runs again is under [Syncing](admin.md#syncing).
