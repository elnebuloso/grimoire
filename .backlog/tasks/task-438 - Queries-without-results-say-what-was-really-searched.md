---
id: TASK-438
title: 'Queries without results: say what was really searched'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:29Z'
updated_date: '2026-12-31T02:16:42Z'
field_updated_at:
  status: '2026-12-31T02:16:42.092Z'
  assignee: '2026-12-31T02:04:32.334Z'
  content: '2026-12-31T02:16:42.093Z'
labels:
  - agent-api
milestone: Night blue UI
dependencies:
  - TASK-428
modified_files:
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/components/DataTable.svelte
  - app/src/lib/components/KeyScope.stories.svelte
  - app/src/lib/components/KeyScope.svelte
  - app/src/lib/server/agent/operations.spec.ts
  - app/src/lib/server/agent/operations.ts
  - app/src/lib/server/missed-queries.spec.ts
  - app/src/lib/server/missed-queries.ts
  - app/src/routes/manage/missed-queries/+page.server.ts
  - app/src/routes/manage/missed-queries/+page.svelte
  - app/src/routes/manage/missed-queries/missed-queries.spec.ts
  - docs/handbook/admin.md
  - app/src/lib/server/db/migrations/0013-missed-query-scope.sql
priority: medium
type: bug
ordinal: 500000
workflow_history:
  - at: '2026-12-30T20:47:31Z'
    status: To Do
  - at: '2026-12-31T02:04:32Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T02:16:42Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`/manage/missed-queries` shows questions of agents that found nothing, or words no source contained (`app/src/lib/server/missed-queries.ts`, `agentQuery` in `app/src/lib/server/agent/operations.ts`).

### Problem
A key limited to one source asked for words that another source holds. The page said "all sources" and that the words occur in no source: an admin would commission documentation that exists. Eight lines of explanation stand before the list, also when it is empty.

### What to build
Record what the key could read, and say it: "searched: Billing docs, all this key may read" and, when another source holds the words, "exists in Platform docs, which this key does not read". One sentence on top, the rest at the column it explains. An entry can be removed.

### Notes for the implementer
`recordMissedQuery` stores only the sources asked for, so this needs a migration. `otherSources` is worked out within the scope of the key today; for admins it may look at all sources, the agent must still not learn of sources it may not read. An empty list says what will appear here. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A question asked with a limited key names the sources that key could read
- [x] #2 Words that exist in a source outside the key's scope are shown so to admins and never to the agent
- [x] #3 One sentence explains the page, and an entry can be removed
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Migration 0013: what the key could read, and sources outside of it that hold the missing words
2. agentQuery looks beyond the key for the record only; the answer to the agent stays as it is
3. Page: names of what was searched, where the words exist, one sentence on top, hints at the columns, Remove
4. Specs, stories, handbook
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Migration 0013: `readable_sources` (`"all"` or the slugs, public ones included; NULL for entries from before) and `outside_sources`.
- `agentQuery` runs a second search over all sources for a question of a limited key that missed something, only for the record; the answer to the agent is built before and does not change.
- Entries are grouped by question, sources asked for and what the key could read, so two keys with different scopes make two entries. Remove deletes every ask of the entry.
- `DataTable` columns can carry a `hint` below their label.
- Entries from before the migration say "all sources the key could read".
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The page names what was searched and, for admins only, where the missing words exist. One sentence explains it, hints stand at the columns, and an entry can be removed. Verified with specs, stories, manage.e2e.ts and by hand with a limited key.
<!-- SECTION:FINAL_SUMMARY:END -->
