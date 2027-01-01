---
id: TASK-454.12
title: 'Start: jump links to the hits of an answer'
status: Done
assignee: []
created_date: '2027-01-01T18:33:00Z'
updated_date: '2027-01-01T20:09:59Z'
field_updated_at:
  status: '2027-01-01T20:09:59.357Z'
  content: '2027-01-01T20:09:59.357Z'
labels: []
dependencies: []
parent_task_id: TASK-454
priority: medium
type: feature
ordinal: 528000
workflow_history:
  - at: '2027-01-01T18:33:03Z'
    status: To Do
  - at: '2027-01-01T19:36:48Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T20:09:59Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
With many hits, an answer begins with links to each of them. Approved by the owner.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An answer with many hits lists them with links that lead to each
- [x] #2 An answer with few hits looks as before
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built (ddc627c). From three hits on: of 219 different answers of the fixture at 1440x900, 34 of 57 with two hits fit one window, 2 of 50 with three, none with four. Plain anchors by the grimoire ID of the hit, so a shared link stays right and it works without JavaScript; the heading takes the focus. Checked by the agent: --changed 50 passed, stories 26, manage.e2e.ts 31, lint clean. Known: 20 hits with very long titles push the first hit below a 768 px window. For document: the links from three hits on.
<!-- SECTION:NOTES:END -->
