---
id: TASK-434
title: 'API keys: table, clearer scope and a key that is not lost'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:20Z'
updated_date: '2026-12-31T01:04:27Z'
field_updated_at:
  status: '2026-12-31T01:04:27.876Z'
  assignee: '2026-12-31T00:54:19.399Z'
  content: '2026-12-31T01:04:27.876Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
  - TASK-425
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/components/CopyButton.svelte
  - app/src/lib/components/Dialog.stories.svelte
  - app/src/lib/components/Dialog.svelte
  - app/src/lib/components/ShownOnce.stories.svelte
  - app/src/lib/components/ShownOnce.svelte
  - app/src/lib/server/api-keys.ts
  - app/src/routes/account/api-keys/+page.server.ts
  - app/src/routes/account/api-keys/+page.svelte
  - app/src/routes/account/api-keys/api-keys.spec.ts
  - app/src/routes/manage/api-keys/+page.svelte
  - app/src/routes/manage/manage.e2e.ts
  - docs/handbook/users.md
  - app/src/lib/revoke-consequence.spec.ts
  - app/src/lib/revoke-consequence.ts
priority: high
type: feature
ordinal: 496000
workflow_history:
  - at: '2026-12-30T20:47:22Z'
    status: To Do
  - at: '2026-12-31T00:54:19Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T01:04:27Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`/account/api-keys`, where every user manages the own keys.

### Problem
A new key is shown once, yet "Done" is the strongest button and Escape closes the dialog. The dialog does not name what the key reads. "Only these" hides that public sources are read as well. `?new` stays in the address, so a reload opens the dialog again.

### What to build
- A table: name, reads, last used, requests, valid until or "expired", "…" with "Change" and "Revoke".
- New key in a dialog: name, "all sources, future ones too" or "only certain sources". The list offers only internal sources and says that every key reads the public ones anyway.
- After creating: what the key reads, "Copy key" as the main button with the focus, the ready command for Claude Code below. Closing without having copied one of them asks first. The key leaves the page with the dialog.
- Revoking names the last use and the number of requests.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. The list of sources appearing only with "only certain sources" is built already (9cb7e0a). A key limited to a public source may exist from before: show it when changing that key. `RequestsPerDay` was praised in the review; keep it reachable, for example when a row is opened. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Closing a new key without copying asks first, by button and by Escape
- [x] #2 The dialog names what the new key reads, and public sources are explained instead of offered
- [x] #3 Revoking names the last use and the number of requests
- [x] #4 After a reload the dialog does not open again
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Dialog: a guard that may refuse Escape and the backdrop
2. API keys page: DataTable with the requests per day folded in the row, Change/Revoke in the menu
3. New key: what it reads, Copy key first and focused, a question on closing uncopied; ?new leaves the address
4. Picker offers internal sources only, plus a public one a key already has
5. Revoking names last use and requests, here and under Management
6. Specs, stories, e2e, handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- `Dialog` has `mayClose`: false keeps it open on Escape and a click beside it. It handles the key itself, because a browser lets the `cancel` event be prevented only once in a row.
- Copied by hand (Ctrl+C in the dialog) counts as copied too: without https the browser offers no copy button.
- The picker offers internal sources, plus a public one a key already has when that key is changed.
- The creation date is no longer shown to the owner: the task does not list it for the table.
- Revoking under Management > All API keys names the last use and the requests as well.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
API keys as a table with the requests per day folded in the row; a new key names what it reads, Copy key has the focus, and closing uncopied asks first. Verified with specs, stories, manage.e2e.ts and by hand in the agent environment.
<!-- SECTION:FINAL_SUMMARY:END -->
