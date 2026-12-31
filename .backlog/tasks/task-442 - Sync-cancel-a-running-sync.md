---
id: TASK-442
title: 'Sync: cancel a running sync'
status: To Do
assignee: []
created_date: '2026-12-31T02:58:05Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A sync of a large source runs for minutes and holds the single sync slot, so every other source waits. Since TASK-433 its progress shows, but a sync started by mistake, such as of a whole repository, can only be ended by a restart. The UX review of 2026-12-30 asked for it.

The indexing runs in a process group of its own; `indexInProcess` in `app/src/lib/server/sync/sync.ts` kills it at the deadline with `killGroup`, and `queue.ts` knows what is queued. A cancelled run must not count as a sync error, or the red number in the side menu appears, and the previous index stays.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An admin can cancel a queued or running sync in the panel of the source
- [ ] #2 The previous index stays, and the history says the sync was cancelled
- [ ] #3 The next waiting source starts syncing at once
<!-- AC:END -->
