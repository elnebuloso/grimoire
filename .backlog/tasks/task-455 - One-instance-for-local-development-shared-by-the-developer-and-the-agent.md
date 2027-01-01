---
id: TASK-455
title: One instance for local development, shared by the developer and the agent
status: Done
assignee: []
created_date: '2027-01-01T21:19:36Z'
updated_date: '2027-01-01T21:31:19Z'
field_updated_at:
  status: '2027-01-01T21:31:19.601Z'
  content: '2027-01-01T21:31:19.601Z'
labels: []
dependencies: []
priority: high
type: chore
ordinal: 529000
workflow_history:
  - at: '2027-01-01T21:19:38Z'
    status: In Progress
  - at: '2027-01-01T21:31:19Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4, 5, 6]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Until now `make dev` (port 5173, `app/.env`) belonged to the developer and the agent environment (port 5174, `app/.agent/`) to the agent, so the developer never saw what the agent saw. Both now use one instance: `make dev` on port 5173 with the settings of `app/.env`, filled with fixture data by a seed. After a reset the developer only logs in again.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `make dev` starts the app, the mail catcher and the identity provider mock in the background on port 5173, reads `app/.env`, and seeds a missing database
- [x] #2 `make dev-stop`, `make dev-reset` and `make dev-many-sources` replace the `agent-*` targets, `mail-catcher` and `idp-mock`
- [x] #3 A reset refuses to run unless `BASE_URL` is on localhost, and `dev-stop` stops only a server of this checkout
- [x] #4 `app/.env.example` has the values of `make dev`; `app/.env` has the same structure and comments and keeps its own values
- [x] #5 Rules, memory, the skill `impeccable-rounds` and README describe the one instance
- [x] #6 Start, reset while running, password login, login through the provider mock and a caught mail were tried; `make test` passes
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Scripts and Makefile. 2. `app/.env.example` and `app/.env`. 3. Drop `GRIMOIRE_AGENT_DIR` from `app/vite.config.ts` if build, lint and tests leave the running server intact. 4. Rules, memory, skill, README, handoff. 5. Try it, `make test`.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
`make dev` is the one instance for developer and agent, run by `scripts/dev-env.sh` with the settings of `app/.env` and seeded by `scripts/dev-seed.ts`. `GRIMOIRE_AGENT_DIR` is gone: the running server survived lint, tests and a build. Verified: server 1449, storybook 474, browser 127 tests, lint, type check and build pass; password login, login through the provider mock, a caught reset mail, a reset while running, a start without a database, a foreign program on port 5173 and the `BASE_URL` guard were tried. Not run: `make e2e`, and a start without Docker.
<!-- SECTION:FINAL_SUMMARY:END -->
