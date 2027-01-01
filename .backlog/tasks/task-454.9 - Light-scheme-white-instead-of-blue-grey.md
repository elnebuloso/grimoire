---
id: TASK-454.9
title: 'Light scheme: white instead of blue-grey'
status: Done
assignee:
  - '@claude'
created_date: '2027-01-01T03:01:05Z'
updated_date: '2027-01-01T03:26:37Z'
field_updated_at:
  status: '2027-01-01T03:26:37.271Z'
  assignee: '2027-01-01T03:03:52.764Z'
  content: '2027-01-01T03:26:37.271Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 525000
workflow_history:
  - at: '2027-01-01T03:01:07Z'
    status: To Do
  - at: '2027-01-01T03:03:52Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T03:10:27Z'
    checked: {ac: [1]}
  - at: '2027-01-01T03:26:37Z'
    from: In Progress
    status: Done
    checked: {ac: [2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner no longer likes the blue-grey ground of the light scheme (page-light #DCE1EA): it should rather be white. This changes the rule "Don't use pure white in the light scheme" of docs/DESIGN.md, on the word of the owner. Dark stays as it is. First two variants as images for the owner to choose from, then the tokens in app.css, docs/DESIGN.md and .impeccable/design.json.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The owner has chosen a variant from images
- [x] #2 Text keeps 4.5:1 and edges, icons and the bookmark 3:1 in light
- [x] #3 app.css, docs/DESIGN.md and .impeccable/design.json name the same colours
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Two variants shown to the owner: A page #FFFFFF with panel #F6F7F9, B page #F7F8FA with white panel; images .playwright-mcp/light-compare-{sources,start,overview}.png, tokens and contrasts in .playwright-mcp/light-variants.md. Recommended: A. Waits for the choice.

The owner chose A on 2027-01-01: page pure white. To do: tokens in app.css, the ground of code in the page preview, the comment on native boxes; docs/DESIGN.md (colours of the front matter, "blue-grey page", "Don't use pure white in the light scheme", "panel a little lighter than the page" holds for dark only) and .impeccable/design.json; the line "The look stays: night blue, flat, dark first" in .impeccable/critique/ignore.md stays true; look at dialogs, menus, opened snippets, login, stories.

Built as variant A; --selected is a little stronger (#D8E0EF) than in the images, as the chosen option of the footer and the error mark on the open row were lost (1.06 and 1.01). Images: .playwright-mcp/white-{start-answer,overview,sources,dialog,login}.png. The full runs come with the area Findings.
<!-- SECTION:NOTES:END -->
