---
id: TASK-442
title: 'Sync: cancel a running sync'
status: Done
assignee: []
created_date: '2026-12-31T02:58:05Z'
updated_date: '2026-12-31T10:47:34Z'
field_updated_at:
  status: '2026-12-31T10:47:34.524Z'
  content: '2026-12-31T10:47:34.524Z'
labels:
  - sync
  - admin
dependencies: []
priority: medium
type: feature
ordinal: 504000
workflow_history:
  - at: '2026-12-31T02:58:07Z'
    status: To Do
  - at: '2026-12-31T10:33:50Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T10:47:34Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A sync of a large source runs for minutes and holds the single sync slot, so every other source waits. Since TASK-433 its progress shows, but a sync started by mistake, such as of a whole repository, can only be ended by a restart. The UX review of 2026-12-30 asked for it.

The indexing runs in a process group of its own; `indexInProcess` in `app/src/lib/server/sync/sync.ts` kills it at the deadline with `killGroup`, and `queue.ts` knows what is queued. A cancelled run must not count as a sync error, or the red number in the side menu appears, and the previous index stays.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An admin can cancel a queued or running sync in the panel of the source
- [x] #2 The previous index stays, and the history says the sync was cancelled
- [x] #3 The next waiting source starts syncing at once
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Queue: one AbortController per source, `cancel(sourceId)` ends the running sync and the one waiting behind it; a cancelled wait leaves its lane at once
2. Sync: the signal stops git and the process group of the indexing; outcome `cancelled`, stored error untouched, the commit remembered in `sources.cancelled_commit` so the schedule does not start it again
3. Migration 0016: `cancelled` as outcome of `sync_runs`, column `cancelled_commit`
4. Panel: button "Cancel sync" while a sync runs, message and history entry
5. Specs, a look in the agent environment, handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- A cancel ends the running sync and the one waiting behind it for the same source.
- The cancelled commit is kept in `sources.cancelled_commit`: otherwise the schedule would start the same sync again within minutes. A new commit, "Sync now" or changed index settings sync again. Cancelled before the check named a commit, the next check starts over.
- A stored error stays as it was; a cancel neither adds nor hides one.
- Cancelled after the new index went live, while the old one is deleted, the run counts as synced.
- git runs in a process group of its own during a sync: killing `git clone` alone left `git remote-https` downloading. `execFile` cannot do that, so `git.ts` uses `spawn`.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
"Cancel sync" in the panel of a source ends its queued or running sync; the index stays, the history says cancelled, the next source starts. Migration 0016 (outcome `cancelled`, column `cancelled_commit`). Verified: server specs, lint, manage.e2e.ts, and by hand in the agent environment with 2,520 pages: cancelled while indexing, cloning and waiting, the next source started at once.
<!-- SECTION:FINAL_SUMMARY:END -->
