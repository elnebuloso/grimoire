---
id: TASK-436
title: 'Overview: rank what needs attention, include duplicates'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:24Z'
updated_date: '2026-12-31T01:46:22Z'
field_updated_at:
  status: '2026-12-31T01:46:22.913Z'
  assignee: '2026-12-31T01:34:08.345Z'
  content: '2026-12-31T01:46:22.913Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
  - TASK-430
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/components/AttentionList.stories.svelte
  - app/src/lib/components/AttentionList.svelte
  - app/src/lib/components/SourceTable.svelte
  - app/src/lib/server/admin/status.ts
  - app/src/lib/server/source-list.ts
  - app/src/lib/source-state.ts
  - app/src/lib/sync-fix.ts
  - app/src/routes/manage/+page.svelte
  - app/src/routes/manage/duplicates/+server.ts
  - app/src/routes/manage/manage.e2e.ts
  - app/src/routes/manage/sources/+layout.server.ts
  - app/src/routes/manage/sources/+layout.svelte
  - app/src/routes/manage/sources/sources.spec.ts
  - docs/handbook/admin.md
priority: medium
type: enhancement
ordinal: 498000
workflow_history:
  - at: '2026-12-30T20:47:26Z'
    status: To Do
  - at: '2026-12-31T01:34:08Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T01:46:22Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`/manage`, where an admin lands after login (`AttentionList`, `groupProblems` in `app/src/lib/server/admin/status.ts`).

### Problem
Error, duplicate, dead link and a deliberate pause look alike. The same source name leads to its status here and to its settings there. Duplicates lose their own page.

### What to build
What is broken comes first and in red, with cause and a button that names the fix ("Correct the path") and opens the panel there. Housekeeping follows, quieter. A source name always opens the panel. Duplicates and overlaps are listed here; with more than fit, a way to all of them, for example a filter of the source list. "Pause all syncs" shows here and on the list of sources.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. Keep "Needs attention" with cause and remedy next to the problem: it was the most praised part of the old UI. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Broken sources stand first and apart from housekeeping
- [x] #2 Every duplicate can be reached without the old page
- [x] #3 A paused instance is named on the overview and on the list of sources
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Overview: sync errors under "Needs attention", everything else quieter under "Housekeeping"; an error has a button that names its fix
2. Every name on the overview opens the panel on Edit, as in the list
3. Duplicates cut like the other groups; the rest through a new filter of the source list, where /manage/duplicates leads too
4. The notice of paused syncs also on the list of sources
5. Specs, stories, e2e, handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Only sync errors stand under "Needs attention", in red, each with a button per kind of error (`SYNC_FIX_ACTION`). Duplicates, warnings, dead links, paused and never synced sources are "Housekeeping".
- Names on the overview open the panel on Edit, as in the list of sources.
- Duplicates are cut after five like the others. The list of sources has a filter `?overlaps=yes` for all sources concerned; `/manage/duplicates` leads there.
- The notice of paused syncs stands on the list of sources too.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The overview separates broken sources, with a button that names the fix, from housekeeping. Every duplicate is reachable through a filter of the source list, and paused syncs are named on both pages. Verified with specs, stories, manage.e2e.ts and by hand in dark and light.
<!-- SECTION:FINAL_SUMMARY:END -->
