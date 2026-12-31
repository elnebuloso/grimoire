---
id: TASK-444
title: 'Dead links: show the link as written and its line'
status: To Do
assignee: []
created_date: '2026-12-31T02:58:09Z'
labels:
  - admin
  - parsing
dependencies: []
priority: medium
type: enhancement
ordinal: 506000
workflow_history:
  - at: '2026-12-31T02:58:11Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`/manage/dead-links` leads to the file on its Git host (TASK-437), but whoever repairs the link has to search the file for it: the list shows the resolved target (`auth-service#token-lifetime`), not what stands in the Markdown (`auth-service.md#token-lifetime`), and no line.

The table `links` holds page, section and resolved target only; `resolveLinks` in `app/src/lib/server/parsing/links.ts` works on the snippets after includes are resolved, so a line has to survive from the source file, and a link may stand in an included file. Needs a migration and a new indexing of every source; until then an entry has neither. `make benchmark` must show no unintended difference.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An entry shows the link exactly as it stands in the file
- [ ] #2 The link to GitHub, GitLab, Gitea and Bitbucket opens the file at the line
- [ ] #3 A link from an included file leads to that file
- [ ] #4 Entries indexed before the change still show and lead to their file
<!-- AC:END -->
