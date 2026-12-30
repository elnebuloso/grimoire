---
id: TASK-431
title: 'Sources: create a source in steps, checked before saving'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:14Z'
updated_date: '2026-12-30T20:47:49Z'
field_updated_at:
  content: '2026-12-30T20:47:49.915Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-430
priority: high
type: feature
ordinal: 493000
workflow_history:
  - at: '2026-12-30T20:47:16Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`/manage/sources/new` with "Test connection" (`checkSourceAccess` in `app/src/lib/server/admin/source-access.ts`) and the refusal of duplicates and overlaps (`app/src/lib/server/admin/sources.ts`).

### Problem
"Test connection" says "Reachable" for a path that is refused as a duplicate afterwards. Overlaps come one at a time. An empty path indexed a whole repository with 4,755 pages without a warning.

### What to build
In the panel, in two steps:
1. Repository: Git URL, branch, path, credentials for a private one. "Next" checks everything: address, access, branch, path, duplicates and all overlaps at once, and counts the Markdown files the path and the exclusions select.
2. Name (suggested from the repository), short description, schedule, visibility, with "Connection works. 42 pages found." above. Then "Create source"; the panel shows its status and the first sync.
Many pages (suggested: more than 1,000) or an empty path are named before going on.

### Notes for the implementer
The number of pages needs the tree of the branch: `remotePathExists` already fetches it, count from there rather than cloning. The token travels between the steps as an encrypted form secret (`form-secret.ts`), never in clear. The slug is fixed at creation: say so where the name is typed, and name the limit of 80 characters. The hint of a wrong path ("… or leave it empty for the whole repository", `SYNC_FIX` and the field label) must no longer recommend the empty path. The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Next refuses a bad address, branch, path or duplicate at its field, and names all overlaps at once
- [ ] #2 The second step names the number of pages found, and an empty path or very many pages are pointed out
- [ ] #3 A created source appears in the list with its first sync running
<!-- AC:END -->
