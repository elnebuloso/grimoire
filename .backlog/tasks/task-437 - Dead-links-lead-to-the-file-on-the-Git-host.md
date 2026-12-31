---
id: TASK-437
title: 'Dead links: lead to the file on the Git host'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:27Z'
updated_date: '2026-12-31T01:55:50Z'
field_updated_at:
  status: '2026-12-31T01:55:50.560Z'
  assignee: '2026-12-31T01:46:42.232Z'
  content: '2026-12-31T01:55:50.560Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/components/AttentionList.stories.svelte
  - app/src/lib/components/AttentionList.svelte
  - app/src/lib/components/DataTable.stories.svelte
  - app/src/lib/components/DataTable.svelte
  - app/src/lib/components/DeadLinkList.stories.svelte
  - app/src/lib/components/DeadLinkList.svelte
  - app/src/lib/server/admin/status.spec.ts
  - app/src/lib/server/admin/status.ts
  - app/src/lib/server/reading-links.spec.ts
  - app/src/lib/server/reading-links.ts
  - app/src/routes/manage/dead-links/+page.server.ts
  - app/src/routes/manage/dead-links/+page.svelte
  - app/src/routes/manage/dead-links/dead-links.spec.ts
  - docs/handbook/admin.md
  - app/src/lib/dead-links.ts
priority: medium
type: feature
ordinal: 499000
workflow_history:
  - at: '2026-12-30T20:47:29Z'
    status: To Do
  - at: '2026-12-31T01:46:42Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T01:55:50Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`/manage/dead-links` (`DeadLinkList`).

### Problem
A click opens a preview at the top of the page, where the link cannot be repaired. Repository and file are plain text.

### What to build
A click opens the file on the Git host. Grouped by source with one filter (source, file, target) and pages, each entry saying whether the file or the section is missing. "Copy list" per source, to hand it to the team that owns the documentation. One sentence on top: a repaired link disappears with the next sync.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. The table `links` holds page, section and resolved target only. The draft also shows the line and the link as written; both need a migration and a new indexing and are not part of this task: create a follow-up if the owner wants them. Work out the address of a file for GitHub, GitLab, Gitea and Bitbucket, and show plain text for an unknown host. Never build a link with credentials in it (`redactUrl`). Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A dead link opens its file on the Git host, and an unknown host gets plain text
- [x] #2 The list can be filtered, paged and copied per source
- [x] #3 No address contains credentials
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. reading-links.ts: address of a file only for a known Git host, undefined otherwise
2. deadLinks(): file in the repository, its address, and what is missing (page, section, or outside the source)
3. DataTable: optional heads for groups of rows; the page becomes one filterable, paged table grouped by source, with Copy list per source
4. Overview leads to ?source=<id>; DeadLinkList goes
5. Specs, stories, e2e, handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- A third case beside a missing file and a missing section: the link leaves the path of the source ("outside the source"); the index does not know whether there is a file.
- Known hosts: GitHub, GitLab, Gitea, Forgejo, Codeberg (self-hosted ones by the product in the host name) and Bitbucket Cloud. Bitbucket Data Center has other addresses and gets plain text.
- "Copy list" copies every dead link of the source, whatever the filter and the page show.
- `DataTable` can put rows under heads (`group`). `DeadLinkList` is gone.
- The line and the link as written stay out, as the task says: they need a migration and a new indexing.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Dead links are one filterable, paged table grouped by source; a click opens the file on its Git host, each entry says what is missing, and the list of a source can be copied. No address carries credentials. Verified with specs, stories, manage.e2e.ts and by hand against GitHub.
<!-- SECTION:FINAL_SUMMARY:END -->
