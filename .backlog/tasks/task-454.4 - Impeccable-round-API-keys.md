---
id: TASK-454.4
title: 'Impeccable round: API keys'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T18:32:41Z'
updated_date: '2027-01-01T02:57:35Z'
field_updated_at:
  status: '2027-01-01T02:57:35.861Z'
  assignee: '2026-12-31T23:54:11.518Z'
  content: '2027-01-01T02:57:35.861Z'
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
  - at: '2027-01-01T02:50:01Z'
    checked: {ac: [1, 2]}
  - at: '2027-01-01T02:57:35Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /account/api-keys and /manage/api-keys. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The last critique names no P0 and no P1
- [x] #2 Images before and after in dark and light are there for the owner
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

Round 1, harden: fixed H1 to H10. Open text: after a lost answer a retry can make a second key of the same name; say so in clarify. Next: ak-fix1-layout.md.

Round 1, layout: fixed L1 to L9. Accepted: in windows higher than about 960 px the search field of the picker still moves up, as dialogs are centred. Next: ak-fix1-clarify.md.

Round 1, clarify: fixed C1 to C13 but the README; the command was run with Claude Code in a configuration of its own: connected, also after replacing the key. Next: polish, critique.

Round 1, polish: six small fixes. For the owner, from TASK-453 and for every form: docs/DESIGN.md wants an error in place of the hint, the forms show both. Recommended: change the code where the message says all that is needed, and name the exception for hints that hold what is needed to correct the value. Next: second critique, blind.

Round 1, second critique (blind): A 29/40 (before 27), no P0, no P1, 9 P2, 17 P3. Closing step: F2, F4, F6, F7, F11, F12, F15, F17. Kept in the place of the owner: the key stays the filled button, not the command (F1), as other clients need the key itself. For the owner: filter and sort for unused and expired keys (F8), renaming (F20), sources without pages marked in the picker (F5).

Round 1, closing step: fixed F2, F4, F6, F7, F11, F12, F15, F17. A key keeps an empty choice only if it has none left and is the user's own (spec, both ways). Next: B measures, images after, document, full runs.

Round 1, second critique, B: detector clean, no P0, no P1, 1 P2, 10 P3. Images: .playwright-mcp/compare-keys{,-new,-created,-all}-{dark,light}.png. Left: at 1024 px the column Reads is narrow (M1), paging by key leaves the button out of view (decided on the list of sources), hints below errors (M8, for the owner).

make lint, make test and make e2e green. Done.
<!-- SECTION:NOTES:END -->
