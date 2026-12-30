---
id: TASK-436
title: 'Overview: rank what needs attention, include duplicates'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:24Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-428
  - TASK-430
priority: medium
type: enhancement
ordinal: 498000
workflow_history:
  - at: '2026-12-30T20:47:26Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`/manage`, where an admin lands after login (`AttentionList`, `groupProblems` in `app/src/lib/server/admin/status.ts`).

### Problem
Error, duplicate, dead link and a deliberate pause look alike. The same source name leads to its status here and to its settings there. Duplicates lose their own page.

### What to build
What is broken comes first and in red, with cause and a button that names the fix ("Correct the path") and opens the panel there. Housekeeping follows, quieter. A source name always opens the panel. Duplicates and overlaps are listed here; with more than fit, a way to all of them, for example a filter of the source list. "Pause all syncs" shows here and on the list of sources.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. Keep "Needs attention" with cause and remedy next to the problem: it was the most praised part of the old UI. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Broken sources stand first and apart from housekeeping
- [ ] #2 Every duplicate can be reached without the old page
- [ ] #3 A paused instance is named on the overview and on the list of sources
<!-- AC:END -->
