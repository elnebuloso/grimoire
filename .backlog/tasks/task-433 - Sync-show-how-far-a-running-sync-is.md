---
id: TASK-433
title: 'Sync: show how far a running sync is'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:18Z'
labels:
  - sync
milestone: Night blue UI
dependencies:
  - TASK-432
priority: medium
type: feature
ordinal: 495000
workflow_history:
  - at: '2026-12-30T20:47:20Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
A sync indexes in a child process; the UI polls `sync-pending` and shows "syncing…".

### Problem
A sync of six minutes gave no sign of its size, and the lists still said "synced".

### What to build
While a source syncs, the list, the overview and the panel say so, with the number of pages done of all once it is known ("loading, 1,200 of 4,755").

### Notes for the implementer
The child process (`index-worker.ts`) sends only its result today; look at `page-log.ts`, which already records the page being parsed. A new field on `IndexJob` also goes into `scripts/image-smoke.sh`, see `.claude/memory/sync-and-search.md`. `--changed` does not reach `sync.spec.ts` from there. Cancelling a sync was wished for in the review too: not part of this task. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 List and panel show the same state while a source syncs
- [ ] #2 The number of pages done and in total appears during the indexing
- [ ] #3 make benchmark shows no unintended difference
<!-- AC:END -->
