---
id: TASK-434
title: 'API keys: table, clearer scope and a key that is not lost'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:20Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
  - TASK-425
priority: high
type: feature
ordinal: 496000
workflow_history:
  - at: '2026-12-30T20:47:22Z'
    status: To Do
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
- [ ] #1 Closing a new key without copying asks first, by button and by Escape
- [ ] #2 The dialog names what the new key reads, and public sources are explained instead of offered
- [ ] #3 Revoking names the last use and the number of requests
- [ ] #4 After a reload the dialog does not open again
<!-- AC:END -->
