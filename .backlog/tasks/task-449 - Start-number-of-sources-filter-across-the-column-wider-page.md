---
id: TASK-449
title: 'Start: number of sources, filter across the column, wider page'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T11:23:11Z'
updated_date: '2026-12-31T11:26:13Z'
field_updated_at:
  status: '2026-12-31T11:26:13.979Z'
  content: '2026-12-31T11:26:13.979Z'
labels:
  - admin
dependencies: []
priority: high
type: enhancement
ordinal: 511000
workflow_history:
  - at: '2026-12-31T11:23:12Z'
    status: In Progress
  - at: '2026-12-31T11:26:13Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner compared Start with the clickable draft: the filter of the sources is narrow with a label above it, the number of sources is missing, and the page is narrower and tighter. The table keeps its heading and its sorting, decided by the owner on 2026-12-31.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The number of sources stands beside the heading
- [x] #2 The filter is as wide as the table and names itself inside the field
- [x] #3 The page is up to 1360 px wide
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The search field of every list without further filters now names itself inside, such as on Dead links.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Start shows the number of sources, a filter as wide as the table and up to 1360 px of page. The table keeps its heading and sorting. Verified in the agent environment in dark and light and in the stories of DataTable.
<!-- SECTION:FINAL_SUMMARY:END -->
