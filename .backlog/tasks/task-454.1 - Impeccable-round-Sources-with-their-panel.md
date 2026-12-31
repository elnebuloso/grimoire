---
id: TASK-454.1
title: 'Impeccable round: Sources with their panel'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-31T12:15:09Z'
updated_date: '2026-12-31T12:19:27Z'
field_updated_at:
  content: '2026-12-31T12:19:27.764Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 517000
workflow_history:
  - at: '2026-12-31T12:15:11Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The pilot of the skill `impeccable-rounds`: the list of sources, its filters, the panel with its tabs and a new source. The administrator, the primary audience, works here most. The owner lets the round run through and sees before and after. What the pilot shows about the skill goes back into it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The last critique names no P0 and no P1
- [ ] #2 The user has seen before and after in dark and light
- [ ] #3 The skill is corrected by what the pilot showed
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Nothing has run yet: a first critique was stopped after a few minutes and left no report. The images "before" are in `.playwright-mcp/before-*.png` (1440 px, German, dark and light), taken at commit 84dcb05. The round needs a chat that knows the skill `impeccable:impeccable`.
<!-- SECTION:NOTES:END -->
