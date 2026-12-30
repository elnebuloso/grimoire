# 0016 – Sources are internal or public, managed by administrators

| | |
|---|---|
| Status | Accepted |
| Date | 2026-12-30 |
| Deciders | Projectowner |
| Covers | What a source is, who may read it with and without an API key, what the start page shows of a source and where it leads, and who adds, changes and deletes a source |
| Supersedes | 0012 |

## Context

Agents and visitors read the documentation of sources: a path in a Git repository. An instance
serves the documentation an organisation chooses to offer: some of it to everyone, some to its own
people. Several documentation paths in one repository are rare, and agents search across all
documentation unless they ask for less.

The organisation already has a permission system for its repositories; the instance is not meant
to replace it. A question of who holds which source, answered per user in every list, search and
message, would be the start of a second one.

The start page is where people meet the instance: visitors, users and administrators alike. They
want to know which documentation there is, and to get to it.

This ADR restates what is still in force from ADR 0012. Two points change: the start page no longer
shows the stats of a source, and a source there leads to its documentation or its repository.

## Decision

- **Sources are the only unit; nothing groups them.** A source has a name for people and a slug,
  unique across the instance, that agents see in the ID of every page and snippet. Two
  documentation paths in one repository are two sources, each named for what it holds.
- **A source is internal or public**, internal when created, and can be switched either way at any
  time:
  - *public* – read and searched by anyone, without logging in and without an API key;
  - *internal* – read with the API key of any user, and in the interface by anyone logged in.
- **An API key reads public and internal sources**, all of them or a selection; it never hides a
  public source. What keys are and who holds them is ADR 0013.
- **The start page lists every source to anyone**, with its name, description, visibility and
  number of pages, so the scope of the instance is visible before logging in. How a source is doing
  – its sync state, its last check, its dead links, the size of its index – is shown to
  administrators where they manage sources.
- **A source on the start page leads to its documentation site**, or to its repository if it has
  none, for whoever may read the source. For a visitor an internal source is listed without a link,
  and what visitors may try without logging in covers public sources only.
- **Sources have no owner.** Only administrators add, change, sync and delete sources.
- **A private source of an earlier version becomes internal on upgrade**, so no documentation
  disappears.

## Consequences

- Who may read a source is answered by one switch with two positions, the same for every user, and
  a key scope is a plain list of sources.
- An agent narrows a search by naming sources. Who wants the documentation of one product searched
  together names its sources, or searches everything.
- The names, descriptions and page counts of internal sources are visible to anyone who opens the
  start page; their content and addresses are not.
- A user who misses a recent change in an answer cannot see on the start page whether the source is
  behind; they ask an administrator.
- A link to a repository may ask for a login there: the instance does not know who has access to it.
- A user's account gives access to internal documentation and the keys to read it with, nothing
  more. Who wants a repository added asks an administrator.
- Making a source public cannot be taken back from whoever read it in the meantime, which is why a
  new source starts internal.
- The upgrade that removed private sources opened them to every user's keys; the release said so.

## Rejected alternatives

**Stats of every source on the start page, for everyone.** Shows at a glance that the instance is
alive and how current each source is, and reveals no content. But only an administrator can act on a
failed sync or a dead link; for everyone else these figures stand between them and the
documentation they came for.

**Private sources, readable only with their owner's keys.** Decided once (ADR 0007) and taken back:
every reading path has to know the user behind a key, an administrator's key must be kept from
other users' drafts, and a duplicate message must hide what it found. Drafts belong in the
repository until they are ready to be read.

**Owners who manage their own sources.** Removes the administrator as a bottleneck for new
repositories. But without private sources, what a user adds is read by everyone at once, and an
owner who may change it next to administrators who may as well adds a second rule for no reader's
benefit.

**Projects that group several sources.** Several repositories often describe one product, and a
project lets an agent search exactly those with one request. But agents search everything unless
they ask for less, and naming the sources narrows a search just as well. A project is a level that
has to exist before the first source, appears in every ID and every key scope, and would be a
second place to set visibility where the two can contradict each other.

**Rights per source for users or groups.** Covers every case, but it is the permission system the
organisation already runs for its repositories, rebuilt and maintained a second time.

**Internal sources listed only to logged-in users.** Hides that internal documentation exists. But
users are to see how much documentation the instance holds before they log in, and names and page
counts reveal no content.

**Public by default.** Sources usually hold internal documentation; one forgotten switch would
publish it, and that cannot be undone.

## Revision

Reopen when documentation has to be readable by some users and not others, when the existence of a
source must itself stay hidden from visitors, or when agents keep naming the same set of sources
often enough that the set wants a name.
