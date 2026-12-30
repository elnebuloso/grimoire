---
id: TASK-438
title: 'Queries without results: say what was really searched'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:29Z'
labels:
  - agent-api
milestone: Night blue UI
dependencies:
  - TASK-428
priority: medium
type: bug
ordinal: 500000
workflow_history:
  - at: '2026-12-30T20:47:31Z'
    status: To Do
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
- [ ] #1 A question asked with a limited key names the sources that key could read
- [ ] #2 Words that exist in a source outside the key's scope are shown so to admins and never to the agent
- [ ] #3 One sentence explains the page, and an entry can be removed
<!-- AC:END -->
