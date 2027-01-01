---
id: TASK-454.8
title: 'Impeccable round: Getting in'
status: In Progress
assignee: []
created_date: '2026-12-31T18:32:49Z'
updated_date: '2027-01-01T15:38:18Z'
field_updated_at:
  status: '2027-01-01T15:22:11.929Z'
  content: '2027-01-01T15:38:18.045Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 524000
workflow_history:
  - at: '2026-12-31T18:32:51Z'
    status: To Do
  - at: '2027-01-01T15:22:11Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /login, forgotten password, reset, /invite, /setup, the sign-on callback, error pages. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The last critique names no P0 and no P1
- [ ] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Found while documenting settings and account, not for the critics: the setup page (create and import) refuses one problem at a time where the other forms name all at once; on the pages of getting in an error stays while its field is corrected (they are not hydrated); ConfirmDialog.svelte and SlugAction.svelte keep the error until the form is sent again.

Started. Images before exist (login, forgot, reset, invite, invalid, notfound, setup, dark and light). First: blind critique A.

Second instance with an empty database for /setup: a copy of the code on port 5199, script setup-env.sh in the scratchpad. First blind critique: 27/40, no P0 or P1, 14 P2, 16 P3. Next: measuring critique with audit, then round 1.

Measured: detector 0, audit 17/20, 6 P2, 4 P3; the P2 found by both critiques need no separate check, the fixing agent verifies each. Round 1 fixes F1 to F29 but F13 (security: a leaked reset link must not tell whose account it opens; recorded in ignore.md) and M1 to M10; left out too: F30 (rare; a switch is a form of its own). Decided: an accepted setup token goes back into the page that sent it, as it dies with the first account; cancelling at a provider is a plain note; / leads to /setup while there is no admin.
<!-- SECTION:NOTES:END -->
