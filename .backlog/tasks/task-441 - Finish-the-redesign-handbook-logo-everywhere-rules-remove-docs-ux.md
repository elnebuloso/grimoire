---
id: TASK-441
title: 'Finish the redesign: handbook, logo everywhere, rules, remove docs/ux'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:35Z'
updated_date: '2026-12-31T02:58:49Z'
field_updated_at:
  status: '2026-12-31T02:58:49.708Z'
  assignee: '2026-12-31T02:42:23.500Z'
  content: '2026-12-31T02:58:49.708Z'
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
  - at: '2026-12-31T02:42:23Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T02:56:38Z'
    checked: {ac: [1, 2]}
  - at: '2026-12-31T02:58:49Z'
    from: In Progress
    status: Done
    checked: {ac: [3, 4, 5, 6]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
What describes the UI outside the app, and the working files of the redesign.

### Problem
The handbook names menus and buttons that are gone, README and handbook show the old logo, and `docs/ux/` is a working folder outside Git.

### What to build
- `docs/handbook/`: every named menu item, button and page, first `admin.md`, `users.md`, `agents.md`.
- The logo files in the root of the repository, `logo.svg` and `logo.png`, replaced by the final new ones from `docs/brand/logo/`, so that `README.md` shows the new logo on GitHub with the release. One version is enough, no separate ones for light and dark (owner's word); the app icon `web/grimoire-app-icon.svg` shows on both.
- The handbook site: `docs/handbook/assets/logo.png` is logo and favicon there (`logo` and `favicon` in `zensical.toml`).
- `.claude/rules/ui-components.md`: panel, square corners, bookmark, where what belongs (edit in the panel, confirm in a dialog), pointing to `docs/DESIGN.md` for the look instead of repeating it.
- Compare `docs/DESIGN.md` with what was built.
- Delete `docs/ux/` and its line in `.gitignore`, `docs/HANDOFF.md` without the pointers to it.

### Notes for the implementer
Ask the owner before deleting `docs/ux/`: it is not in Git, so it is gone for good. Before that go once through section 7 of `docs/ux/DESIGN.md`, the checklist of the review, and turn what is still open into tasks. The owner said the mark was not searched for similar protected logos; remind them before the release. Then, before the push: `make lint`, `make test`, `make e2e`. The release notes need the changed menu for operators.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 No page of the handbook names a menu item or button that does not exist
- [x] #2 The old logo is nowhere in the repository except the history
- [x] #3 Every entry of the review checklist is done, a task, or dropped with a reason
- [x] #4 docs/DESIGN.md matches the app, and docs/ux/ is deleted after the owner agreed
- [x] #5 logo.svg and logo.png in the root are the new logo, and README.md shows it
- [x] #6 The handbook site has the new logo and favicon
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Handbook: every bold name and menu path checked against the messages
2. logo.svg, logo.png and the handbook logo from the app icon
3. ui-components.md: panel, shapes, bookmark, what belongs where, pointing to DESIGN.md; DESIGN.md compared with what was built
4. Checklist of the UX review: what is still open goes to the owner before docs/ux/ is deleted (their choice A)
5. HANDOFF.md, then make lint, make test, make e2e
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Checked every bold name and menu path of the handbook against the messages.
- logo.svg, logo.png and the handbook logo and favicon are the new app icon.
- Found on the way and fixed: "Next check" showed for a source not created yet; All API keys and Queries without results were too wide at 1024 px.
- Still open from the UX review, before `docs/ux/` goes:
  1. A running sync cannot be cancelled (F12).
  2. Queries without results do not say which key asked (F11).
  3. A dead link is not shown as written, nor with its line (F10); needs a migration and a new indexing.
  4. The refusal of an overlap offers no exclusion lines to copy.
  5. Nothing shows what was synced lately across all sources.
  6. A user without a role is not told whom to ask for more.
  7. On the login and setup pages the handbook is an icon with a tooltip only.
  Not tested, as in the review: a screen reader, real people.

- The owner decided on what was open: 1 to 5 are TASK-442 to TASK-446 (5 is the handbook link, listed as 7 above). Dropped: what was synced lately, as the list of sources sorts by its last check; and whom to ask for a role, as the account page names the role.
- `docs/ux/` is deleted on the owner's word, with its line in `.gitignore`.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Handbook, logo, rules and DESIGN.md match the new UI; what the UX review left open is a task or dropped with a reason, and its working folder is gone. make lint, make test (1520) and make e2e (31) are green.
<!-- SECTION:FINAL_SUMMARY:END -->
