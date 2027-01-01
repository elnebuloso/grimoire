---
id: TASK-454.5
title: 'Impeccable round: Findings'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-31T18:32:43Z'
updated_date: '2027-01-01T03:35:11Z'
field_updated_at:
  status: '2027-01-01T02:50:03.900Z'
  assignee: '2027-01-01T02:50:03.900Z'
  content: '2027-01-01T03:35:11.902Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /manage/dead-links and /manage/missed-queries. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The last critique names no P0 and no P1
- [ ] #2 Images before and after in dark and light are there for the owner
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
<!-- SECTION:NOTES:END -->
