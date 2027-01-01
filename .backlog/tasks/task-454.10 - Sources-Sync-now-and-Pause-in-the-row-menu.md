---
id: TASK-454.10
title: 'Sources: Sync now and Pause in the row menu'
status: Done
assignee: []
created_date: '2027-01-01T18:32:55Z'
updated_date: '2027-01-01T19:16:03Z'
field_updated_at:
  status: '2027-01-01T19:16:03.429Z'
  content: '2027-01-01T19:16:03.429Z'
labels: []
dependencies: []
parent_task_id: TASK-454
priority: medium
type: feature
ordinal: 526000
workflow_history:
  - at: '2027-01-01T18:32:56Z'
    status: To Do
  - at: '2027-01-01T18:45:50Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T19:16:03Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
An administrator syncs or pauses a source from its row in the list, without opening it. Approved by the owner.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The row menu of a source offers 'Sync now' and 'Pause' or 'Resume', as the state of the source allows
- [x] #2 The outcome is said where the list shows it, and the focus stays at the row
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built (d360975) with the existing actions of the source, no new one on the server. In the menu: Sync now and Pause or Resume; while a sync runs or waits only Cancel sync. The list says how a sync started there ended. Entries do not change while the menu is open. Beside it: a double click in a row menu opened the source underneath (6ca7e99). Checked by the agent: --changed 307 passed, manage.e2e.ts 31, lint clean; with 504 sources about 7 ms slower per page. Full run after the third feature. For document: the row menu holds the frequent actions first, its entries stay as they were when it opened.
<!-- SECTION:NOTES:END -->
