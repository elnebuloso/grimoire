---
id: TASK-426
title: 'UI: form errors at the field and in view'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:04Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-423
priority: high
type: bug
ordinal: 488000
workflow_history:
  - at: '2026-12-30T20:47:06Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
Forms refuse with one message and the field it is about (`Refusal` in `#lib/forms.js`, `markRefusal`), shown by `FormError` at the top of the form.

### Problem
With a long form the message is out of sight: "Create source" with a path already in use changed nothing in view, the error was more than a screen above. Empty and malformed fields show the bubble of the browser, others the own message; a Git URL in SSH form gets "Please enter a URL.".

### What to build
The message stands at its field in the error colour, the field gets the focus and is scrolled into view. What concerns no field stands beside the button. Own messages instead of browser bubbles (`novalidate`), also for empty fields. An SSH address says that only https:// works.

### Notes for the implementer
The pages with `csr = false` (login, reset, invitation, setup) stay plain forms and need the same message without JavaScript at hand: check them separately. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Every refusal of a form is visible at its field without scrolling, with the focus there
- [ ] #2 No form shows a browser validation bubble
- [ ] #3 An SSH address is refused with a message that names https://
<!-- AC:END -->
