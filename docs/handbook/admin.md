# Management area

!!! info "Prerequisites"
    - Reader: admin, with an account that has the admin role.

    New to grimoire? Read [Concepts](index.md) first. Logging in and your own password are under
    [Your account and API keys](users.md).

## First start

Open grimoire. While no admin exists, it leads to the setup, which asks for the setup token: the
operator finds it in the server log (see [Setup token](docker.md#setup-token)). A restart of the server
voids it.

After that, [add the sources](#sources) and [invite the users](#users).

## Sources

A source is one path on one branch of a Git repository. For two paths of one repository, add two
sources.

!!! warning "A source instructs every agent that reads it"
    Agents act on what they find, and grimoire serves the branch as it is. Whoever can push to the
    branch tells every connected agent what to do: use one that only changes through reviewed merge
    requests.

**New source** checks the repository before it asks for the rest. What to know before you fill it in:

- **Path**: name the directory that holds the documentation. An empty path indexes the whole
  repository.
- **Exclusions** are glob patterns relative to the repository root, not to the path, such as
  `docs/drafts/**`. They keep pages out, not the files other pages include. If a change to a saved
  source leaves no page, grimoire says so and saves it only once you confirm.
- **Short description**: agents choose where to search by it. Name what the documentation covers, such
  as `Login, sessions and tokens of the auth service`.
- **Visibility**: a public source can be read by anyone who can reach grimoire, without a key. What
  was read while a source was public cannot be taken back. Internal sources are listed on the start
  page as well, to visitors without an account too, with name, description and number of pages but
  without their content. Before you save a public source as internal, the form says how many API keys
  lose it: those limited to other sources.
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
lists only them. The **Status** tab of a source names the other one. Before you delete a duplicate, move
the API keys limited to it to the other source: they lose a source that is deleted.

### Changing a slug

!!! warning "Breaks references"
    The slug is part of every ID of the source. IDs that agents have stored and addresses such as
    `/sources/<slug>` in their configuration stop working at once. Renaming the source keeps the slug
    and breaks nothing.

### Changing a path

An ID also holds the path of its file below the path of the source. Widen that from `docs` to the whole
repository, and `<source>/setup` becomes `<source>/docs/setup`: with the next sync, IDs that agents have
stored stop working. The form says so once the path differs from the saved one.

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
- **Which links lead nowhere?** `Management > Dead links` lists them by source. Search by source, file,
  target or problem, or choose a source and a problem behind **Filter**. "Widen the path" at a link that
  leads outside its source opens the path in the settings of that source; another path
  [changes snippet IDs](#changing-a-path). **Copy list** beside a source
  copies those of its links that are listed, on all pages, for the people who own the documentation. The
  time of its last sync tells whether a repair is in already; "Error" or "Paused" beside it means that none
  gets in until a sync succeeds, and leads to the source. A file name opens the file on GitHub, GitLab,
  Bitbucket, Codeberg, Gitea and Forgejo, if the host name tells which it is; else the repository and its
  branch stand beside the source. A source that was never synced is not checked; the line
  above the list names those.

## Queries without results

`Management > Queries without results` shows what agents asked and the documentation did not answer. The
search matches words, not synonyms, so the documentation lacks the topic or names it differently.

1. Look at **Outcome**. "Nothing found for:" means the agent got no answer, as no searched source
   contains any of the words named; "Answered in part, without:" names those that none contains. "Only
   similar words found, instead of:" means that none of its words occur there: the agent got sections
   about words spelled much like them, rarely an answer. A product name is usually a missing topic, a
   misspelling a typo of the agent, and a word in another language a question the agent has to repeat in
   that of the documentation. The select **Outcome** beside the search lists only one of the three. A
   missing word lists the questions that miss it; the × beside it above the list ends that. **Often
   missing** names the words missing in the most of the questions listed, each with the number of
   questions that miss it, however often they were asked.
2. Look whether the words were found in another source, spelled as in the question. If the agent did not
   search it, sharpen the short descriptions of both sources; their names lead there. If the key does not
   read it, ask its owner, who is named with the key, to add the source to the key; for a key of your own
   the row opens its form.
3. Once the documentation has changed, open the question on Start to check it. Start searches all sources,
   so it may find what the agent missed in those it searched; the row says so where that can be.

Each question has one row, which counts all its asks; questions that differ only in capitals or the
closing mark are the same. It was asked across all sources, unless a line says what was searched. Where
keys with other sources got another result, the row names each result with what was searched and the
keys it is about, and the filter lists the question under each of them.

The search looks at everything a row shows: question, outcome, missing words, sources, keys and their
owners. Several words find the rows that hold all of them, in any order, as in every list.

- **Copy list** copies the questions listed, on all pages, with what was missing and the sources that
  hold the words, for whoever writes the documentation. Its heading says what the list was filtered by.
  It names neither keys nor owners.
- **Remove the n listed** appears once a search, an outcome or a missing word lists more than one. It
  removes them on all pages, each with all its outcomes, and how often and with which keys they were asked
  is lost; a question comes back when an agent asks it again without a result. The list then shows all that
  remain. The menu of a row removes a single one.

Questions are stored as agents sent them, up to 500 characters, and are deleted after 30 days.
Questions asked without an API key are not recorded. A key that was renamed stands beside its questions
with its new name. Once a key is revoked, its name stays there, but not its owner.

## API keys

`Management > All API keys` lists the keys of all users. Revoke those that leaked or are no longer
needed; only the owner can change the name, the sources or the expiry of a key. The number of keys in the
list of users leads to the keys of that one owner.

The filter **Status** finds the keys to look after:

- **Expired**: no longer accepted.
- **Expiring soon**: the last day is today or within the next 14 days.
- **Unused in the last 90 days**: also a key never used, however new. An expired key can be
  listed here too.

A key ends with the account it belongs to. Create keys for machines in an account that stays.

## Users

The list shows invitations above the accounts. Sort it by address or by the number of API keys, which puts
the accounts first. Filter it by role or by state: accounts, open invitations, expired invitations,
invitations whose admin role will not be granted, which are found under both roles, or accounts with no
way to log in. A search for an address nobody has offers to invite it.

### Inviting

An invitation works once and for 7 days. Where grimoire sends no mail, or the mail fails, it shows you
the link once, to pass on yourself; why a mail failed is in the server log. An expired invitation is replaced when you invite the address again;
the new one has the role you choose then, and the dialog tells you if the expired one was for an admin.

Sending an invitation again keeps its role. To change the role, withdraw the invitation and invite the
address anew.

An invitation as an admin makes the person an admin only if whoever sent it last still is one when it is
accepted, so the list names them. Otherwise it says `Admin role will not be granted`: send the invitation
again to vouch for it yourself. Before an admin loses the role or is deleted, the dialog says how many of their open
invitations this concerns.

Users of an identity provider may get an account without an invitation; the operator decides that (see
[Who gets an account](sso.md#who-gets-an-account)).

### Password link

For a user who has no password or forgot it, choose **Send password link** in the menu of their row:
grimoire mails them the link. Where it sends no mail, the entry is called **Create password link** and
shows you the link once, to pass on yourself; you also get it when the mail fails. The link works once
and for 24 hours. Pass it on only to the owner of the account: whoever holds it can take the account
over.

### Roles

An admin can do everything described on this page. Making someone an admin asks for your own password;
without one, set it first (see [Setting a first password](users.md#setting-a-first-password)). The
last admin cannot give up the role.

### Removing a login

The menu of a user's row removes their login through an identity provider, which ends all their
sessions. Without a password or another provider, the list then says `No way to log in`: a password
link lets them in, and once one is created, the list says until when it works. Their API keys keep
working: revoke them under **All API keys** if they should end too. You remove a login of
your own under **Account**, which keeps the last one.

### Deleting a user

Deleting a user ends their sessions and API keys at once and cannot be undone. If the user has API keys,
you type their email address to confirm. Someone who can log in
through an identity provider that creates accounts gets a new, empty one at their next login: have them
blocked there too.
