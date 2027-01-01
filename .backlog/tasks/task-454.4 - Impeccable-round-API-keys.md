---
id: TASK-454.4
title: 'Impeccable round: API keys'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-31T18:32:41Z'
updated_date: '2027-01-01T00:51:49Z'
field_updated_at:
  status: '2026-12-31T23:54:11.518Z'
  assignee: '2026-12-31T23:54:11.518Z'
  content: '2027-01-01T00:51:49.347Z'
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

The last details of Start are done, with the distance the owner wanted (16 px). For document: the failure below the button, the lead 16 px below the heading of Start, the outcome of a copy button 12 px beside it. Round 1 has begun: critique A runs.

Round 1, critique A: 27/40, no P0, 1 P1 (the command to connect fails for a second or replaced key: the server exists already), 15 P2, 22 P3. Report: scratchpad keys1-A.md.

Round 1, B and audit: 1 P1 (cancelling a slow create makes the key all the same, and the next dialog opens with its result), 14 P2, 7 P3, audit 14/20. Next: check the findings, then harden, layout, clarify, polish, critique.

Round 1, merge: all confirmed but three dropped (M15, F18, F30). Fix files: scratchpad ak-fix1-harden.md, -layout.md, -clarify.md, in this order.
Answered in the place of the owner:
- Search on the own list: only above 25 keys. The owner filter for admins becomes the normal search.
- Revoking a key already gone counts as done; a key of somebody else stays untouched (owner in the query).
- "Expires soon" from 14 days before the last day.
- The command is one line that works in POSIX shells, PowerShell and cmd; claude mcp remove stands below it for who is connected already, as Claude Code has no command that changes a header.
For the owner: renaming a key (F6), a filter for expired or unused keys (F13), README still speaks of private sources and "My API keys" (TASK-453).
<!-- SECTION:NOTES:END -->
