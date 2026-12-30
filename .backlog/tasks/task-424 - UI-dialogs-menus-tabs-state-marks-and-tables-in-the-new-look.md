---
id: TASK-424
title: 'UI: dialogs, menus, tabs, state marks and tables in the new look'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:00Z'
labels: []
milestone: Night blue UI
dependencies:
  - TASK-423
priority: high
type: enhancement
ordinal: 486000
workflow_history:
  - at: '2026-12-30T20:47:02Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
The shared components in `app/src/lib/components/`: `Dialog`, `ConfirmDialog`, `ConfirmAction`, `ActionMenu`, `UserMenu`, `TabNav`, `SegmentedSwitch`, `StatusBadge`, `DataTable`, `TextField` and their stories.

### Problem
Top menu, tabs and switches share one look, row menus are a pile of buttons, sortable columns cannot be told from others, rows have no hover, and long lists offer only "Previous" and "Next".

### What to build
- Dialog: square corners, colour of the page, dimmed page behind.
- Row menu "…": a flat list of text items, the destructive one last and in red; it closes when its dialog opens.
- Tabs: underlined with the coral line, always below the title. The segmented switch only for real switches (theme, language).
- State: "ok" as muted text, "! Error" and "Paused" as small marks.
- Table: one line per row, hover, sortable columns recognisable before the click, a minimum width for the name column.
- Paging: range ("1 to 12 of 38"), Previous, page numbers, Next; the current number is shaded, without a bookmark.
- A filter field above a list says "Filter …", never "Search …".

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. `PAGE_SIZE` in `app/src/lib/list.ts` is 100; the draft shows 12 in Management and 8 on Start. Suggested: 25 and 10, ask the owner. Page, filter and sort stay in the address. `ConfirmAction` inside a popover keeps its dialog in the popover, see `.claude/memory/ui.md`: closing the menu needs another structure. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Every listed component has the new look, with stories for its states in both schemes
- [ ] #2 Lists page by number, and page, filter and sort stay in the address
- [ ] #3 A row menu closes when it opens a dialog, and the focus returns to its button afterwards
<!-- AC:END -->
