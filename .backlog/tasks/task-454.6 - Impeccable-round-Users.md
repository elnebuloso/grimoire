---
id: TASK-454.6
title: 'Impeccable round: Users'
status: To Do
assignee: []
created_date: '2026-12-31T18:32:45Z'
updated_date: '2027-01-01T02:41:53Z'
field_updated_at:
  content: '2027-01-01T02:41:53.404Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 522000
workflow_history:
  - at: '2026-12-31T18:32:47Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /manage/users. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The last critique names no P0 and no P1
- [ ] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Found while documenting the API keys: an expired invitation is in the error colour without "!" (routes/manage/users/+page.svelte:176); the dialog that invites can be closed while its request runs, and without an answer nothing says that the invitation may exist (:290, :348), as it was with API keys. Do not name them in a brief of the critics.
<!-- SECTION:NOTES:END -->
