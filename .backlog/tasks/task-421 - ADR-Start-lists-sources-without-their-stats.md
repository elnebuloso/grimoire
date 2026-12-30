---
id: TASK-421
title: 'ADR: Start lists sources without their stats'
status: To Do
assignee: []
created_date: '2026-12-30T20:46:53Z'
labels: []
milestone: Night blue UI
dependencies: []
priority: high
type: docs
ordinal: 483000
workflow_history:
  - at: '2026-12-30T20:46:55Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
ADR 0012 (`docs/decisions/0012-sources-internal-or-public-managed-by-administrators.md`) decides among other things that the start page lists every source to anyone "with its name, description, visibility and stats".

### Problem
The owner decided on 2026-12-30 that Start shows only name, description, visibility and the number of pages. Visitors and users can do nothing with sync state, snippets, tokens, last check and dead links; admins see them under Management. That contradicts ADR 0012.

### What to build
A new ADR with the next free number that supersedes 0012 whole and restates everything in it that stays in force: internal or public, who reads what, no owners, every source listed to anyone. Changed: which facts Start shows, and that a source leads people to its documentation site or its repository. A visitor gets no link for an internal source, so its address stays hidden as before. Rejected alternative to name first: showing the stats to everyone, as today.

### Notes for the implementer
The rules for ADRs are in `.claude/rules/agent-plugin-charter/adrs.md`: no paths or names from the code, status `Proposed` until the owner accepts the text, `docs/decisions/README.md` updated in the same commit, a `Superseded by` line in 0012. The owner agreed to the point, not yet to the wording: show it to them.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The new ADR restates what stays in force of ADR 0012 and changes only what Start shows and links
- [ ] #2 ADR 0012 is marked superseded and docs/decisions/README.md lists both
- [ ] #3 The owner has accepted the text
<!-- AC:END -->
