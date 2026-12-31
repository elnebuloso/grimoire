---
id: TASK-432
title: 'Sources: status, pages and history in the panel'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:16Z'
updated_date: '2026-12-31T00:10:38Z'
field_updated_at:
  status: '2026-12-31T00:10:38.073Z'
  assignee: '2026-12-30T23:59:54.918Z'
  content: '2026-12-31T00:10:38.073Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-430
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/server/admin/sources.ts
  - app/src/lib/server/admin/status.spec.ts
  - app/src/lib/server/admin/status.ts
  - app/src/routes/manage/dead-links/+page.server.ts
  - app/src/routes/manage/dead-links/+page.svelte
  - app/src/routes/manage/dead-links/dead-links.spec.ts
  - app/src/routes/manage/manage.e2e.ts
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/+page.server.ts
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/+page.svelte
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/StatusTab.svelte
  - app/src/routes/manage/sources/sources.spec.ts
  - docs/handbook/admin.md
priority: medium
type: feature
ordinal: 494000
workflow_history:
  - at: '2026-12-30T20:47:18Z'
    status: To Do
  - at: '2026-12-30T23:59:54Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T00:10:38Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`StatusTab`, `PagesTab` and `HistoryTab` in `app/src/routes/manage/sources/[id]/[[tab=tab]]/`.

### Problem
They are tabs of a page that goes. With a sync error five facts come before the error, "4, 15, 2230" has to be decoded, and with many dead links the page became 42,000 px long.

### What to build
- Status: the error first, then state, last check, pages, snippets, tokens, commit, dead links, each on its own line; "Sync now" and "Pause". A duplicate or overlap is a note with a link to the other source. Dead links are a number that leads to `/manage/dead-links` filtered by this source.
- Pages: the list; a click shows the preview in the same panel with "Back to all pages" on top. The panel keeps its width.
- History: as today.
- The old addresses open the panel at the tab.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 All three tabs work in the panel under their old addresses
- [x] #2 An error stands before the facts, and dead links are a link instead of a list
- [x] #3 The preview opens in the panel and leads back to the list of pages
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Status: error, then a note per duplicate or overlap, then one fact per line, then warnings; dead links as a count that links
2. /manage/dead-links?source=<id> lists all dead links of one source; the 20-per-source cut leads there
3. Action ?/pause, its button beside Sync now on Status, without marking the hidden settings form as changed
4. Pages: "Back to all pages"
5. Specs, manage.e2e.ts, handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- "Sync now" stays in the head of the panel on every tab; "Pause"/"Resume" stands beside it on Status only.
- `?/pause` keeps the settings form behind the tabs in step, so pausing is no unsaved change there.
- `/manage/dead-links?source=<id>` is new and lists all dead links of one source; "Show n more" on the full page leads there instead of to the Status tab.
- "Last sync" stays among the facts although the task does not list it: with an error it says how old the index is.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Status shows the error first, then duplicates, then one fact per line, with dead links as a number leading to the filtered list, and Pause/Resume. The preview leads back to all pages; History is unchanged. Verified with specs, all of manage.e2e.ts, and by hand in the agent environment in dark and light.
<!-- SECTION:FINAL_SUMMARY:END -->
