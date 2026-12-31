---
id: TASK-435
title: 'Users: one list, and an invitation carries the role'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:22Z'
updated_date: '2026-12-31T01:26:31Z'
field_updated_at:
  status: '2026-12-31T01:26:31.853Z'
  assignee: '2026-12-31T01:12:07.599Z'
  content: '2026-12-31T01:26:31.853Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
  - TASK-425
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/list.spec.ts
  - app/src/lib/list.ts
  - app/src/lib/server/admin/invitations.spec.ts
  - app/src/lib/server/admin/invitations.ts
  - app/src/lib/server/oidc/identities.ts
  - app/src/routes/invite/invite.spec.ts
  - app/src/routes/manage/manage.e2e.ts
  - app/src/routes/manage/users/+page.server.ts
  - app/src/routes/manage/users/+page.svelte
  - app/src/routes/manage/users/users.spec.ts
  - docs/handbook/admin.md
  - docs/handbook/sso.md
  - app/src/lib/server/db/migrations/0012-invitation-role.sql
priority: medium
type: feature
ordinal: 497000
workflow_history:
  - at: '2026-12-30T20:47:24Z'
    status: To Do
  - at: '2026-12-31T01:12:07Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T01:26:31Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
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
- [x] #1 An invitation with the role admin asks for the password and grants the role on acceptance, by password and through a provider
- [x] #2 Users and open invitations are one filterable list
- [x] #3 The words differ when an admin gives up the own role
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Migration 0012: role of an invitation; both ways to accept grant it while the inviting admin still is one
2. Inviting as admin and sending such an invitation again ask for the password; sending again makes the sender the inviter
3. One list: open invitations pinned on top in any sort, the role filter covers both
4. Giving up the own role in own words; it leads to Start, as Management is closed then
5. Specs, e2e, handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Migration 0012 adds `invitations.role`; NULL is no role.
- The role is granted only while whoever sent the invitation last is still an admin at acceptance. Otherwise the account has none, and the list says so beforehand; sending again makes the sender the one who vouches.
- Sending an admin invitation again asks for the password too: without mail its new link shows on the page, and an open session could otherwise make itself an admin.
- A provider sign-up through an allowed domain (no link) still gives no role, even with an admin invitation waiting for the address.
- `ListSpec.first` pins rows on top in any sort.
- Giving up the own role leads to Start. `?tab=invitations` opens the one list.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Users and open invitations are one filterable list, an invitation carries the role, and giving up the own role is worded for oneself. Verified with specs, manage.e2e.ts (an admin invited and accepted through a provider) and by hand in the agent environment.
<!-- SECTION:FINAL_SUMMARY:END -->
