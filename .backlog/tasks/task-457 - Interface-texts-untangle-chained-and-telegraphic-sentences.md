---
id: TASK-457
title: 'Interface texts: untangle chained and telegraphic sentences'
status: Done
assignee: []
created_date: '2027-01-01T22:40:46Z'
updated_date: '2027-01-01T22:56:12Z'
field_updated_at:
  status: '2027-01-01T22:56:12.659Z'
  content: '2027-01-01T22:56:12.659Z'
labels: []
dependencies: []
priority: medium
type: enhancement
ordinal: 531000
workflow_history:
  - at: '2027-01-01T22:40:48Z'
    status: In Progress
  - at: '2027-01-01T22:56:12Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A read of all messages in `app/messages/en.json` and `app/messages/de.json` for texts that do not sound like a person wrote them: sentences chained with colons and semicolons, telegram style and literal translations. Texts that already read well stay.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every message was read in both languages, and only those that read stiffly were changed
- [x] #2 Facts, limits, placeholders and quoted button names are unchanged
- [x] #3 Tests and stories that assert a changed text follow it
- [x] #4 The pages with the longest changed texts were looked at in both languages
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
All 864 messages were read in English and German; 79 were reworded. Placeholders and numbers were compared by script. Verified: lint, type check, server 1454 tests, storybook 474 and browser 127 (six failures quoted old texts, fixed and their files rerun), the full `make e2e` once with one such failure, then `manage.e2e.ts` again: 31 passed. Screenshots of eight pages in both languages at 1024 px show no overflow. `docs/DESIGN.md` still quotes old texts, as only the skill writes it.
<!-- SECTION:FINAL_SUMMARY:END -->
