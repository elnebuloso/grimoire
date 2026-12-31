---
id: TASK-454.2
title: 'Impeccable round: Overview'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T18:32:36Z'
updated_date: '2026-12-31T22:03:53Z'
field_updated_at:
  status: '2026-12-31T22:03:53.276Z'
  assignee: '2026-12-31T19:52:04.460Z'
  content: '2026-12-31T22:03:53.277Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 518000
workflow_history:
  - at: '2026-12-31T18:32:38Z'
    status: To Do
  - at: '2026-12-31T19:52:04Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T21:58:54Z'
    checked: {ac: [1, 2]}
  - at: '2026-12-31T22:03:53Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /manage. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The last critique names no P0 and no P1
- [x] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Taken over from Sources: a form sent by Enter shows no spinner on its visible button (SourceSettingsForm.svelte, the hidden .default-submit; lib/forms.ts).

Images before: .playwright-mcp/overview-before{,-paused,-syncing}-{dark,light}.png, at commit 73c6154. Round 1 has begun: critique A runs.

Round 1, critique A: 27/40, no P0, no P1, 11 P2, 10 P3. Measuring and audit go to one agent here, the page is small. Report: scratchpad overview1-A.md.

Round 1, B and audit: 1 P1, 8 P2, 5 P3, audit 16/20. The P1, found by both: a page left open goes stale and still says that nothing is wrong. Next: check the findings, then harden, layout with clarify, polish, critique.

Round 1, merge: all confirmed but F18 (dropped: docs/DESIGN.md has a failing source open on Edit), one new P1 found on the way (N1: entries keyed by index, after a refresh the focused button belongs to another source). Fix files: scratchpad ov-fix1-harden.md, ov-fix1-layout.md.
Answered in the place of the owner:
- How often does an open page ask? Every 2 s while a sync runs, else every 60 s, only in a visible tab, and at once on return; such a refresh never prolongs the login.
- Names and progress of running syncs off the overview? Yes, one line of constant height says how many run or when was the last check; the list has the names.
- May a new error move the list? Yes, it is the outcome.
For the owner: queries without results among the totals (F7); whether warnings that mean skipped pages count as housekeeping (F21).

Wanted by the owner on the way, for Sources: the heading "Pages" in the panel is hardly larger than the label of its filter, and "Sync now" alone in a row costs height on three tabs. Own step after harden, own commit. Plan: the row of buttons moves from the head into the tab Status, where Pause stands already and where a source opens; the head keeps one height on every tab, so the tabs still do not move.

Round 1, harden: fixed H1, H2, H3, H5, H6; the three designs held, tried with a real restart of the server. Accepted: a source deleted elsewhere turns its open panel into the 404 page with the next refresh. Next: the two wishes for Sources, then ov-fix1-layout.md.

Both wishes for Sources done: the head is 48 px lower and equally high on every tab, the tabs do not move with a documentation link either.

Round 1, layout and texts: fixed L1 to L9. Next: polish, then the blind critique.

Round 1, polish: five small fixes, one of them a defect of the new head of the panel (long slug). Next: the second critique, blind.

Round 1, second critique (blind): A 30/40 (before 27), no P0, no P1, 5 P2, 14 P3. Small closing step for F1, F2 with F12, F5, F8, F16; left: F4 (a summary for many findings), F6, F7, F9 to F11, F13 to F15, F17 to F19. For the owner, named by both critiques: queries without results on the overview (F3).

Round 1, closing step: fixed F1, F2 with F12, F5, F8, F16. Next: B measures, images after, document, full runs.

document refreshed docs/DESIGN.md, no rule lost. Seen on the way, small: "Check the settings" names the tab Edit, although Settings is another page (en.json attention/fix texts); "No pages indexed yet." gives no reason.

Round 1, second critique, B: detector clean, no P0, no P1, 4 P2, 4 P3. Taken along into the round of Start, small and in shared parts: the message about a silent server covers focused links in low windows (M1), the link below the title is twice as wide as its text (M3), the sr-only status speaks on an empty instance (M6). Decided against M4: starts and good ends of scheduled syncs are not announced. Images: .playwright-mcp/compare-overview{,-paused}-{dark,light}.png.

make lint, make test (1696) and make e2e (35) green. Done.
<!-- SECTION:NOTES:END -->
