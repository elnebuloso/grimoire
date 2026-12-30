---
id: TASK-441
title: 'Finish the redesign: handbook, logo everywhere, rules, remove docs/ux'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:35Z'
updated_date: '2026-12-30T20:49:44Z'
field_updated_at:
  content: '2026-12-30T20:49:44.457Z'
labels: []
milestone: Night blue UI
dependencies:
  - TASK-432
  - TASK-433
  - TASK-431
  - TASK-435
  - TASK-436
  - TASK-437
  - TASK-438
  - TASK-439
  - TASK-440
priority: medium
type: docs
ordinal: 503000
workflow_history:
  - at: '2026-12-30T20:47:37Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
What describes the UI outside the app, and the working files of the redesign.

### Problem
The handbook names menus and buttons that are gone, README and handbook show the old logo, and `docs/ux/` is a working folder outside Git.

### What to build
- `docs/handbook/`: every named menu item, button and page, first `admin.md`, `users.md`, `agents.md`.
- The logo files in the root of the repository, `logo.svg` and `logo.png`, replaced by the final new ones from `docs/brand/logo/`, so that `README.md` shows the new logo on GitHub with the release. GitHub has a light and a dark scheme: use `<picture>` with both versions, or a version that works on both, such as the app icon.
- The handbook site: `docs/handbook/assets/logo.png` is logo and favicon there (`logo` and `favicon` in `zensical.toml`).
- `.claude/rules/ui-components.md`: panel, square corners, bookmark, where what belongs (edit in the panel, confirm in a dialog), pointing to `docs/DESIGN.md` for the look instead of repeating it.
- Compare `docs/DESIGN.md` with what was built.
- Delete `docs/ux/` and its line in `.gitignore`, `docs/HANDOFF.md` without the pointers to it.

### Notes for the implementer
Ask the owner before deleting `docs/ux/`: it is not in Git, so it is gone for good. Before that go once through section 7 of `docs/ux/DESIGN.md`, the checklist of the review, and turn what is still open into tasks. The owner said the mark was not searched for similar protected logos; remind them before the release. Then, before the push: `make lint`, `make test`, `make e2e`. The release notes need the changed menu for operators.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 No page of the handbook names a menu item or button that does not exist
- [ ] #2 The old logo is nowhere in the repository except the history
- [ ] #3 Every entry of the review checklist is done, a task, or dropped with a reason
- [ ] #4 docs/DESIGN.md matches the app, and docs/ux/ is deleted after the owner agreed
- [ ] #5 logo.svg and logo.png in the root are the new logo, and README.md shows it well in the light and the dark scheme of GitHub
- [ ] #6 The handbook site has the new logo and favicon
<!-- AC:END -->
