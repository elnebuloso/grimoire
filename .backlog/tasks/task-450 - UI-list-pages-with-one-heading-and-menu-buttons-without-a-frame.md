---
id: TASK-450
title: 'UI: list pages with one heading and menu buttons without a frame'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T11:23:13Z'
updated_date: '2026-12-31T11:32:34Z'
field_updated_at:
  status: '2026-12-31T11:32:34.747Z'
  assignee: '2026-12-31T11:26:16.054Z'
  content: '2026-12-31T11:32:34.747Z'
labels:
  - admin
dependencies: []
priority: medium
type: enhancement
ordinal: 512000
workflow_history:
  - at: '2026-12-31T11:23:14Z'
    status: To Do
  - at: '2026-12-31T11:26:16Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T11:32:34Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On list pages such as Sources and API keys a second heading repeats the title below a line ("Sources", "All sources"), and the primary button stands beside the second one. The clickable draft puts the button beside the title. Pages with several real sections, such as the overview, keep their headings. The buttons with three dots in tables lose their frame.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Sources, API keys and Users have one heading with the primary button in its row
- [x] #2 The menu button of a row has no frame but stays recognisable on hover and focus
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
All list pages lose the line above their list, also those without a primary button (Dead links, Queries without results, All API keys). The dots stand on the first line of a row and below the left of their heading in every table.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PageHead takes the primary action of a page that is one list; Sources, API keys and Users use it and lose their second heading. The menu button of a row has no frame and gets a ground on hover. Verified in the agent environment, in the stories, with make lint and the full make e2e (31 passed).
<!-- SECTION:FINAL_SUMMARY:END -->
