---
id: TASK-447
title: 'Documentation: rework the handbook for its readers, retire docs/CONCEPT.md'
status: To Do
assignee: []
created_date: '2026-12-31T03:02:09Z'
updated_date: '2026-12-31T03:02:55Z'
field_updated_at:
  content: '2026-12-31T03:02:55.567Z'
labels: []
dependencies: []
references:
  - .werkbank.yaml
  - docs/CONCEPT.md
  - docs/handbook
priority: medium
type: docs
ordinal: 509000
workflow_history:
  - at: '2026-12-31T03:02:10Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The handbook in `docs/handbook/` grew task by task, `admin.md` alone to about 5,000 words, and was last extended piecemeal while the new UI was built. It explains details and reasons that only the people who build grimoire need, so readers have to search for what they came for.

`docs/CONCEPT.md` is the plan from before the first version. It overlaps with the handbook (`index.md`, `search.md`, `writing.md`, `agents.md`) and nothing outside the backlog refers to it any more.

### Notes for the implementer
- The skill `/werkbank:write-documentation` reads audience, language, path and instructions from `.werkbank.yaml`. Today it names one audience, "Endnutzer, Betreiber", for the whole handbook, while `index.md` lists five roles: operator, admin, user, agent developer, author. Settle this file first, the pages follow from it.
- Decisions belong in `docs/decisions/`, how to work on the project in `.claude/`: move nothing there without need, but do not lose a reason that is written nowhere else.
- Addresses of pages and headings are linked from the app (`https://elnebuloso.github.io/grimoire/…`) and from bookmarks: keep them, or change the links in the same step.
- A new or removed page needs its entry in `nav` in `zensical.toml`; `make handbook` checks nav and links.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `.werkbank.yaml` is optimised for the skill `/werkbank:write-documentation` (audience, instructions)
- [ ] #2 The documentation is written with `/werkbank:write-documentation`
- [ ] #3 The documentation holds nothing unnecessary: no internal processes, no decisions
- [ ] #4 The documentation fits its audience
- [ ] #5 `docs/CONCEPT.md` is deleted; what is of lasting interest in it is in the documentation
- [ ] #6 The documentation does not describe what the reader sees in the interface anyway
<!-- AC:END -->
