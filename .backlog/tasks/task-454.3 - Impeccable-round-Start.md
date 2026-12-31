---
id: TASK-454.3
title: 'Impeccable round: Start'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-31T18:32:38Z'
updated_date: '2026-12-31T21:58:56Z'
field_updated_at:
  status: '2026-12-31T21:58:56.712Z'
  assignee: '2026-12-31T21:58:56.712Z'
  content: '2026-12-31T21:58:56.712Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 519000
workflow_history:
  - at: '2026-12-31T18:32:40Z'
    status: To Do
  - at: '2026-12-31T21:58:56Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /, with an answer, without a hit, as a visitor. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The last critique names no P0 and no P1
- [ ] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Taken over from the Overview, shared parts: Message.svelte .below-title covers focused links in low windows (scroll-padding), the link in the lead of PageHead is wider than its text (/manage), the sr-only status of /manage speaks on an empty instance, "Check the settings" names the tab Edit although Settings is another page, "No pages indexed yet." gives no reason.
<!-- SECTION:NOTES:END -->
