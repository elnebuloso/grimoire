# Management area

!!! info "Prerequisites"
    - Reader: admin, with an account that has the admin role.

    New to grimoire? Read [Concepts](index.md) first. Logging in and your own password are under
    [Your account and API keys](users.md).

## First start

Open grimoire. While no admin exists, it leads to the setup, which asks for the setup token. The
operator finds the token in the server log (see [Setup token](docker.md#setup-token)). A restart of the
server replaces it with a new one.

After that, [add the sources](#sources) and [invite the users](#users).

## Sources

A source is one path on one branch of a Git repository. For two paths of one repository, add two
sources.

!!! warning "A source instructs every agent that reads it"
    Agents act on what they find, and grimoire serves the branch as it is. Whoever can push to the
    branch tells every connected agent what to do, so use a branch that only changes through reviewed
    merge requests.

**New source** checks the repository before it asks for the rest. What to know before you fill it in:

- **Path**: name the directory that holds the documentation. An empty path indexes the whole
  repository.
- **Exclusions** are glob patterns relative to the repository root, not to the path, such as
  `docs/drafts/**`. They leave out pages, but not files that other pages include. If a change to a saved
  source leaves no page, grimoire says so and saves it only once you confirm.
- **Short description**: agents use it to choose where to search. Name what the documentation covers,
  such as `Login, sessions and tokens of the auth service`.
- **Visibility**: a public source can be read by anyone who can reach grimoire, without a key. What was
  read while a source was public cannot be taken back. The start page also lists internal sources, even
  to visitors without an account. It shows their name, description and number of pages, but not their
  content. Before you save a public source as internal, the form says how many API keys lose access to
  it: those limited to other sources.
- **Documentation site**, on a saved source: the address where the path is published. Search hits on
  the start page then lead there. Leave it empty for a site built with `use_directory_urls: false`,
  because grimoire would link to addresses that do not exist there.

Which Markdown is understood is under [How grimoire reads Markdown](writing.md). Messages and errors
with their fixes are under [Source errors](sync-errors.md).

### Access tokens per Git host

A private repository needs a token that can only read:

| Git host | Username | Token |
|---|---|---|
| GitLab | The deploy token's username | Deploy token with scope `read_repository` (`Settings > Repository > Deploy tokens`) |
| GitHub | Any | Fine-grained personal access token for the repository, `Contents: read-only` (`Settings > Developer settings > Personal access tokens > Fine-grained tokens`) |
| Forgejo | Any | Access token with read access to repositories (`Settings > Applications > Access tokens`) |

### Duplicate sources

The same repository and path can be registered only once, on whatever branch. To read another version,
change the branch of the existing source.

Where the path of one source lies inside that of another, such as `docs` and `docs/api`, agents find
the inner pages twice. Exclude the inner directory in the outer source (`docs/api/**`). Save both
anyway only if the inner part needs a visibility of its own.

`Management > Sources` marks such sources as **Duplicate** or **Overlap**, and **Filter > Duplicates**
`Management > Sources` marks such sources as **Duplicate** or **Overlap**, and **Filter > Duplicates**
lists only them. The **Status** tab of a source names the other one. API keys limited to a source lose
it when it is deleted, so move them to the other source before you delete a duplicate.

### Changing a slug

!!! warning "Breaks references"
    The slug is part of every ID of the source. IDs that agents have stored and addresses such as
    `/sources/<slug>` in their configuration stop working at once. Renaming the source keeps the slug
    and breaks nothing.

### Changing a path

An ID also holds the path of its file below the path of the source. If you widen that path from `docs`
to the whole repository, `<source>/setup` becomes `<source>/docs/setup`. IDs that agents have stored
stop working with the next sync. The form says so once the path differs from the saved one.

## Syncing

grimoire checks every source on a schedule, every 5 minutes unless the operator or the source sets
another, and indexes it when the branch has a new commit. Agents get the previous state until that is
done. Sources are indexed one after the other, so a large one delays the others.

**Sync now**, **Cancel sync**, **Pause** and **Resume** are in the menu of a source's row
in `Management > Sources` and on its **Status** tab.

- **To take over a change at once**, use **Sync now**. It also works on a paused source.
- **To stop a sync that runs or waits**, use **Cancel sync**. Agents keep the previous state, and
  the next waiting source starts. The schedule does not start that sync again: the source waits for a
  new commit, **Sync now** or a change of its URL, branch, path or exclusions. Only a sync cancelled
  before the Git server named the latest commit starts again at the next check.
- **While a repository moves or its token is replaced**, use **Pause**. Agents keep reading the
  last state of the source.
- **To stop all syncs**, use **Pause all syncs** in `Management > Settings`. Agents keep reading the last
  state of every source. Sources paused on their own stay paused when you resume all syncs there.

## Checking what agents get

- **Would an agent find it?** Ask on the start page. Logged in, you search all sources and get what an
  agent gets; the search is not recorded.
- **How was a page split?** Open it on the **Pages** tab of its source.
- **Which links lead nowhere?** See [Dead links](#dead-links).

### Dead links

`Management > Dead links` lists the dead links by source. Search by source, file, target or problem, or
choose a source and a problem under **Filter**. A source that was never synced is not checked; the line
above the list names those.

- **A link leads outside its source:** "Widen the path" opens the path in the settings of that source.
  Another path [changes snippet IDs](#changing-a-path).
- **Does someone else own the documentation?** Use **Copy list** beside a source. It copies those of
  its links that are listed, on all pages, so you can pass them on.
- **Is a repair in already?** The time of the last sync tells. "Error" or "Paused" beside it means that
  no repair gets in until a sync succeeds, and leads to the source.
- **Where is the file?** Its name opens it on GitHub, GitLab, Bitbucket, Codeberg, Gitea and Forgejo, if
  the host name tells which it is. Otherwise the repository and its branch are named beside the source.

## Queries without results

`Management > Queries without results` shows what agents asked and the documentation did not answer. The
search matches words, not synonyms, so either the documentation lacks the topic or it uses another name
for it.

1. Look at **Outcome**:

    - "Nothing found for:" means the agent got no answer. No searched source contains any of the words
      named.
    - "Answered in part, without:" names the words that no searched source contains.
    - "Only similar words found, instead of:" means that none of the question's words occur there. The
      agent got sections about words spelled much like them, which are rarely an answer.

    A product name is usually a missing topic, and a misspelling is a typo of the agent. If the word is
    in another language, the agent has to ask again in the language of the documentation.

2. Look whether the words were found in another source, spelled as in the question. If the agent did not
   search that source, sharpen the short descriptions of both sources; their names lead there. If the
   key does not read it, ask the owner, who is named with the key, to add the source. For a key of your
   own, the row opens its form.
3. Once the documentation has changed, open the question on Start to check it. Start searches all
   sources, so it may find what the agent missed in those it searched. The row says so where that can
   be.

To narrow the list, choose one of the three outcomes under **Outcome** beside the search, or a missing
word to see the questions that miss it. The × beside that word above the list clears it again. **Often
missing** names the words that the largest number of listed questions miss. The number beside each word
counts those questions, however often they were asked.

Each question has one row, which counts how often it was asked. Questions that differ only in capitals
or the closing mark are the same. A question was asked across all sources, unless a line says what was
searched. If keys with other sources got another result, the row names each result with what was
searched and the keys it is about, and the filter lists the question under each of them.

The search looks at everything a row shows: question, outcome, missing words, sources, keys and their
owners. Several words find the rows that hold all of them, in any order, as in every list.

- **Copy list** copies the questions listed, on all pages, with what was missing and the sources that
  hold the words. Give it to whoever writes the documentation. Its heading says what the list was
  filtered by. It names neither keys nor owners.
- **Remove the n listed** appears once a search, an outcome or a missing word lists more than one. It
  removes them on all pages, each with all its outcomes. How often and with which keys they were asked
  is lost. A question comes back when an agent asks it again without a result. Afterwards the list shows
  all that remain. To remove a single question, use the menu of its row.

Questions are stored as agents sent them, up to 500 characters, and are deleted after 30 days. Questions
asked without an API key are not recorded. If a key is renamed, its questions show the new name. Once a
key is revoked, its name stays there, but not its owner.

## API keys

`Management > All API keys` lists the keys of all users. Revoke those that leaked or are no longer
needed. Only the owner can change the name, the sources or the expiry of a key. In the list of users,
the number of keys leads to the keys of that one owner.

The filter **Status** finds the keys to look after:

- **Expired**: no longer accepted.
- **Expiring soon**: the last day is today or within the next 14 days.
- **Unused in the last 90 days**: this includes keys that were never used, however new. An expired key
  can be listed here too.

A key is deleted with the account it belongs to. Create keys for machines in an account that stays.

## Users

The list shows invitations above the accounts. Sorting by the number of API keys puts the accounts
first; you can also sort by address. Filter by role or by state: accounts, open invitations, expired
invitations, invitations whose admin role will not be granted, or accounts with no way to log in.
Invitations whose admin role will not be granted are found under both roles. If you search for an
address nobody has, the list offers to invite it.

### Inviting

An invitation works once and for 7 days. Where grimoire sends no mail, or the mail fails, it shows you
the link once, to pass on yourself. Why a mail failed is in the server log.

If you invite an address again whose invitation has expired, the new one replaces it and has the role
you choose then. The dialog tells you if the expired one was for an admin.

Sending an invitation again keeps its role. To change the role, withdraw the invitation and invite the
address again.

An invitation as an admin gives the admin role only if whoever sent it last is still an admin when it is
accepted, so the list names them. Otherwise it says `Admin role will not be granted`. Send the
invitation again to vouch for it yourself. Before an admin loses the role or is deleted, the dialog says
how many of their open invitations this concerns.

Users of an identity provider may get an account without an invitation; the operator decides that (see
[Who gets an account](sso.md#who-gets-an-account)).

### Password link

For a user who has no password or forgot it, choose **Send password link** in the menu of their row, and
grimoire mails them the link. Where it sends no mail, the entry is called **Create password link** and
shows you the link once, to pass on yourself. You also get the link when the mail fails.

The link works once and for 24 hours. Pass it on only to the owner of the account, because whoever holds
it can take the account over.

### Roles

An admin can do everything described on this page. To make someone an admin, you need your own password.
If you have none, set it first (see [Setting a first password](users.md#setting-a-first-password)). The
last admin cannot give up the role.

### Removing a login

The menu of a user's row removes their login through an identity provider, which ends all their
sessions. If they have no password and no other provider, the list then says `No way to log in`. A
password link lets them in, and once one is created, the list says until when it works.

Their API keys keep working. Revoke them under **All API keys** if they should end too. You remove a
login of your own under **Account**, where the last one cannot be removed.

### Deleting a user

Deleting a user ends their sessions and API keys at once and cannot be undone. If the user has API keys,
you type their email address to confirm. Someone who can log in through an identity provider that
creates accounts gets a new, empty one at their next login, so have them blocked there too.
