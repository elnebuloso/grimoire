---
id: TASK-443
title: 'Queries without results: say which key asked'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T02:58:07Z'
updated_date: '2026-12-31T03:28:06Z'
field_updated_at:
  status: '2026-12-31T03:28:06.421Z'
  assignee: '2026-12-31T03:22:40.325Z'
  content: '2026-12-31T03:28:06.421Z'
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
  - at: '2026-12-31T03:22:40Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T03:28:06Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`/manage/missed-queries` names what a key could read (TASK-438), but not whose key it was. An admin who sees "exists in Platform docs, which this key does not read" cannot tell the owner to widen the key.

`recordMissedQuery` in `app/src/lib/server/missed-queries.ts` gets no key, and `scopeForKey` in `app/src/lib/server/api-keys.ts` returns only the scope, so this needs a migration. Decide what an entry shows once its key is revoked or its owner deleted, and whether asks of several keys stay one entry. Questions may carry internal details: naming a person beside them deserves a thought about privacy.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An entry names the key and its owner, with a way to that key
- [x] #2 An entry stays readable after its key is revoked
- [x] #3 The agent is not told anything new
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Migration 0014: api_key_id (set to NULL when the key goes) and api_key_name. Decided: the owner is read from the key, never stored, so no person is named beside a question once the key is revoked or the account deleted. Asks of several keys stay one entry that names them all, so the count keeps showing how often a topic is missing. The filter of the list does not search keys or owners.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
An entry names the keys that asked with their owners and links to each in All API keys; a revoked key keeps its name, marked as revoked. The answer to the agent is unchanged, covered by a route spec. The handbook tells admins and users. Verified: full make test (1528 tests), svelte-check, make handbook, and by hand with two keys in both schemes.
<!-- SECTION:FINAL_SUMMARY:END -->
