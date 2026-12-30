---
id: TASK-437
title: 'Dead links: lead to the file on the Git host'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:27Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
priority: medium
type: feature
ordinal: 499000
workflow_history:
  - at: '2026-12-30T20:47:29Z'
    status: To Do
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
- [ ] #1 A dead link opens its file on the Git host, and an unknown host gets plain text
- [ ] #2 The list can be filtered, paged and copied per source
- [ ] #3 No address contains credentials
<!-- AC:END -->
