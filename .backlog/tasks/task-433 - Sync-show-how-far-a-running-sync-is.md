---
id: TASK-433
title: 'Sync: show how far a running sync is'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:18Z'
updated_date: '2026-12-31T00:52:30Z'
field_updated_at:
  status: '2026-12-31T00:52:30.103Z'
  assignee: '2026-12-31T00:11:19.247Z'
  content: '2026-12-31T00:52:30.103Z'
labels:
  - sync
milestone: Night blue UI
dependencies:
  - TASK-432
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/hooks.server.ts
  - app/src/lib/components/SourceTable.svelte
  - app/src/lib/components/StatusBadge.stories.svelte
  - app/src/lib/components/StatusBadge.svelte
  - app/src/lib/poll-syncs.spec.ts
  - app/src/lib/poll-syncs.ts
  - app/src/lib/running-syncs.svelte.ts
  - app/src/lib/server/sync/index-worker.ts
  - app/src/lib/server/sync/index.ts
  - app/src/lib/server/sync/queue.spec.ts
  - app/src/lib/server/sync/queue.ts
  - app/src/lib/server/sync/sync-logic.spec.ts
  - app/src/lib/server/sync/sync.spec.ts
  - app/src/lib/server/sync/sync.ts
  - app/src/lib/source-state.ts
  - app/src/routes/access.spec.ts
  - app/src/routes/manage/+page.server.ts
  - app/src/routes/manage/+page.svelte
  - app/src/routes/manage/manage.e2e.ts
  - app/src/routes/manage/sources/+layout.server.ts
  - app/src/routes/manage/sources/+layout.svelte
  - app/src/routes/manage/sources/+page.server.ts
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/+page.server.ts
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/+page.svelte
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/StatusTab.svelte
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/sync-poll.spec.ts
  - app/src/routes/manage/sources/[id]/[[tab=tab]]/sync-poll.ts
  - app/src/routes/manage/sources/[id]/sync-pending/+server.ts
  - app/src/routes/manage/sources/sources.spec.ts
  - app/src/routes/manage/syncs/+server.ts
  - docs/handbook/admin.md
  - scripts/image-smoke.sh
priority: medium
type: feature
ordinal: 495000
workflow_history:
  - at: '2026-12-30T20:47:20Z'
    status: To Do
  - at: '2026-12-31T00:11:19Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T00:52:30Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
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
- [x] #1 List and panel show the same state while a source syncs
- [x] #2 The number of pages done and in total appears during the indexing
- [x] #3 make benchmark shows no unintended difference
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. index-worker.ts sends {progress: {done, total}} about once a second while parsing; sync.ts hands it on
2. sync/index.ts: runningSyncs() names every pending sync with its progress; endpoint /manage/syncs replaces sources/[id]/sync-pending
3. One poll (followSyncs) for the list with its panel and for the overview, so both show the same
4. Specs, stories, e2e, image smoke script, make benchmark
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- The indexing process sends `{progress: {done, total}}` about once a second while it parses pages; whoever reads its messages must skip them (`scripts/image-smoke.sh` does). No new field on `IndexJob`.
- `/manage/syncs` answers with all running syncs and replaces `/manage/sources/[id]/sync-pending`; like that one it does not keep an idle session alive.
- One poll (`followSyncs`) serves the list and its panel, so they cannot differ. It runs only while a sync is known: one the schedule starts later shows after the next page load.
- A scheduled check of the branch counts as syncing for its second or so, also on the overview.
- make benchmark: all snippet IDs, counts, dead links and warnings as in the baseline. Time and memory of three documentations failed while e2e and an image build ran beside it, and passed when rerun alone.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
List, panel and overview say that a source syncs, with the pages parsed of all. Verified with specs, stories, manage.e2e.ts, make image-smoke, make benchmark, and by hand with 4,752 pages.
<!-- SECTION:FINAL_SUMMARY:END -->
