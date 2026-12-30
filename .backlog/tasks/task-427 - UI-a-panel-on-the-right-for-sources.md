---
id: TASK-427
title: 'UI: a panel on the right for sources'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:06Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-424
priority: high
type: feature
ordinal: 489000
workflow_history:
  - at: '2026-12-30T20:47:08Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
A new shared component: an off-canvas panel at the right edge, beside the list it belongs to.

### Problem
Editing a source today means leaving the list for a page of its own; the owner wants to keep the focus on the list.

### What to build
- About 480 px wide, square, a little lighter than the page, with a line and a shadow. Title, "…" menu, close button, tabs, scrolling body, footer that keeps the main action in view.
- The list stays usable beside it: another row switches the panel. The list then shows only name and state; below 1240 px the side menu gives way.
- It has an address. Escape, the close button and the back button close it and return to the same place in the list, with the focus on the row.
- Closing, Escape, back and another source ask before unsaved changes are lost; changing a tab keeps them.
- It slides in once, not with every change, and not with reduced motion.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. Not modal: no focus trap and no dimmed list, so `<dialog>.showModal()` is wrong here. Escape must call `preventDefault` before it opens the question about unsaved changes, or the browser closes that dialog at once. Look at SvelteKit's shallow routing for "address of the source, list behind it" and check that it works in the installed version 3; otherwise the list belongs into a layout of the route. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The panel opens, switches and closes with mouse, keyboard and the back button, and the focus returns to the row
- [ ] #2 Unsaved changes survive a change of tab and are asked about on every way out
- [ ] #3 Stories cover plain, scrolling, unsaved and reduced motion
<!-- AC:END -->
