---
id: TASK-454.4
title: 'Impeccable round: API keys'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-31T18:32:41Z'
updated_date: '2027-01-01T00:05:13Z'
field_updated_at:
  status: '2026-12-31T23:54:11.518Z'
  assignee: '2026-12-31T23:54:11.518Z'
  content: '2027-01-01T00:05:13.943Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 520000
workflow_history:
  - at: '2026-12-31T18:32:43Z'
    status: To Do
  - at: '2026-12-31T23:54:11Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /account/api-keys and /manage/api-keys. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The last critique names no P0 and no P1
- [ ] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Taken over from Start: say a failed question below the bar of the form, where the note on the older answer stands, instead of below the page title (QuestionForm.svelte, moves the form 62 px); "Copied." stands 4 px from its button on Start (CopyButton.svelte); "Only public sources were searched." is plural beside "the one public source".

Wanted by the owner for Start, first step of the next round, own commit: more distance between the large heading and the sentence for visitors (8 px now; the other page heads keep theirs), together with the message of a failed question below the bar.
<!-- SECTION:NOTES:END -->
