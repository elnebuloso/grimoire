---
id: TASK-454.7
title: 'Impeccable round: Settings'
status: In Progress
assignee: []
created_date: '2026-12-31T18:32:47Z'
updated_date: '2027-01-01T11:46:06Z'
field_updated_at:
  status: '2027-01-01T11:41:08.718Z'
  content: '2027-01-01T11:46:06.753Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 523000
workflow_history:
  - at: '2026-12-31T18:32:49Z'
    status: To Do
  - at: '2027-01-01T11:41:08Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /manage/settings and /account. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The last critique names no P0 and no P1
- [ ] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Found while checking the users page, not for the critics: Account tells the only admin without a password and without a mail server to ask an admin; the export in Settings uses the same password check and so answers 'Wrong current password.' where none is set.

Started. Images before exist (settings, account, dark and light). First: blind critique A.

First blind critique: 27/40, P1 3 (a refusal of a provider stands out of view; the export asks an admin without a password for it; Account says 24 hours for a link that lasts one), 8 P2, 9 P3. Next: measuring critique with audit, then the check of the findings.
<!-- SECTION:NOTES:END -->
