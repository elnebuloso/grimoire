---
id: TASK-452
title: 'Set up Impeccable: docs/PRODUCT.md and docs/DESIGN.md in its format'
status: To Do
assignee: []
created_date: '2026-12-31T11:41:37Z'
updated_date: '2026-12-31T11:52:02Z'
field_updated_at:
  content: '2026-12-31T11:52:02.667Z'
labels: []
dependencies:
  - TASK-451
priority: medium
type: chore
ordinal: 514000
workflow_history:
  - at: '2026-12-31T11:41:39Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Impeccable is prepared (TASK-451) but knows only `docs/DESIGN.md`, written by hand in the format of Google. Without `PRODUCT.md` its commands for new surfaces refuse to start and the others work without knowing whom grimoire is for. `/impeccable init` interviews the owner for it, `/impeccable document` compares `DESIGN.md` with the code. Both files stay in `docs/`, and `init` has to be told so ("Design" in `.claude/rules/index.md`). The three audiences of the handbook are in `.werkbank.yaml`. Open for the owner: whether Impeccable may send anonymous usage data (`telemetry` in `.impeccable/config.json`).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `docs/PRODUCT.md` exists, every statement confirmed by the owner, and none of the two files lies in the root
- [ ] #2 `docs/DESIGN.md` keeps its rules, is confirmed against `app/src/app.css`, and `/impeccable doctor` reports no drift
- [ ] #3 The choice on usage data is recorded in `.impeccable/config.json`
<!-- AC:END -->
