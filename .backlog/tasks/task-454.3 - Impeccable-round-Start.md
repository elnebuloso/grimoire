---
id: TASK-454.3
title: 'Impeccable round: Start'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T18:32:38Z'
updated_date: '2027-01-01T00:13:00Z'
field_updated_at:
  status: '2027-01-01T00:13:00.872Z'
  assignee: '2026-12-31T21:58:56.712Z'
  content: '2027-01-01T00:13:00.872Z'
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
  - at: '2026-12-31T23:54:09Z'
    checked: {ac: [1, 2]}
  - at: '2027-01-01T00:13:00Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /, with an answer, without a hit, as a visitor. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The last critique names no P0 and no P1
- [x] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Taken over from the Overview, shared parts: Message.svelte .below-title covers focused links in low windows (scroll-padding), the link in the lead of PageHead is wider than its text (/manage), the sr-only status of /manage speaks on an empty instance, "Check the settings" names the tab Edit although Settings is another page, "No pages indexed yet." gives no reason.

Round 1 has begun: critique A runs.

Round 1, critique A: 27/40, no P0, 1 P1 (back shows the wrong question above the answer), 10 P2, 15 P3. F13 is the third place of TASK-453, found unaided: all three are found. Report: scratchpad start1-A.md.

Round 1, B and audit: 1 P1 (the same), 7 P2, 6 P3, audit 16/20. Next: check the findings, then harden, layout with clarify, polish, critique.

Round 1, merge: 28 confirmed, F20 and a waiting sign for list filters dropped. The search that found nothing for a visitor comes only from make agent-reset under a running server: ids and generations start again; no defect of a real instance. Fix files: scratchpad st-fix1-harden.md, st-fix1-layout.md.
Answered in the place of the owner:
- Which button stays filled for a visitor (TASK-453)? Search, the action of the page; Log in gets an edge on every page with the top menu.
- A sentence on what this is: for visitors only, fixed text.
- Parts of a split section in reading order on the page, the raw answer unchanged.
- Sources without pages: "the others have no pages", never that a sync fails (ADR 0016).

Round 1, harden: fixed H1 to H13. Left, rare: filtering the list while a question loads asks twice.

Round 1, layout and texts: fixed L1 to L15. Next: polish, blind critique, measuring with images, document, full runs.

Round 1, polish: four small fixes. Next: second critique, blind.

Round 1, second critique (blind): A 27/40, no P0, no P1, 7 P2, 22 P3; the findings of the first are gone, these are new. Closing step for F1 to F5 and F7: Start tells a person at least what the agent gets. Left, small: F6 (overview of many hits), F8 to F29. For the owner: jump links from about five hits on (F6), the sentence on what is searched also for logged-in people (F10).

Round 1, closing step: fixed F1 to F5 and F7; the answer of the API is unchanged. Search code was touched (it hands out corrections and words left out), so make benchmark follows the full runs. Next: B measures, images after, document.

document refreshed docs/DESIGN.md, no rule changed. For the owner: the line of the question grows from 2 to 3 px on focus (told by more than colour, for forced colours and weak sight), against the rule that controls change only their colour. Recommended: keep it and name the exception.

Round 1, second critique, B: detector clean, no P0, no P1, 1 P2, 8 P3. Images: .playwright-mcp/compare-start{,-answer,-none,-visitor,-visitor-answer}-{dark,light}.png. Taken along into the next round: the message of a failed question stands above the form and moves it 62 px (M1), "Copied." 4 px from its button (M7), the singular of "Only public sources were searched".

make lint, make test (1711), make e2e (36) and make benchmark (24) green. Done.
<!-- SECTION:NOTES:END -->
