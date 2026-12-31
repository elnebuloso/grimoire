---
id: TASK-446
title: 'Login and setup pages: name the handbook link'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T02:58:13Z'
updated_date: '2026-12-31T03:15:34Z'
field_updated_at:
  status: '2026-12-31T03:15:34.971Z'
  assignee: '2026-12-31T03:14:09.331Z'
  content: '2026-12-31T03:15:34.971Z'
labels:
  - admin
dependencies: []
priority: low
type: enhancement
ordinal: 508000
workflow_history:
  - at: '2026-12-31T02:58:15Z'
    status: To Do
  - at: '2026-12-31T03:14:09Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T03:15:34Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On the pages without the top menu (login, password reset, invitation, setup) the handbook is only a book icon in the footer with a tooltip. Logged in, the top menu has "Help". Whoever sets up grimoire for the first time needs the handbook most and is least likely to find it there.

The footer is in `app/src/lib/components/AppShell.svelte`.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The login and setup pages show the handbook link with a word, the same as in the top menu
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The footer of the pages without the top menu (login, password reset, invitation, setup) shows the word Help, the same message as in the top menu, instead of a book icon. The message footer_docs is gone. Verified: AppShell stories in light and dark with axe; login page looked at in both schemes.
<!-- SECTION:FINAL_SUMMARY:END -->
