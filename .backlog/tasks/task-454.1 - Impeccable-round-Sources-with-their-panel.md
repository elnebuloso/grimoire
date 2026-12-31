---
id: TASK-454.1
title: 'Impeccable round: Sources with their panel'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T12:15:09Z'
updated_date: '2026-12-31T19:52:02Z'
field_updated_at:
  content: '2026-12-31T19:52:02.254Z'
  status: '2026-12-31T19:52:02.254Z'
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
  - at: '2026-12-31T17:10:37Z'
    checked: {ac: [3]}
  - at: '2026-12-31T17:35:34Z'
    checked: {ac: [1]}
  - at: '2026-12-31T19:52:02Z'
    from: In Progress
    status: Done
    checked: {ac: [2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The pilot of the skill `impeccable-rounds`: the list of sources, its filters, the panel with its tabs and a new source. The administrator, the primary audience, works here most. The owner lets the round run through and sees before and after. What the pilot shows about the skill goes back into it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The last critique names no P0 and no P1
- [x] #2 The user has seen before and after in dark and light
- [x] #3 The skill is corrected by what the pilot showed
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Nothing has run yet: a first critique was stopped after a few minutes and left no report. The images "before" are in `.playwright-mcp/before-*.png` (1440 px, German, dark and light), taken at commit 84dcb05. The round needs a chat that knows the skill `impeccable:impeccable`.

Round 1, critique: 28/40, no P0. A found 3 P1, 16 P2, 15 P3; B measured 1 P1, 5 P2, 8 P3, eight of them the same defects.
Question of the critique: open a source on Status instead of Edit (F5)? Not changed: opening at Edit was decided with the compact list (6c0cdbb). For the owner.

Round 1, audit: 15/20 (accessibility 2, performance 3, theming 4, responsive 3, integrity 3), 3 P1, 8 P2, 5 P3, no P0; axe clean on 9 pages.

Round 1, merge: every P0/P1 and every finding to be fixed was reproduced, none was wrong; after it 4 P1 (focus lost after every submit, form thrown away on a failed request, the question before going public names the wrong source, overlap notice hides the way on).
Answered in the place of the owner:
- Page the pages tab? No: 3000 pages are usable in under a second (dev server), and its paging would share the URL with the list behind it.
- Hide Pause while a sync runs, if the German buttons do not fit one row? Yes, it returns with the end of the sync.
- Overlap: a button that fills the exclusions in? Yes, no new server action, the way to confirm the overlap stays (ADR 0014).
- Clicking a row opens the source (F8)? Yes: docs/DESIGN.md wants tinted rows and names without underline, so only the larger target fits.
Left out: page for a deleted source (F23, P3, no other fix touches it); small targets (M14, spacing exception of WCAG 2.5.8); F20, F27, F30, F31, F34 (P3); F16 (docs/DESIGN.md allows one primary per page and one per panel).
For the owner: F5 (open on Status), F13 (pause as a button and as a checkbox), F9 (cause of the error in the list, against one line per source).

Round 1, harden 1 (forms): fixed H1 to H3, H9, H10, H15, H16. Left: the question before going public still comes twice when the overlap only turns up while saving.

Round 1, harden 2 (list, filters, navigation): fixed H4 to H8, H11 to H14, H17. Side effect: the text of a source row can no longer be selected with the mouse, the link lies over it.
Found on the way: src/design.spec.ts fails since 29c0a59, docs/DESIGN.md names its colours differently now; goes to the colorize step.
Pilot: harden had 17 findings, split over two agents, about 16 minutes each.

Round 1, layout: fixed L1 to L4. Sent back once: an extra row in the head of the panel cost every source 30 px to avoid a rare jump. Accepted: with a documentation link or a long slug the tabs may still move once during a German sync. Pause is left out while a sync runs (454 px needed, 431 there).
Left out: own checkboxes and radios (K3, P3), it would touch every form for a shade of grey.

Round 1, clarify: fixed C1 to C8.

Round 1, colorize: fixed K1, K2, K4 to K8 and design.spec.ts.

Round 1, polish: four small fixes; the unticked overlap box gets an error at its field, as docs/DESIGN.md wants errors there, instead of a disabled button.

Round 1, second critique (blind): A 29/40, no P0, 1 P1, 12 P2, 19 P3. The P1 is new and came with round 1: the button that adds the exclusions can exclude every page, the new source then fails its first sync. So a second round follows.

Round 1, second critique, B: detector clean, 3 P2 and 13 P3 measured, no text below 4.5:1.

Round 2, merge: 17 findings confirmed, none wrong. Answered in the place of the owner:
- Move the focus to the table after paging (M3)? No, only announce the range: from the table it is some 50 tab stops back to Next.
- Pages and Sync history as h3, 15 px (M12)? Yes, as Warnings on Status.
- The opened row moves 73 px at 1440 px, because the filters wrap beside the panel (M2)? Accepted, no small fix.
- Own checkboxes and radios (M7, left out in round 1 as K3)? Yes now: in light the native ones are pure white, which docs/DESIGN.md forbids.
For the owner, besides F5, F9 and F13 of round 1: Sync now and Pause in the row menu (F8), sources with errors first or the menu number leading to them (F12), a mark on Edit for unsaved input (F13).

The owner on M2 (list moves when a source opens): a solution is wanted, whatever its size. Takes back the acceptance above. Own step in round 2 after harden and clarify: the head of the table stands at the same height with and without a panel, 1024 to 1920 px, German and English, with and without filters set. Favoured: search plus one button Filter that opens the filters and shows how many are set.

Round 2, harden: fixed F1, F3, F9, M3 (announced only), M9, M12, M13. Left: opening a source in the moment a filter still loads drops that filter.

Round 2, clarify: fixed F2, F4, F6, F10. Seen and not touched: Status shows "Indexed commit: none" after a failed save although the last pages are still served; the dialog that deletes a source does not say that keys limited to it lose it.

The owner wants both things seen in the clarify step fixed in this round: "Indexed commit: none" while pages are served, and the delete dialog that does not name the API keys limited to the source.

Round 2, layout: fixed F11 with M1, M6, M7, M8, M10, F29. In German up to 1240 px the button that cancels still lies over the right 37 px of Resume.

Round 2, both extra points of the owner fixed. A key with only the deleted source selected does not widen: it reads public sources only.

Round 2, filter bar (M2, wanted by the owner): one row with search and a button Filter (n), a line below names the filters set and clears them. Table head at y 257 in every state from 1024 to 1920 px, clicked rows move 0 px. One filter alone stays a select (Users). Sent back once: only the head had been measured, the rows were 4 px lower beside the panel. Rest: names that wrap in one state only still move the rows below (22.5 px a line, mostly at 1024 px).

Round 2, polish: five small fixes.

Round 2, third critique (blind): A 29/40, no P0, no P1, 11 P2, 15 P3. Scores of the three critiques: 28, 29, 29; findings P1: 3, 1, 0.

Round 2, third critique, B: detector clean, no P0, no P1, 5 P2, 7 P3. The area is done by the rule of the skill.

Closed with make lint, make test (1604) and make e2e (35), all green. document refreshed docs/DESIGN.md: only additions, no rule lost.
Test of the procedure (TASK-453): of its three places two concern this area, and the agents found both unaided: errors without "!" (audit, fixed in Sources, invite and reset) and a hint beside the error (third critique, open, P3). The third is on Start.

Images: .playwright-mcp/compare-*.png (before beside after) and after-*.png. Open for the owner: F5, F9, F13, F8, F12 and the P2 of the third critique.

Decided by the owner after the images: 1A a source opens on Status, a failing one on Edit (F5, F7); 2A Pause only as a button, the checkbox in the form goes (F13); 3A the list shows duplicate and warnings beside the state, and the red number in the menu leads to the failing sources (F9, F12). Also wanted: six smaller defects of the third critique (focus after Enter, error that stays, closed section with the old name, no warning on Edit when nothing is left, the status column moving in a sync, the page filter lost after a preview).

Round 3, the last one, confirmed by the owner: the two steps with the owner's decisions, polish, a blind critique, then only P0 and P1 are fixed; make lint, make test, make e2e, new images.

Round 3, step 1: five defects of the third critique fixed. Counting the pages on a save of address, branch, path or exclusions costs 1 to 3 s, up to the limit of 60 s the check of a new source has too (seen once with the whole kubernetes repository; it saved then without the warning). The back button of the browser closes the panel from a preview, as designed.

Round 3, step 2: the three decisions built. Only setSourcePaused writes paused now. List: below 1440 px the number of warnings gives way first, then the mark, never the state; Last check is hidden up to 1240 px; a name keeps one line, which settles the rows moving with long names. Answered in the place of the owner: hide Last check up to 1240 px? Yes, it is on Status.

Round 3, polish: list and panel share one rule for the marks. Next: the last blind critique.

Round 3, fourth critique (blind): A 29/40, no P0, no P1, 7 P2, 21 P3. Over the four critiques P1: 3, 1, 0, 0; P2: 16, 12, 11, 7.

Round 3, fourth critique, B: detector clean, no P0, no P1, 1 P2, 6 P3. make lint, make test (1633) and make e2e (35) green. Done.
Left open, for the owner: public to internal names nobody who loses access (F7); unsaved input is not marked on the tab Edit (F1); no hint what the username is per Git host (F3); the overlap on Status names no pattern (F4); the filter Duplicates also finds overlaps (F5); page for a deleted source (F6); the row menu without Sync now and Pause. Sent by Enter, the visible button shows no spinner (M1): shared form code, goes into the round of the Overview.
<!-- SECTION:NOTES:END -->
