---
id: TASK-431
title: 'Sources: create a source in steps, checked before saving'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:14Z'
updated_date: '2026-12-30T23:58:03Z'
field_updated_at:
  status: '2026-12-30T23:58:03.040Z'
  assignee: '2026-12-30T23:41:38.384Z'
  content: '2026-12-30T23:58:03.040Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-430
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/components/NameField.svelte
  - app/src/lib/components/SourceSettingsFooter.stories.svelte
  - app/src/lib/components/SourceSettingsFooter.svelte
  - app/src/lib/components/SourceSettingsForm.stories.svelte
  - app/src/lib/components/SourceSettingsForm.svelte
  - app/src/lib/components/SourceTable.svelte
  - app/src/lib/server/admin/source-access.spec.ts
  - app/src/lib/server/admin/source-access.ts
  - app/src/lib/server/admin/sources.spec.ts
  - app/src/lib/server/admin/sources.ts
  - app/src/lib/server/sync/git.ts
  - app/src/routes/manage/manage.e2e.ts
  - app/src/routes/manage/sources/+layout.server.ts
  - app/src/routes/manage/sources/+layout.svelte
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/+page.server.ts
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/+page.svelte
  - app/src/routes/manage/sources/sources.spec.ts
  - docs/handbook/admin.md
priority: high
type: feature
ordinal: 493000
workflow_history:
  - at: '2026-12-30T20:47:16Z'
    status: To Do
  - at: '2026-12-30T23:41:38Z'
    from: To Do
    status: In Progress
  - at: '2026-12-30T23:58:03Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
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
- [x] #1 Next refuses a bad address, branch, path or duplicate at its field, and names all overlaps at once
- [x] #2 The second step names the number of pages found, and an empty path or very many pages are pointed out
- [x] #3 A created source appears in the list with its first sync running
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. git.ts: list the Markdown files below a path from the blob-less clone remotePathExists already makes
2. source-access.ts: checkAccess optionally counts the pages the exclusions leave
3. sources.ts: locationProblem (URL, branch, path, exclusions) split from sourceProblem; sourceConflict names all overlaps; name suggested from the repository
4. Action ?/check for /manage/sources/new; one form with both steps, the token travels in the existing encrypted field
5. The list shows a running sync
6. Texts, specs, stories, manage.e2e.ts, the handbook paragraphs on the form
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Both steps are one form: the first posts to `?/check`, the second to `?/save` with everything of the first; the token travels in the existing `encryptedToken` field.
- Overlaps do not stop Next: step 2 names all of them and asks for the confirmation. A duplicate is refused in step 1 before the Git server is asked.
- The number of pages comes from the tree of the branch. Directories linked by a symlink are not counted, although the sync follows them.
- Documentation site and Paused are not in the steps, only under Edit, as the task lists the fields of step 2.
- The list of sources now shows "syncing…" and follows it; before, it never showed a running sync.
- `NameField` lost what was typed when its parent passed new props with the same value; fixed there.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
New source in two steps with a check of address, access, branch, path, duplicate and all overlaps, and the number of pages before it is created. Verified with specs, stories in light and dark, all of manage.e2e.ts, and by hand in the agent environment (4,762 pages for the whole fixture repository).
<!-- SECTION:FINAL_SUMMARY:END -->
