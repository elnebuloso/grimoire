---
id: TASK-452
title: 'Set up Impeccable: docs/PRODUCT.md and docs/DESIGN.md in its format'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T11:41:37Z'
updated_date: '2026-12-31T12:09:45Z'
field_updated_at:
  status: '2026-12-31T12:09:45.595Z'
  assignee: '2026-12-31T11:58:29.163Z'
  content: '2026-12-31T12:09:45.595Z'
labels: []
dependencies:
  - TASK-451
priority: medium
type: chore
ordinal: 514000
workflow_history:
  - at: '2026-12-31T11:41:39Z'
    status: To Do
  - at: '2026-12-31T11:58:29Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T12:09:45Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Impeccable is prepared (TASK-451) but knows only `docs/DESIGN.md`, written by hand in the format of Google. Without `PRODUCT.md` its commands for new surfaces refuse to start and the others work without knowing whom grimoire is for. `/impeccable init` interviews the owner for it, `/impeccable document` compares `DESIGN.md` with the code. Both files stay in `docs/`, and `init` has to be told so ("Design" in `.claude/rules/index.md`). The three audiences of the handbook are in `.werkbank.yaml`. Open for the owner: whether Impeccable may send anonymous usage data (`telemetry` in `.impeccable/config.json`).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `docs/PRODUCT.md` exists, every statement is backed by the repository or confirmed by the owner, and none of the two files lies in the root
- [x] #2 `docs/DESIGN.md` is written anew by Impeccable without losing a rule of the version before, and agrees with `app/src/app.css`
- [x] #3 `.impeccable/design.json` matches `docs/DESIGN.md`, and `impeccable doctor` reports no drift
- [x] #4 Anonymous usage data is off in `.impeccable/config.json`
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Agreed with the owner on 2026-12-31: an agent in a session of its own runs Impeccable and answers its questions from the repository; the result is checked before the owner sees it.
1. Usage data off, list the rules of the present `docs/DESIGN.md`
2. Agent: `init` for `docs/PRODUCT.md` (admin first, then user; a tool to work with; look stays), `document` for `docs/DESIGN.md` and `.impeccable/design.json`; no interface code
3. Check every statement against code, handbook and decisions, every old rule against the new files, the tokens against `app.css`, run `doctor`
4. The owner confirms what is only assumed
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Run by an agent in a session of its own; it answered the interview from the repository. The owner confirmed the audience, purpose and positioning; keyboard access is recorded as a goal, not a fact.
- `document` had written three departures of the code into the rules as exceptions. The three sentences were restored by hand this once; the code follows in TASK-453, after which `document` refreshes the file.
- `doctor` keeps two remarks that are no drift: the length of `DESIGN.md`, and `projectRoots`, which stays because the lookup from `app/` needs it.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Impeccable wrote `docs/PRODUCT.md`, `docs/DESIGN.md` anew and `.impeccable/design.json`. Checked: all 26 colour tokens agree with `app/src/app.css` in both schemes, the usual pairs keep their contrast limits, every rule of the old version is there, `doctor` reports no drift between the files and the code. Usage data is off. Three places where the interface breaks its rules are TASK-453.
<!-- SECTION:FINAL_SUMMARY:END -->
