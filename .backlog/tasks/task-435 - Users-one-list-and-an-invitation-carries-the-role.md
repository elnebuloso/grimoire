---
id: TASK-435
title: 'Users: one list, and an invitation carries the role'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:22Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
  - TASK-425
priority: medium
type: feature
ordinal: 497000
workflow_history:
  - at: '2026-12-30T20:47:24Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`/manage/users` with a tab for invitations (`app/src/lib/server/admin/invitations.ts`, `users.ts`).

### Problem
An invited admin takes two visits: invite, wait for the acceptance, then make them an admin. Open invitations hide in a tab.

### What to build
- One table with a filter; open invitations stand on top with "invited 2 days ago, not accepted yet".
- The invitation asks for email address and role. Choosing "Admin" asks for one's own password, as making an admin does today (TASK-411).
- "…": make admin or take the role away, password link, delete; for an invitation send again, withdraw.
- Giving up one's own role is worded for oneself.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. The table `invitations` has no role: this needs a migration, and accepting by password and through an identity provider (`acceptInvitation`, `acceptInvitationWithIdentity`) must grant it. Read `.claude/memory/database.md` first. The server already refuses to take the role from the last admin and to delete the own account. If the inviting admin has lost the role before the acceptance, decide what happens; suggested: the role is not granted. `?tab=invitations` stays valid. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An invitation with the role admin asks for the password and grants the role on acceptance, by password and through a provider
- [ ] #2 Users and open invitations are one filterable list
- [ ] #3 The words differ when an admin gives up the own role
<!-- AC:END -->
