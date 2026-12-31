---
id: TASK-454
title: 'Impeccable rounds: improve every area of the interface'
status: In Progress
assignee: []
created_date: '2026-12-31T12:15:07Z'
updated_date: '2026-12-31T18:32:36Z'
field_updated_at:
  content: '2026-12-31T18:32:36.781Z'
  status: '2026-12-31T18:32:36.781Z'
labels:
  - admin
dependencies: []
priority: high
type: enhancement
ordinal: 516000
workflow_history:
  - at: '2026-12-31T12:15:09Z'
    status: To Do
  - at: '2026-12-31T18:32:36Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner wants the interface improved step by step with Impeccable: critique and audit find the problems, agents fix them with the commands the reports recommend, a fresh critique judges the result. The skill `.claude/skills/impeccable-rounds/` describes a round and lists the areas. One subtask per area holds the state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Every area of the skill went through its rounds and ends without P0 and P1
- [ ] #2 `document` refreshed `docs/DESIGN.md` afterwards, and no rule got lost
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decided by the owner: area by area with rounds of its own, one chat each, as the skill says. One survey of all remaining areas, with the findings sorted by component, was proposed as the cheaper way and put off.

The owner on 2026-12-31: go on by itself through all areas in the order of the skill, without a new call of the skill per area; so they follow in the same chat, against "one area per chat". State after each step goes into the subtask of the area, so that a summary of the chat loses nothing. Questions are decided in the place of the owner and noted; what changes or drops a feature, contradicts a rule or needs a migration is collected for the end. Nothing is pushed.
<!-- SECTION:NOTES:END -->
