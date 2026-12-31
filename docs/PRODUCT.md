# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Administrator, the primary audience.** Looks after the sources and finds errors; also manages users
  and settings. Knows Git and access tokens, but has no access to the server. Comes to see what is
  broken and to fix it where the interface says how.
- **User, the second audience.** Logs in, searches, creates API keys and connects their AI agent. Knows
  their agent, but not grimoire.
- **Operator, hardly a user of the interface.** Runs the container. Knows Docker, reverse proxies and
  backups, but not grimoire.

In a small team one person often holds several of these roles. Visitors without an account see the list
of sources and can search the public ones.

## Product Purpose

grimoire is a self-hosted knowledge base for AI agents. It indexes the Markdown documentation in Git
repositories and serves it over MCP and HTTP. An agent asks a question and gets the few sections that
answer it, not a whole documentation set.

The interface is for the people around that: it shows what agents get, which sources fail and which
questions the documentation did not answer.

It succeeds when agents find the sections that answer them, and when an administrator notices and
repairs a failing source without access to the server.

## Positioning

- grimoire only reads. History, review and permissions of the documentation come from Git.
- A query returns only the matching sections within a token budget. Each carries its ID, to read more,
  and the repository, branch and file, to edit it.
- People go on reading the documentation where they already do, for example in MkDocs or Zensical.

These three together are what sets it apart.

## Operating Context

- **Setup:** the operator starts the container and passes on the setup token from its log. The
  administrator creates the first account, adds sources and invites users. Users create an API key and
  connect their agent.
- **Daily work of the administrator:** the overview of what needs attention, sources with their sync
  state and errors, dead links, queries without results, users, all API keys, settings.
- **Daily work of the user:** asking on Start, which gives a logged-in person what an agent gets, and
  looking after their own API keys.
- **Around it:** Git hosts such as GitLab, GitHub, Forgejo and Gitea, documentation sites built with
  MkDocs or Zensical, and agents such as Claude Code.
- **Used in** a desktop browser from 1024 px wide. Below that a page stays usable, scrolling sideways if
  need be; nothing is laid out for phones.

## Capabilities and Constraints

- **Sources:** one path on one branch of a Git repository, internal or public, internal when created.
  Only administrators add, change, sync and delete them. The same repository and path can be registered
  only once.
- **Sync:** every source is checked on a schedule. While one fails, agents keep getting its last good
  state.
- **Search** matches words, not similar meaning.
- **API keys** belong to the user who created them and read all sources or a selection. A new key is
  shown only once.
- **Roles:** administrator, or user without a role. There is no sign-up; an administrator invites, or
  an identity provider the operator configured creates the account.
- **Queries without results** are kept for 30 days, with the key and its owner. Questions asked without
  a key and searches on Start are not recorded.
- **One instance on SQLite.** An update stops it for a moment.
- **JavaScript is required.** Login, password reset, invitation, setup and the single sign-on callback
  stay plain forms.
- **English and German.** Every text exists in both; English is the base.
- **An instance may carry its own name** in place of "grimoire"; the footer names the product.

Terms, one word for one thing: source, page, snippet, slug, sync, dead link, query without results, API
key, access token, identity provider, admin, user, operator. The German ones are in
`.claude/rules/glossary-de.md`.

## Brand Commitments

- **Name:** grimoire, in lower case.
- **Logo:** a closed book out of which a bookmark cuts the letter G. Its files and rules are in
  `docs/brand/logo/`; it is not recoloured, tilted, outlined or given shadows.
- **Voice:** plain, short and exact. No marketing, no jokes, no exclamation marks.
- **The present look stays.** `docs/DESIGN.md` records it.
- The logo identifies an open source project under the MIT license. Trademark registers were not
  searched; that comes before any commercial use.

## Evidence on Hand

- `README.md` and the handbook in `docs/handbook/`, written per role.
- Accepted decisions with the alternatives they reject, in `docs/decisions/`.
- Every text of the interface in `app/messages/en.json` and `app/messages/de.json`.
- The component catalogue, one story per state, next to the components in `app/src/lib/components/`.

The README, handbook, decisions and brand files hold no testimonials, customer names, case studies or
usage figures. Do not make any up.

## Product Principles

1. **Git is the source of truth.** grimoire shows and serves documentation; it never becomes a second
   place to edit it.
2. **Little context, the right one.** Return what answers the question, and name what did not fit.
3. **Say what was not done.** Sources not searched, pages left out and access wider than chosen are
   named, not left to be found out.
4. **Help stands where the fix is done.** An overview leads there instead of explaining it.
5. **Ask in proportion to the harm.** What can be undone asks nothing; what affects others states the
   consequence; what destroys data or breaks links asks for the slug to be typed.

## Accessibility & Inclusion

- Text keeps a contrast of at least 4.5:1 against its ground.
- No state is told by colour alone; a word says it too.
- Every component story runs an automated axe check, and a violation fails it.
- Goal: the keyboard reaches everything. A link skips the header, Escape closes panels, menus and dialogs,
  and focus returns to what opened them; the whole interface has not been checked for it.
- Reduced motion and the light or dark scheme of the system are respected.
- Undecided: no formal standard, such as a WCAG level, is recorded in the repository.
