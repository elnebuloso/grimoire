---
id: TASK-458
title: 'Handbook: plain sentences instead of chained ones'
status: Done
assignee: []
created_date: '2027-01-01T22:59:32Z'
updated_date: '2027-01-01T23:00:06Z'
field_updated_at:
  status: '2027-01-01T23:00:06.840Z'
  content: '2027-01-01T23:00:06.840Z'
labels: []
dependencies: []
priority: medium
type: docs
ordinal: 532000
workflow_history:
  - at: '2027-01-01T22:59:34Z'
    status: In Progress
  - at: '2027-01-01T23:00:06Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The same read as TASK-457 for `docs/handbook/`: sentences chained with colons and semicolons and paragraphs that hold too much, above all in `admin.md`. Facts, headings and quoted messages stay.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every page was read in full
- [x] #2 Headings, links, code, limits and quoted messages are unchanged
- [x] #3 `make handbook` passes
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
All 13 pages were read; 59 passages on 11 of them were reworded, most in `admin.md`, where the long entry on dead links got its own heading `Dead links`. `index.md` and `configuration.md` stay as they were. Code blocks, inline code, links, numbers and existing headings were compared with the version before. `make handbook` passes; the rebuilt part of `admin.md` was looked at.
<!-- SECTION:FINAL_SUMMARY:END -->
