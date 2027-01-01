# How grimoire reads Markdown

!!! info "Prerequisites"
    - Reader: admin, to judge whether a repository is suitable as a source and what its owners have to fix.

    How to add a source is under [Management area](admin.md#sources).

grimoire reads every `.md` file under the path of a source. Documentation needs no changes for it:
plain Markdown works, and so does most of what MkDocs and Zensical add.

## How a page is split

A search returns snippets, each without the rest of its page but with its title path, such as
`auth-service › Deployment › Rollback`.

| Part of the page | Becomes |
|---|---|
| Text under `#` before the first `##` | The snippet `Overview`. |
| A heading with its section | One snippet. |
| A section under about 50 tokens, without subsections | Part of its parent section. |
| A section over about 800 tokens | Several snippets, `Rollback (1/2)` and `Rollback (2/2)`, cut between paragraphs, lists, code blocks and tables. A single block over 800 tokens stays whole. |

A token is about four characters.

## IDs and links

A snippet's ID is `<source>/<file without .md>#<anchor>`, the anchor built from the heading as MkDocs
and Zensical build it. It changes when the file is moved or the heading renamed; links to the old ID
become dead links. A heading with a fixed anchor, `## Rolling back a deploy {#rollback}`, keeps its ID
when it is renamed.

Relative links between pages, such as `deploy.md#rollback`, become IDs an agent can follow. A link that
leaves the path of the source is a dead link, even where the file exists, because agents cannot open it.
Link to its web address instead. A link to a page that an exclusion leaves out is a dead link too.

## MkDocs and Zensical syntax

| Element | In the snippet |
|---|---|
| Front matter | `title` becomes the page title instead of the first `#`; the front matter is not text of any snippet. |
| Admonitions `!!! warning "Caution"`, collapsible `???` and `???+` | `> **Caution:** …` with the content. |
| Content tabs `=== "Linux"`, also `===+` and `===!` | `**Linux:**` with the content. |
| `nav` in `zensical.toml` or `mkdocs.yml` | The order of pages in the index; pages missing from `nav` follow by path. The first of the two files found in the source path or above it counts. |
| `toc` `slugify` and `separator` in the site config | Anchors are built the same way for `pymdownx.slugs.slugify` with its options, `markdown.extensions.toc.slugify` and `slugify_unicode`; any other function, and a `normalize` or `case` value `pymdownx.slugs.slugify` does not know, falls back to the default with a warning. |
| Includes `--8<-- "file.md"` | The included file, also from outside the source's path. |
| Partial includes `--8<-- "file.md:4:6"`, `--8<-- "app.py:main"` | The selected lines, or those between `--8<-- [start:main]` and `--8<-- [end:main]`; the markers are dropped everywhere. |
| URL includes `--8<-- "https://docs.example.com/shared/footer.md"` | The fetched file, when the site config sets `url_download: true` under `pymdownx.snippets` and the operator allowed the origin. It is fetched at every sync. A file included by URL may include further URLs only. |
| Symlinks | Followed while they point inside the repository. |
| Mermaid diagrams | Kept as a code block. |
| Images | Only the alt text. |
| HTML comments | Dropped. |

Anything else, such as Hugo shortcodes `{{< note >}}`, stays in the snippet as text.

## Sync warnings

A warning means that one page, one include or one setting of the site config was skipped. The rest of
the source is indexed. The fix belongs in the repository, and the next sync clears the warning.

| Warning | Fix |
|---|---|
| `docs/deploy.md: skipped, …` | The page could not be processed, often broken front matter; fix what the message names. |
| `docs/deploy.md: include "shared/note.md" not found` | Correct the path; includes resolve from the repository root. |
| `docs/deploy.md: include "../secrets.md" points outside the repository` | Include only files inside the repository. |
| `docs/a.md: include cycle docs/a.md → docs/b.md → docs/a.md, "docs/a.md" not inserted again` | Remove one include of the cycle. |
| `docs/deploy.md: include "app.py" has no section "main"` | Add `--8<-- [start:main]` and `--8<-- [end:main]` to the file, or correct the name. |
| `docs/deploy.md: includes exceed 1000000 characters, "big.md" and every later include not inserted` | A page may pull in at most 1,000,000 characters through includes; include less, or split the page. |
| `docs/deploy.md: include "https://…" not inserted, URL includes are disabled (url_download in the site config)` | Set `url_download: true` under `pymdownx.snippets`, or include a file from the repository. |
| `docs/deploy.md: include "https://…" not fetched, https://… is not listed in INCLUDE_URL_ALLOW` | Ask the operator to allow the origin, or include a file from the repository. |
| `docs/deploy.md: include "https://…" not fetched, …` | The fetch failed: a redirect (not followed), an error status, more than 1 MiB, no answer within 10 seconds, more than 100 URL includes in one sync, all URL includes of a sync together taking longer than 2 minutes, or credentials in the URL. |
| `docs/deploy.md: include "notes.md" in the URL include "https://…" is not a URL, not inserted` | A file included by URL may include URLs only. |
| `docs/api.md: larger than 1 MB, skipped` | A page may have at most 1,000,000 bytes, counted with the files it includes; split it into several pages. A generated reference near that size can still exhaust the memory of a small server: split it well below. |
| `docs/run#1.md: "#" in the file name, skipped` | Rename the file: in an ID, `#` starts the anchor. |
| `docs/link.md: not readable inside the repository, skipped` | The file is a symlink that points outside the repository, or to a file the branch does not have; replace it with the file or correct its target. |
| `site config ignored, …` | Fix `mkdocs.yml` or `zensical.toml` as the message says; until then its `nav` and `toc` settings do not apply. |
| `mkdocs.yml: toc slugify "…" is not supported, heading IDs use the default` | Use one of the functions listed under [MkDocs and Zensical syntax](#mkdocs-and-zensical-syntax), or accept the default anchors. |
