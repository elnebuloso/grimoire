---
id: TASK-445
title: 'Sources: offer the exclusion that resolves an overlap'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T02:58:11Z'
updated_date: '2026-12-31T03:22:10Z'
field_updated_at:
  status: '2026-12-31T03:22:10.106Z'
  assignee: '2026-12-31T03:16:50.677Z'
  content: '2026-12-31T03:22:10.107Z'
labels:
  - admin
dependencies: []
priority: low
type: enhancement
ordinal: 507000
workflow_history:
  - at: '2026-12-31T02:58:13Z'
    status: To Do
  - at: '2026-12-31T03:16:50Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T03:22:10Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
When a source overlaps with others, the form names them and says to exclude the directory in the outer source, but the admin has to write the glob by hand, relative to the repository root.

The overlap comes from `sourceConflict` in `app/src/lib/server/admin/sources.ts`, the rule that accepts an exclusion from `excludes` in `duplicates.ts`: `docs/api/**` counts, `docs/api/*.md` does not. The outer source may be the new one or an existing one.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The warning of an overlap shows the exclusion line for each source concerned, to copy
- [x] #2 It says in which source the line belongs
- [x] #3 With that exclusion set, the overlap is no longer reported
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The overlap warning in the source form lists the exclusions that end the overlap, grouped by the source they belong in (this one or another, by name), each group with a copy button. The line comes from resolvingExclusion in duplicates.ts, next to the rule that accepts it. Brackets in a directory name become ?, because matchesGlob has no escaping. Verified: specs (the suggested line ends the overlap, also for special names), stories in light and dark, manage.e2e.ts, and by hand in both directions. Not changed: the note about an existing overlap on the Status tab shows no line.
<!-- SECTION:FINAL_SUMMARY:END -->
