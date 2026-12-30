---
id: TASK-439
title: Settings, All API keys, account and login pages in the new design
status: To Do
assignee: []
created_date: '2026-12-30T20:47:31Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
  - TASK-425
  - TASK-426
priority: medium
type: enhancement
ordinal: 501000
workflow_history:
  - at: '2026-12-30T20:47:33Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
The pages nobody drafted: `/manage/settings`, `/manage/api-keys`, `/account`, login, password reset, invitation, setup. The owner agreed that they are built from the agreed blocks without a draft.

### Problem
The source form names a global schedule that is shown nowhere. "All API keys" cannot create a key and does not say where that works.

### What to build
- Settings: pause all syncs, the global schedule with the next runs, read-only and with the name of its variable (`SYNC_SCHEDULE`), whether mail and sign-on are set up, export.
- All API keys: the shared table with owner, filter and "Revoke", which names owner and last use; a link to one's own keys. One sentence on keys for machines: they end with the user they belong to.
- Account: password and identity providers, reached from the menu with the email address; the own role is shown.
- Login, reset, invitation and setup: new look and logo, otherwise unchanged.

### Notes for the implementer
The pages with `csr = false` stay plain forms, see `.claude/rules/ui-components.md`. Never show values of secrets, only whether mail and sign-on are set up. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Settings show the global schedule and where it is set
- [ ] #2 All API keys leads to the own keys and names owner and last use before revoking
- [ ] #3 Every page of the app uses the new look in both schemes
<!-- AC:END -->
