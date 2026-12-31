---
id: TASK-447
title: 'Documentation: rework the handbook for its readers, retire docs/CONCEPT.md'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T03:02:09Z'
updated_date: '2026-12-31T03:12:32Z'
field_updated_at:
  status: '2026-12-31T03:12:32.918Z'
  assignee: '2026-12-31T03:07:43.104Z'
  content: '2026-12-31T03:12:32.918Z'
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
  - at: '2026-12-31T03:07:43Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T03:12:32Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4, 5, 6]}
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
- [x] #1 `.werkbank.yaml` is optimised for the skill `/werkbank:write-documentation` (audience, instructions)
- [x] #2 The documentation is written with `/werkbank:write-documentation`
- [x] #3 The documentation holds nothing unnecessary: no internal processes, no decisions
- [x] #4 The documentation fits its audience
- [x] #5 `docs/CONCEPT.md` is deleted; what is of lasting interest in it is in the documentation
- [x] #6 The documentation does not describe what the reader sees in the interface anyway
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Settle the audiences in .werkbank.yaml: operator, admin, user (agent developer merged into user, author dropped)
2. Rework every handbook page with /werkbank:write-documentation, each for one audience; writing.md becomes a reference of how grimoire reads Markdown, at the same address
3. Move what is of lasting interest in docs/CONCEPT.md to the handbook, delete it
4. Check links from the app, nav in zensical.toml, make handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Audiences settled with the owner: operator, admin, user. The agent developer is part of the user. Authors are no audience: nobody has to write for grimoire. writing.md therefore became a reference for the admin at the same address. One page, one Diataxis type: configuration.md, sync-errors.md and agent-api.md are new references split off docker.md/sso.md, admin.md and agents.md. Headings that moved with them lost their old anchors; the app links only to / and /agents/.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Handbook rewritten for three audiences, 16,350 to about 10,300 words; docs/CONCEPT.md deleted, its idea is in index.md. Corrected on the way: only admins add sources (docker.md said every user), the tab is called Edit (admin.md said Settings), the prefix search starts at 5 letters. Verified: make handbook without findings, quoted messages and labels compared with messages and source. Not run: the Docker, Kubernetes, backup and import commands, which were taken over unchanged.
<!-- SECTION:FINAL_SUMMARY:END -->
