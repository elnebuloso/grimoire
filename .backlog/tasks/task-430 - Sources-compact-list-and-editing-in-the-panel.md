---
id: TASK-430
title: 'Sources: compact list and editing in the panel'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:12Z'
updated_date: '2026-12-30T23:38:14Z'
field_updated_at:
  status: '2026-12-30T23:38:14.451Z'
  assignee: '2026-12-30T23:01:51.353Z'
  content: '2026-12-30T23:38:14.451Z'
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
  - at: '2026-12-30T23:01:51Z'
    from: To Do
    status: In Progress
  - at: '2026-12-30T23:38:14Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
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
- [x] #1 The list has one line per source and opens the panel at Edit
- [x] #2 A source with a sync error opens with the error and the field to correct in view
- [x] #3 Slug and deletion are in the menu, and a bad new slug is refused before the confirmation
- [x] #4 The old address of the settings opens the panel
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
An exclusion that matches no page is a warning of the sync, since only the sync sees the files; existing sources may get it with their next indexing. ConfirmAction lost its check option again, the slug has a flow of its own (SlugAction).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The list has one line per source with a menu for slug and deletion; a name opens the panel at Edit. Edit has four sections that name their value while closed, Save and Cancel stay in view, and a failed sync shows on top with the section to correct already open. A new slug is checked by the server before the change is confirmed. Verified: make lint, all server specs and stories, 31 e2e tests with a new one, make benchmark with an unchanged index, and by hand in the agent environment.
<!-- SECTION:FINAL_SUMMARY:END -->
