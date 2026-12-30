---
id: TASK-430
title: 'Sources: compact list and editing in the panel'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:12Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-427
  - TASK-425
  - TASK-426
priority: high
type: feature
ordinal: 492000
workflow_history:
  - at: '2026-12-30T20:47:14Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`/manage/sources` and `/manage/sources/<id>/settings` (`SourceTable`, `SourceSettingsForm`, `SettingsTab`).

### Problem
Rows take two to three lines. The settings form is about 2,400 px high with its only "Save" near the end, and unsaved changes are lost when changing tabs.

### What to build
- List: one line per source with name, visibility, pages, last check, state and "…". A click on the name opens the panel at "Edit".
- "Edit" has sections that open and close, each naming its current value: repository, credentials, schedule and visibility, name and description. "Save" stays in view.
- With a sync error a red note stands on top and the section with the field to correct is open.
- "…" in the list and the panel: change slug, delete. Both keep typing the slug; a wrong, taken or unchanged new slug is refused before the confirmation. The danger zone goes.
- `/manage/sources/<id>/settings` opens the list with the panel at "Edit".
- Short description and documentation site say what they are for: agents choose sources by the first, people are led to the second.
- An exclusion that matches nothing is named after saving. "Next check" is not shown for an invalid or unsaved schedule.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. The draft shows only a text filter; keep the filters by state, visibility and warnings, the overview links into them (`sourceFilterQuery`). Making a source public keeps its confirmation. The parallel-edit check (TASK-329) and the hidden form secret must survive the move. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The list has one line per source and opens the panel at Edit
- [ ] #2 A source with a sync error opens with the error and the field to correct in view
- [ ] #3 Slug and deletion are in the menu, and a bad new slug is refused before the confirmation
- [ ] #4 The old address of the settings opens the panel
<!-- AC:END -->
