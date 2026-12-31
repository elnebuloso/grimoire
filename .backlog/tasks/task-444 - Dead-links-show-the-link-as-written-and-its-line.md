---
id: TASK-444
title: 'Dead links: show the link as written and its line'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T02:58:09Z'
updated_date: '2026-12-31T04:04:22Z'
field_updated_at:
  status: '2026-12-31T04:04:22.127Z'
  assignee: '2026-12-31T03:28:38.765Z'
  content: '2026-12-31T04:04:22.127Z'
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
  - at: '2026-12-31T03:28:38Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T04:04:22Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`/manage/dead-links` leads to the file on its Git host (TASK-437), but whoever repairs the link has to search the file for it: the list shows the resolved target (`auth-service#token-lifetime`), not what stands in the Markdown (`auth-service.md#token-lifetime`), and no line.

The table `links` holds page, section and resolved target only; `resolveLinks` in `app/src/lib/server/parsing/links.ts` works on the snippets after includes are resolved, so a line has to survive from the source file, and a link may stand in an included file. Needs a migration and a new indexing of every source; until then an entry has neither. `make benchmark` must show no unintended difference.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An entry shows the link exactly as it stands in the file
- [x] #2 The link to GitHub, GitLab, Gitea and Bitbucket opens the file at the line
- [x] #3 A link from an included file leads to that file
- [x] #4 Entries indexed before the change still show and lead to their file
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Migration 0015: written, included_file and line of a dead link; sources with dead links that are not paused are indexed again at their next check. The line travels beside the text: resolveIncludes returns where each line comes from (origins), preprocessPage lists the relative links with address and line, chunkPage hands them to the snippets. An entry still stands for all links of a section to the same target and shows the first. The first benchmark run found that the parser gives bare addresses no position, which skipped two whole pages: only relative links are looked at now, and one without a position goes without a line. Hosts: GitHub and GitLab ?plain=1#L, Gitea and Forgejo ?display=source#L, Bitbucket the blame view, the only one with the text of a Markdown file.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
An entry shows the link as written, its file with the line, and the page that includes the file. The link opens the file at that line. Entries from before lead to their file until the next indexing. Verified: make benchmark without a difference, server specs, browser specs and stories, svelte-check, and by hand: the agent database migrated and indexed again, all six lines compared with the files on GitHub.
<!-- SECTION:FINAL_SUMMARY:END -->
