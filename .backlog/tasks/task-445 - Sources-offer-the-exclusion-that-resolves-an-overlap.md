---
id: TASK-445
title: 'Sources: offer the exclusion that resolves an overlap'
status: To Do
assignee: []
created_date: '2026-12-31T02:58:11Z'
labels:
  - admin
dependencies: []
priority: low
type: enhancement
ordinal: 507000
workflow_history:
  - at: '2026-12-31T02:58:13Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
When a source overlaps with others, the form names them and says to exclude the directory in the outer source, but the admin has to write the glob by hand, relative to the repository root.

The overlap comes from `sourceConflict` in `app/src/lib/server/admin/sources.ts`, the rule that accepts an exclusion from `excludes` in `duplicates.ts`: `docs/api/**` counts, `docs/api/*.md` does not. The outer source may be the new one or an existing one.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The warning of an overlap shows the exclusion line for each source concerned, to copy
- [ ] #2 It says in which source the line belongs
- [ ] #3 With that exclusion set, the overlap is no longer reported
<!-- AC:END -->
