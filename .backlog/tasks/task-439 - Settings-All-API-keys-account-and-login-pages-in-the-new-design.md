---
id: TASK-439
title: Settings, All API keys, account and login pages in the new design
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:31Z'
updated_date: '2026-12-31T02:26:17Z'
field_updated_at:
  status: '2026-12-31T02:26:17.828Z'
  assignee: '2026-12-31T02:17:15.693Z'
  content: '2026-12-31T02:26:17.828Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
  - TASK-425
  - TASK-426
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/components/ScheduleField.svelte
  - app/src/lib/schedule.spec.ts
  - app/src/lib/schedule.ts
  - app/src/routes/account/+page.server.ts
  - app/src/routes/account/+page.svelte
  - app/src/routes/manage/api-keys/+page.svelte
  - app/src/routes/manage/manage.e2e.ts
  - app/src/routes/manage/settings/+page.server.ts
  - app/src/routes/manage/settings/+page.svelte
  - app/src/routes/manage/settings/settings.spec.ts
  - docs/handbook/admin.md
priority: medium
type: enhancement
ordinal: 501000
workflow_history:
  - at: '2026-12-30T20:47:33Z'
    status: To Do
  - at: '2026-12-31T02:17:15Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T02:26:17Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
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
- [x] #1 Settings show the global schedule and where it is set
- [x] #2 All API keys leads to the own keys and names owner and last use before revoking
- [x] #3 Every page of the app uses the new look in both schemes
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Settings: the global schedule with its next runs and SYNC_SCHEDULE; whether mail and sign-on are set up, with their variables and never a value
2. All API keys: link to the own keys, a sentence on keys of machines, the owner named before revoking
3. Account: own address and role on top
4. Look at every page in both schemes, setup and reset included
5. Specs, e2e, handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Settings has a section "Set by the operator": the global schedule with its next runs (`SYNC_SCHEDULE`), mail (`SMTP_HOST`) and sign-on (`OIDC_PROVIDERS`). Of mail only whether it is set up, of providers only their labels; a spec checks that no secret gets there.
- All API keys keeps "Revoke" as a button in the row; it is the only action there.
- Login, reset, invitation and setup already had the new look from the tokens and the logo of earlier tasks: looked at, nothing to change.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Settings show what the operator set and where, All API keys leads to the own keys and names the owner before revoking, the account page names the own role. All these pages were looked at in the new look. Verified with specs, stories, manage.e2e.ts and by hand, setup on an empty database included.
<!-- SECTION:FINAL_SUMMARY:END -->
