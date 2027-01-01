---
id: TASK-453
title: 'UI: three places that break the rules of docs/DESIGN.md'
status: Done
assignee: []
created_date: '2026-12-31T12:05:15Z'
updated_date: '2027-01-01T20:19:55Z'
field_updated_at:
  status: '2027-01-01T20:19:55.544Z'
  content: '2027-01-01T20:19:55.544Z'
labels:
  - admin
dependencies: []
priority: medium
type: enhancement
ordinal: 515000
workflow_history:
  - at: '2026-12-31T12:05:17Z'
    status: To Do
  - at: '2027-01-01T18:34:29Z'
    checked: {ac: [2]}
  - at: '2027-01-01T20:18:00Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T20:19:44Z'
    checked: {ac: [4]}
  - at: '2027-01-01T20:19:55Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Writing `docs/DESIGN.md` anew (TASK-452) turned up places where the interface departs from its own rules. The rules stay as the owner decided them.
- Errors told by colour and words only, without the "!": the error notes of `SourceSettingsForm.svelte` (connection test), `StatusTab.svelte` and the settings tab of a source, the pages of an invalid invitation or reset link, the list of errors on the overview, and "expired" on both pages of API keys and on Users.
- A field with an error keeps its hint below the message, except the Git URL. The hint may hold what is needed to correct the value: look at each before removing it.
- On Start a visitor sees two primary buttons, "Log in" in the top menu and "Search".

Also found: `README.md` ("Connecting agents") still says a key adds "its owner's private" sources, which ADR 0016 abolished, and names a menu entry "My API keys" that is now "API keys".
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every error in the interface carries "!" and a word
- [x] #2 A field with an error shows its message in place of the hint, or `docs/DESIGN.md` names the exception the owner agreed to
- [x] #3 A visitor sees one primary button on Start
- [x] #4 The README describes keys and the menu as they are
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Waits for the Impeccable rounds, decided by the owner on 2026-12-31: whether the agents find these places by themselves tests the procedure. Do not mention them in a brief.

Checked at the end of the rounds: every place in the error colour that tells an error carries '! ' (StatusBadge, KeyExpiry, FieldError, AttentionList, QuestionForm, SegmentedSwitch, Message, CopyButton, notes in app.css, the users page); a visitor sees one primary button on Start, 'Search'. Criterion 2: the owner agreed that the hint stays beside the error, docs/DESIGN.md says so. README 6fd4710.
<!-- SECTION:NOTES:END -->
