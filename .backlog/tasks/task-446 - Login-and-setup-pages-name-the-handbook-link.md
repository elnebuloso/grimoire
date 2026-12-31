---
id: TASK-446
title: 'Login and setup pages: name the handbook link'
status: To Do
assignee: []
created_date: '2026-12-31T02:58:13Z'
labels:
  - admin
dependencies: []
priority: low
type: enhancement
ordinal: 508000
workflow_history:
  - at: '2026-12-31T02:58:15Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On the pages without the top menu (login, password reset, invitation, setup) the handbook is only a book icon in the footer with a tooltip. Logged in, the top menu has "Help". Whoever sets up grimoire for the first time needs the handbook most and is least likely to find it there.

The footer is in `app/src/lib/components/AppShell.svelte`.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The login and setup pages show the handbook link with a word, the same as in the top menu
<!-- AC:END -->
