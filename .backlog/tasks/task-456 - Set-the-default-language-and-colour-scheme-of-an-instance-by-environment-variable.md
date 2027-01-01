---
id: TASK-456
title: >-
  Set the default language and colour scheme of an instance by environment
  variable
status: Done
assignee: []
created_date: '2027-01-01T22:26:21Z'
updated_date: '2027-01-01T22:34:10Z'
field_updated_at:
  status: '2027-01-01T22:34:10.850Z'
  content: '2027-01-01T22:34:10.850Z'
labels: []
dependencies: []
priority: medium
type: feature
ordinal: 530000
workflow_history:
  - at: '2027-01-01T22:26:23Z'
    status: In Progress
  - at: '2027-01-01T22:34:10Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4, 5, 6]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A browser in which nobody picked a language or a theme follows its own language and the system scheme. The operator should be able to set both for the instance. Found on the way: Paraglide's `getLocale` in the browser writes the detected language into `PARAGLIDE_LOCALE` on the first visit, which looks like a pick, so a default changed later would not reach that browser. And `System` deletes `grimoire-theme`, so it could not be picked against a default.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `DEFAULT_LANGUAGE` sets the language of a browser without a picked one, before its `Accept-Language`; empty keeps today's behaviour
- [x] #2 `DEFAULT_THEME` sets the scheme of a browser without a picked one; empty or `system` follows the system
- [x] #3 A choice in the footer wins over both, `System` included
- [x] #4 An unknown value stops the start with a message naming the allowed ones
- [x] #5 A visit alone stores no language, and the hydrated page keeps the language of the server
- [x] #6 Handbook, `app/.env.example` and `app/.env` name both variables
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
`DEFAULT_LANGUAGE` and `DEFAULT_THEME` apply while nothing was picked in the footer. The browser takes the language from the page (`app/src/hooks.client.ts`) and no longer stores one on its own; `System` is stored as a pick. Verified: lint, type check, build, server 1454, storybook 474 and browser 127 tests, `theme.e2e.ts` and `language.e2e.ts`; by hand against the build: first visit, picks over the defaults, changed defaults in a known browser, and a refused start on unknown values. Not run: `manage.e2e.ts`. A browser that visited an earlier version keeps the language stored then.
<!-- SECTION:FINAL_SUMMARY:END -->
