---
id: TASK-454.5
title: 'Impeccable round: Findings'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T18:32:43Z'
updated_date: '2027-01-01T07:19:02Z'
field_updated_at:
  status: '2027-01-01T07:19:02.347Z'
  assignee: '2027-01-01T02:50:03.900Z'
  content: '2027-01-01T07:19:02.347Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 521000
workflow_history:
  - at: '2026-12-31T18:32:45Z'
    status: To Do
  - at: '2027-01-01T02:50:03Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T07:19:02Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /manage/dead-links and /manage/missed-queries. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The last critique names no P0 and no P1
- [x] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Taken over from the API keys: routes/manage/missed-queries/+page.svelte:19 links to /manage/api-keys with owner=, which that page no longer reads: use search= as the users page does; the totals of RequestsPerDay.svelte have no tabular figures.

Round 1 has begun: critique A runs.

Round 1, critique A: 26/40, no P0, 1 P1 (one long word widens the table of questions, count and menu go out of view), 13 P2, 15 P3. Report: scratchpad findings1-A.md.

Round 1, B and audit: 1 P1 (the same), 5 P2, 7 P3, audit 15/20. First the white light scheme (454.9), then check the findings.

Round 1, merge: 25 confirmed or partly, F18, F29, M10, A2 dropped. Fix files: scratchpad fi-fix1-harden.md, -layout.md.
Answered in the place of the owner, two of them new functions:
- Copy list for the questions: question, how often, what was missing, never key or owner. Both lists copy what is listed after a search, on all pages (dead links copied a whole source before).
- Remove the n listed: only while a search is set, with a confirmation that names the number, and only entries the list had when it was loaded. Entries expire after 30 days anyway, and one comes back when it is asked again.
- Counts and dates sort descending on the first click, except Valid until: the key that ends next comes first.
- Spellings of one question (case, a question mark at its end) count as one entry.

Round 1, harden: fixed H1 to H10; removing 9,000 of 10,000 entries takes about 0.45 s. Also for the next step, measured on the way: one shared Intl.Collator in lib/list.ts cuts searching and sorting 10,000 rows from 119 to 17 ms. Next: fi-fix1-layout.md.

Round 1, layout and texts: fixed L1 to L9, the collator and the select. Next: polish, critique.

Round 1, polish: five fixes. Next: second critique, blind; from here on the goal of 36 holds.

Round 1, second critique (blind): A 30/40 (before 26), every heuristic at 3, no P0, no P1, 6 P2, 15 P3. Round 2 for the goal of 36: one agent checks and fixes F1 to F6 and F8 to F21.
Answered in the place of the owner: a filter by outcome (nothing found / answered in part) on the questions, as the one labelled select beside the search; the order stays the latest first; Start is not limited to sources by its address, the row says that it searches all.

Round 2: fixed F1 to F7 and F9 to F21; F8 was covered. The overview counts dead links per index generation, which differs from the list only after editing the database by hand. Next: third critique, blind.

Round 2, third critique (blind): A 30/40, no P0, no P1, 7 P2, 16 P3, all others than before. First critique without progress. Round 3: F1, F3 to F9, F11, F13 to F15, F17 to F21, F23; F7 is the approved feature of the Overview.
Answered in the place of the owner: one row per question, with the sum of the asks and what the keys could read below it; missing words filter the list; F2 left (login needs https or localhost, where the clipboard exists); F12 left (the title is the name used everywhere); F16 left (an undo needs a state of its own).

Round 3 committed: 7092010 (questions listed once with all outcomes, dead links), 1716d15 (overview counts queries without results). Open for the closing fixes: the bulk removal filtered by an outcome removes a question with two outcomes whole, and its dialog does not say so. Next: fourth blind critique; below 31 points the stop rule applies.

Fourth blind critique: 31/40 (26, 30, 30, 31), no P0 or P1, 3 P2, 15 P3. One point above the best, so the stop rule does not apply; a fifth critique follows the fixes. Fixed next: F1, F3 to F13, F15, F17, F18 and the dialog of the bulk removal. Left out: F2 (missing words of Nothing found need a column of their own, so a migration: owner decides, recommended yes), F14 (row menu is the pattern of every table), F16 (the words are links on purpose), opening sort by most asked (owner decides).

Round 4 committed (9b7ab9d): F1, F3 to F13, F15, F17, F18 and the dialog of the bulk removal, no migration. New outcome 'only similar words found'; the search of every list now wants each word in any order. Checked by the agent: --changed 545 passed, DataTable stories 32, lint clean, manage.e2e.ts 30; the full run follows at the end of the area. For document: filters set by a link in the page shown with an x and cleared with the others, controls of the filter row 42 px, search by every word. Next: fifth blind critique.

Fifth blind critique: 32/40 (26, 30, 30, 31, 32), no P0 or P1, 3 P2, 17 P3. Fixed next: F1 to F4, F6, F7, F10 to F16, F18, F19. F1 needs no migration after all: the search joins its words with OR, so a question that found nothing misses every searched word, which the recorded question tells; the owner decision noted in round 4 is dropped. Left out: F5 (earlier critiques asked for the note in the row), F8 and F9 (the room is kept on purpose, so the table does not move: the owner's wish), F17 (seen with made-up data only), F20 (an open menu covers what lies below it). The sixth critique is the last one by the stop rule.

Round 5 committed (a560d21): F1 to F4, F6, F7, F10 to F14, F16, F18, F19. F15 left: the page list of a source is searched in the browser by file and title only, not by address. F10: the column still moves up to 15 px when the scrollbar of the page comes or goes. Checked by the agent: --changed 542 passed, lint clean. The lookup of sources for the record changed (query.ts), so the full run at the end of the area includes the benchmark. For document: an empty list hides the visible count; a chosen word is a chip on the selected ground. Next: sixth and last blind critique.

Sixth blind critique: 32/40 (26, 30, 30, 31, 32, 32), no P0 or P1, 2 P2, 14 P3. Six critiques are made, so the stop rule ends the area at 32 of the 36 wanted. Closing fixes: F1 (an excluded page reads as missing), F2 (a new path changes the IDs without a warning), F3 (all explanations always shown: still table and no hole), F4, F5, F7, F8, F9, F12, F13, F14. Left out: F6 (the file is not checked outside the source), F10 (kept in round 5 as well), F11 (the back button keeps the filters), F15 (the dialog says what is lost). For the owner: F16, copying the dead links of all sources at once; it puts links of several teams into one text, recommended no.

Closing fixes committed (26e91db, b33b5a0): all 11, F1 and F2 reproduced first. Checked by the agent: --changed 432 passed, lint clean, manage.e2e.ts 30 passed. For document: a notice at a field whose change breaks references; the sort arrow stays with the last word; explanations above a table always show. Next: measuring critique and audit, after images, document, full run with the benchmark.

Measured: detector 0, audit 19/20, no P0 to P2, 4 P3. M1, M2 and M4 fixed (02b16cc). M3 tried and taken back: scrollbar-gutter on the root leaves a white strip beside the backdrop of every dialog in the light scheme and cuts the lines of header and footer short, worse than a shift of 15 px when the scrollbar goes. docs/DESIGN.md refreshed (fc28190). Images: .playwright-mcp/compare-deadlinks-{dark,light}.png, compare-missed-{dark,light}.png. Next: full run with the benchmark.

Full run on 02b16cc: lint clean, 1808 tests, 36 e2e, benchmark 24, all passed. Result: critiques 26, 30, 30, 31, 32, 32 of 40; P1 1 to 0; ended by the stop rule (six critiques). For the owner: copy the dead links of all sources at once (recommended no); open the list with the most asked question instead of the latest; 15 px shift when the scrollbar goes (M3).
<!-- SECTION:NOTES:END -->
