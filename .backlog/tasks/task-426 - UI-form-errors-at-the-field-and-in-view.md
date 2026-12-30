---
id: TASK-426
title: 'UI: form errors at the field and in view'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:04Z'
updated_date: '2026-12-30T22:07:03Z'
field_updated_at:
  status: '2026-12-30T22:07:03.384Z'
  assignee: '2026-12-30T21:47:46.062Z'
  content: '2026-12-30T22:07:03.384Z'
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
  - at: '2026-12-30T21:47:46Z'
    from: To Do
    status: In Progress
  - at: '2026-12-30T22:07:03Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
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
- [x] #1 Every refusal of a form is visible at its field without scrolling, with the focus there
- [x] #2 No form shows a browser validation bubble
- [x] #3 An SSH address is refused with a message that names https://
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Without the browser's check the server names empty fields too: an empty password is 'Enter your password.' and no longer counts as a failed login. A date typed only in part would be sent as none, a key that never expires, so submitWithMessage refuses it in the browser. A duplicate is refused at the path. What the Git server refuses as a whole (no access, not reachable) stands above the button.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Every field shows its own refusal below it (FieldError, error on the field components), gets the focus and is in view; what concerns no field stands above the button. All forms are novalidate. The pages without JavaScript focus the field by autofocus. SSH addresses are refused with a message naming https://. Verified: make lint, all stories in light and dark, form, auth, source and route specs, 28 e2e tests, and by hand: login, forgot password, new source, export, making an admin, slug, key expiry, own password and linking a provider. Setup, reset and invitation pages only through specs and e2e.
<!-- SECTION:FINAL_SUMMARY:END -->
