---
id: TASK-423
title: 'UI: night blue tokens for both schemes'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:46:58Z'
updated_date: '2026-12-30T21:12:31Z'
field_updated_at:
  status: '2026-12-30T21:12:31.985Z'
  assignee: '2026-12-30T20:58:26.618Z'
  content: '2026-12-30T21:12:31.985Z'
labels: []
milestone: Night blue UI
dependencies:
  - TASK-422
modified_files:
  - app/src/app.css
  - app/src/design.spec.ts
  - app/src/routes/theme.e2e.ts
  - .claude/rules/ui-components.md
priority: high
type: enhancement
ordinal: 485000
workflow_history:
  - at: '2026-12-30T20:47:00Z'
    status: To Do
  - at: '2026-12-30T20:58:26Z'
    from: To Do
    status: In Progress
  - at: '2026-12-30T21:12:31Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
All design values are custom properties in `app/src/app.css`, written with `light-dark()`; components use only `var(--…)`.

### Problem
The app is grey-blue with a petrol accent. The new design is night blue with coral, see `docs/DESIGN.md`.

### What to build
Replace the values, and the tokens where their role changed: an accent for everything becomes separate roles for button, link and bookmark; `--ok` goes, since "ok" is muted text; raised surfaces and lifted sheets go, since sections lie flat on the page and are divided by lines. Restyle the base of native elements (links, focus ring, inputs, buttons, tables, code) and the page primitives. A disabled button looks disabled: no fill, dashed edge, muted text.

### Notes for the implementer
System, light and dark stay selectable as today (`Preferences.svelte`, `theme.e2e.ts`). Text keeps at least 4.5:1, edges and marks 3:1. After this task every page looks half-finished; that is expected, the next tasks follow. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Both schemes use the values of docs/DESIGN.md and no component contains a raw colour
- [x] #2 Disabled buttons differ visibly from enabled ones in both schemes
- [x] #3 All stories pass axe in light and dark
- [x] #4 A spec fails when a colour in docs/DESIGN.md differs from app/src/app.css
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Tokens carry the names of docs/DESIGN.md; --shade, --backdrop and --lift are extra, for what lies over the page. .sheet is a flat section under a line, .sheet.flush is gone. button.danger opens the way to something destructive, button.destructive does it (ConfirmDialog).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
app/src/app.css has the night blue colours in both schemes under the names of docs/DESIGN.md, the native elements and primitives are restyled flat, and components use only tokens. app/src/design.spec.ts compares both files in both directions and was seen failing on a changed colour. Verified: all 262 stories with axe in light and dark, make lint, make e2e (28 passed), looked at Start, Management, sources, a source and its delete dialog in the agent environment.
<!-- SECTION:FINAL_SUMMARY:END -->
