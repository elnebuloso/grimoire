---
id: TASK-432
title: 'Sources: status, pages and history in the panel'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:16Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-430
priority: medium
type: feature
ordinal: 494000
workflow_history:
  - at: '2026-12-30T20:47:18Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`StatusTab`, `PagesTab` and `HistoryTab` in `app/src/routes/manage/sources/[id]/[[tab=tab]]/`.

### Problem
They are tabs of a page that goes. With a sync error five facts come before the error, "4, 15, 2230" has to be decoded, and with many dead links the page became 42,000 px long.

### What to build
- Status: the error first, then state, last check, pages, snippets, tokens, commit, dead links, each on its own line; "Sync now" and "Pause". A duplicate or overlap is a note with a link to the other source. Dead links are a number that leads to `/manage/dead-links` filtered by this source.
- Pages: the list; a click shows the preview in the same panel with "Back to all pages" on top. The panel keeps its width.
- History: as today.
- The old addresses open the panel at the tab.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 All three tabs work in the panel under their old addresses
- [ ] #2 An error stands before the facts, and dead links are a link instead of a list
- [ ] #3 The preview opens in the panel and leads back to the list of pages
<!-- AC:END -->
