---
id: TASK-443
title: 'Queries without results: say which key asked'
status: To Do
assignee: []
created_date: '2026-12-31T02:58:07Z'
labels:
  - admin
  - agent-api
dependencies: []
priority: medium
type: enhancement
ordinal: 505000
workflow_history:
  - at: '2026-12-31T02:58:09Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`/manage/missed-queries` names what a key could read (TASK-438), but not whose key it was. An admin who sees "exists in Platform docs, which this key does not read" cannot tell the owner to widen the key.

`recordMissedQuery` in `app/src/lib/server/missed-queries.ts` gets no key, and `scopeForKey` in `app/src/lib/server/api-keys.ts` returns only the scope, so this needs a migration. Decide what an entry shows once its key is revoked or its owner deleted, and whether asks of several keys stay one entry. Questions may carry internal details: naming a person beside them deserves a thought about privacy.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An entry names the key and its owner, with a way to that key
- [ ] #2 An entry stays readable after its key is revoked
- [ ] #3 The agent is not told anything new
<!-- AC:END -->
