---
id: TASK-459
title: >-
  The e2e test of going back to an answer fails in CI on the focus and blocks
  the release
status: Done
assignee: []
created_date: '2027-01-01T23:24:35Z'
updated_date: '2027-01-01T23:58:43Z'
field_updated_at:
  status: '2027-01-01T23:58:43.643Z'
  content: '2027-01-01T23:58:43.643Z'
labels:
  - search
dependencies: []
priority: high
type: bug
ordinal: 533000
workflow_history:
  - at: '2027-01-01T23:24:37Z'
    status: To Do
  - at: '2027-01-01T23:47:32Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T23:58:43Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In CI run 53214772115 (2027-01-01, commit 83bfefd) `manage.e2e.ts` failed in 'answers a visitor from the public sources and leads through the login back to the question': after a reload of `/?q=helm#…helm-2` and `goBack`, the heading 'Answer: 3 hits' was not focused for 5 s. Locally the test passed in every full run that day. Not reproduced in about 140 tries against the build, with the CPU throttled 1 to 20 times and going back at every moment of the start, in steps of 1 ms between the listeners of `QueryAnswer.svelte` and of SvelteKit. Order when it works: popstate, SvelteKit blurs, hashchange, `focusAnswer` in `QueryAnswer.svelte`. A blur after hashchange would explain the failure; SvelteKit's popstate handler awaits `get_navigation_intent` in one branch. Not tried: the exact history of the test, with another question asked before.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The cause is known: the test or `QueryAnswer.svelte`
- [x] #2 The test no longer depends on timing
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Failed again at the same line when the job was rerun (attempt 2), so it is no rare chance but reliable in CI. Also green locally: the exact steps of the test on two cores, the whole suite in a clean clone with `CI=true`, `TZ=UTC`, no `app/.env` and two cores (37 passed), and the hit link clicked 0 to 3 ms after it appeared. Installed packages and Chromium (156.0.8078.4) equal those of CI; Node is 24.24.0 here, 24.22.3 there. Next: a pull request with a trace and a log of popstate, hashchange and focus from CI; its event runs the checks and never the release job.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
A bug of `QueryAnswer.svelte`, not of the test. CI reloaded before SvelteKit had written its state into the history entry of the clicked hit. After that, going back was a full navigation: hashchange set the focus, then SvelteKit reset it. The answer now takes the focus again in `afterNavigate`. The e2e test empties the state itself, so it covers that case without timing, and the labelled one as well; it failed without the fix. Verified: lint, all unit tests and stories, `make e2e` (37 passed).
<!-- SECTION:FINAL_SUMMARY:END -->
