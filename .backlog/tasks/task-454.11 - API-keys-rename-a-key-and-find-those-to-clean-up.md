---
id: TASK-454.11
title: 'API keys: rename a key and find those to clean up'
status: Done
assignee: []
created_date: '2027-01-01T18:32:56Z'
updated_date: '2027-01-01T19:36:48Z'
field_updated_at:
  status: '2027-01-01T19:36:48.091Z'
  content: '2027-01-01T19:36:48.091Z'
labels: []
dependencies: []
parent_task_id: TASK-454
priority: medium
type: feature
ordinal: 527000
workflow_history:
  - at: '2027-01-01T18:33:00Z'
    status: To Do
  - at: '2027-01-01T19:16:04Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T19:36:48Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner of a key renames it, and the lists of keys are filtered by what needs attention. Approved by the owner.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The form that changes a key changes its name too
- [x] #2 Own keys and all keys are filtered by expired, expiring soon and unused
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built (109ae56). The form that changes a key starts with its name; name and owner are checked on the server, the secret stays. Renaming also renames the key beside recorded questions, so their links find it. Filter Status on both lists: expired, expiring soon (14 days, one rule with the mark in the list), unused in the last 90 days (never used counts, expired ones too); on the own list above 25 keys, as the search. Beside it in DataTable: a chip set by a link stands in the line with the hits, so the table keeps its place at 1024 px. Checked by the agent: --changed 343 passed, stories and key specs 116, manage.e2e.ts 31, lint clean. Full run after the third feature.
<!-- SECTION:NOTES:END -->
