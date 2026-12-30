---
id: TASK-422
title: docs/DESIGN.md in the format of Google's DESIGN.md
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:46:55Z'
updated_date: '2026-12-30T20:58:24Z'
field_updated_at:
  status: '2026-12-30T20:58:24.176Z'
  assignee: '2026-12-30T20:55:48.481Z'
  content: '2026-12-30T20:58:24.176Z'
labels: []
milestone: Night blue UI
dependencies: []
modified_files:
  - docs/DESIGN.md
  - .claude/rules/ui-components.md
priority: high
type: docs
ordinal: 484000
workflow_history:
  - at: '2026-12-30T20:46:57Z'
    status: To Do
  - at: '2026-12-30T20:55:48Z'
    from: To Do
    status: In Progress
  - at: '2026-12-30T20:57:33Z'
    checked: {ac: [1, 2]}
  - at: '2026-12-30T20:58:24Z'
    from: In Progress
    status: Done
    checked: {ac: [3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`DESIGN.md` is a format by Google Labs (https://github.com/google-labs-code/design.md) that describes a visual identity to coding agents: design tokens as YAML front matter, the reasons as Markdown. The Impeccable plugin reads it too; it looks for `DESIGN.md` in the project root, in `.agents/context/` and in `docs/`.

### Problem
The agreed design lives in `docs/ux/DESIGN.md`, a working document that is not in Git, does not follow the format and mixes looks with decisions and a checklist.

### What to build
`docs/DESIGN.md` for the visual identity only; what single pages do is in the other tasks of this milestone.
- Front matter: `version: alpha`, `name`, `description`, `colors` with `light` and `dark` groups and a `primary`, `typography`, `rounded`, `spacing`, `components` with token references such as `{colors.dark.page}`.
- Sections as `##`, in this order, none twice: Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion & Micro-interaction, Voice & Content Strategy, Components, Do's and Don'ts.
- Content, all decided by the owner: night blue, designed dark first, no pure white in the light scheme; coral only for the bookmark that marks where you are (top menu, side menu, open source in the list; not in the paging) and the focused question field; buttons light on dark and night blue on light; an error has "!" and a word besides its red; "ok" is grey text; panel and dialog have square corners, buttons and fields 6 px; a dialog has the colour of the page, the panel is a little lighter; IBM Plex Sans, IBM Plex Mono for technical names; success is text on the page, no toast.
- Don'ts: violet with gold, beige backgrounds, near-black with green as on context7.com, an open book as layout.
- Values, dark / light: page `#0D1320` / `#DCE1EA`, surface `#131B2C` / `#E8ECF2`, panel `#182136` / `#E8ECF2`, field `#0A0F1A` / `#F1F3F7`, line `#27324C` / `#BCC5D5`, edge `#65749A` / `#66738F`, ink `#E3E8F2` / `#1A2338`, muted `#9FABC5` / `#46526B`, button `#DCE3F0` / `#1F2C4D`, its hover `#F0F3F9` / `#2E3F6B`, text on it `#0D1320` / `#F1F3F7`, link `#A9BFF7` / `#25448F`, bookmark `#F5785A` / `#CF4526`, selected `#1F2A45` / `#C9D3E6`, error `#FFB3B0` on `#551A25` / `#8C1826` on `#F0CDD1` (its running text `#FFE4E2` / `#4F121B`), attention `#F2D489` on `#3D3214` / `#5C3F00` on `#EBDBAE` (running text `#F4E4BC` / `#443003`), destructive button `#FF5C6C` with `#1A0606` / `#A51D2B` with `#FBF3F4`.
- The logo: point to `docs/brand/logo/guidelines.md`.

### Notes for the implementer
Check it with `npx @google/design.md@<version> lint docs/DESIGN.md`, the version pinned and at least two weeks old. `app/src/app.css` stays the binding source of the values, as `.claude/rules/ui-components.md` says; add a small spec that compares the colours of both files, so they cannot drift apart. An earlier `docs/DESIGN.md` and Impeccable were removed in 75fe096; this is a new file, not a revival. Impeccable also asks for a `PRODUCT.md`: not part of this task, ask the owner when they set the plugin up.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/DESIGN.md has the token front matter and the sections in the order of the specification
- [x] #2 The linter of @google/design.md reports no errors, and remaining warnings are explained in the task
- [x] #3 .claude/rules/ui-components.md points to it
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Linted with @google/design.md@0.5.0 (published 2026-12-10): 0 errors, 10 warnings, all orphaned-tokens for line, edge, muted, link and bookmark in both schemes. The format has no component property for a border or for text on a changing ground, so no component can reference them; the prose gives their roles.

Contrast computed for both schemes on page, surface, panel, field and selected: ink, muted, link and error at least 5.2:1, edge and bookmark at least 3.1:1.

Open: criterion 3 cannot be green before TASK-423, app/src/app.css still has the old colours. Criterion 4 names docs/ARCHITECTURE.md, which 799a53d replaced with docs/CONCEPT.md; that one leaves the interface out on purpose. Only .claude/rules/ui-components.md points to docs/DESIGN.md.

The draft underlines the current tab in coral. docs/DESIGN.md follows the decision instead (coral only for the bookmark and the focused question field) and uses an ink line.

Agreed with the owner on 2026-12-30: the spec that compares the colours moved to TASK-423, and docs/ARCHITECTURE.md was dropped from the criteria because it no longer exists.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
docs/DESIGN.md describes the night blue look in the DESIGN.md format, .claude/rules/ui-components.md points to it. Linter: 0 errors, 10 explained warnings. The spec that keeps it in step with app/src/app.css comes with TASK-423.
<!-- SECTION:FINAL_SUMMARY:END -->
