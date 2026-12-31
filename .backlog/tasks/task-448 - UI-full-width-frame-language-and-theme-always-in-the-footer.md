---
id: TASK-448
title: 'UI: full-width frame, language and theme always in the footer'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T11:23:08Z'
updated_date: '2026-12-31T11:26:13Z'
field_updated_at:
  status: '2026-12-31T11:26:13.437Z'
  content: '2026-12-31T11:26:13.437Z'
labels:
  - admin
dependencies: []
priority: high
type: enhancement
ordinal: 510000
workflow_history:
  - at: '2026-12-31T11:23:10Z'
    status: In Progress
  - at: '2026-12-31T11:26:13Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner compared the interface with the clickable draft: the top menu ends at 1200 px in the middle of a wide window, and Management starts there too. Language and theme sit in the user menu for a logged-in user, which suggests they are saved with the account. They are cookies of the browser, for everyone alike, and stay so (decided by the owner on 2026-12-31). Changing the language there also reloads the page and closes the menu.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Brand and user menu stand at the edges of the window at any width
- [x] #2 Management starts at the left edge, its table uses the width up to 1720 px, also beside an open panel
- [x] #3 Language and theme are in the footer for visitors and logged-in users, and not in the user menu
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The footer stands at the lower edge of the window under a short page, or its switches would move from page to page.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Top menu and footer run from edge to edge, Management starts at the left edge up to 1720 px. Language and theme are in the footer for everyone, no longer in the user menu; still cookies of the browser. Verified in the agent environment at 1908 and 1024 px, with and without a panel, and in the stories of AppShell and UserMenu.
<!-- SECTION:FINAL_SUMMARY:END -->
