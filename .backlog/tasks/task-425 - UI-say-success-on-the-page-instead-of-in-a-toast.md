---
id: TASK-425
title: 'UI: say success on the page instead of in a toast'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:02Z'
labels: []
milestone: Night blue UI
dependencies:
  - TASK-423
priority: high
type: enhancement
ordinal: 487000
workflow_history:
  - at: '2026-12-30T20:47:04Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`submitWithToast` and `Toast.svelte` report the success of an action in a corner of the window. Users: `ConfirmAction`, `SourceSettingsForm`, account, API keys, the source page, users, settings.

### Problem
Toasts appear where nobody looks, dim behind dialogs and vanish by themselves. The owner decided on 2026-12-30: success is a text on the page, near what was clicked, and stays until the next action or page.

### What to build
One small component with `role="status"` for the message: beside "Save" in a form, below the title for an action on a list row. Messages keep naming the item ("Invitation to … is on its way."). Remove `Toast.svelte` and what only served it.

### Notes for the implementer
Change "Success is a toast, an error stays at the field" in `.claude/rules/ui-components.md` with this task. `docs/handbook/` may mention the messages. The message must survive the reload of the data after the form action. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 No toast is left in the app
- [ ] #2 Every action that reported by toast now reports on the page near its control, announced to screen readers
- [ ] #3 ui-components.md states the new rule
<!-- AC:END -->
