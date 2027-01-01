---
id: TASK-454.8
title: 'Impeccable round: Getting in'
status: Done
assignee: []
created_date: '2026-12-31T18:32:49Z'
updated_date: '2027-01-01T20:16:33Z'
field_updated_at:
  status: '2027-01-01T20:16:33.543Z'
  content: '2027-01-01T20:16:33.543Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 524000
workflow_history:
  - at: '2026-12-31T18:32:51Z'
    status: To Do
  - at: '2027-01-01T15:22:11Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T20:16:33Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /login, forgotten password, reset, /invite, /setup, the sign-on callback, error pages. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The last critique names no P0 and no P1
- [x] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Found while documenting settings and account, not for the critics: the setup page (create and import) refuses one problem at a time where the other forms name all at once; on the pages of getting in an error stays while its field is corrected (they are not hydrated); ConfirmDialog.svelte and SlugAction.svelte keep the error until the form is sent again.

Started. Images before exist (login, forgot, reset, invite, invalid, notfound, setup, dark and light). First: blind critique A.

Second instance with an empty database for /setup: a copy of the code on port 5199, script setup-env.sh in the scratchpad. First blind critique: 27/40, no P0 or P1, 14 P2, 16 P3. Next: measuring critique with audit, then round 1.

Measured: detector 0, audit 17/20, 6 P2, 4 P3; the P2 found by both critiques need no separate check, the fixing agent verifies each. Round 1 fixes F1 to F29 but F13 (security: a leaked reset link must not tell whose account it opens; recorded in ignore.md) and M1 to M10; left out too: F30 (rare; a switch is a form of its own). Decided: an accepted setup token goes back into the page that sent it, as it dies with the first account; cancelling at a provider is a plain note; / leads to /setup while there is no admin.

Round 1 committed (15b6168): F1 to F29 but F13, M1 to M10. Checked by the agent: full make test 1966 passed, e2e 37, lint clean. Taken back by the orchestrator: the typed address in the URL of /login/forgot (would stand in logs and the history; only next travels) and the word joiners in 'E-Mail' (F27). Afterwards --changed 599 passed, lint clean. Security: setup token compared as before, next checked at every step and kept in the sealed flow, an accepted setup token goes back with no-store. For document: the outcome of a step takes the focus on arrival; a cancel is a plain note; errors without the side menu stand where other pages do; no bookmark outside an area; the eye button is hidden without JavaScript. Next: second blind critique.

Second blind critique: 31/40 (27, 31), no P0 or P1, 4 P2, 25 P3. Round 2 fixes all but F5 (the address cannot be named after a reload without standing in the URL), F8 (a login explains itself), F13 (a wrong token is never sent back), F20 (the sole admin without mail has the handbook), F29 (the same form sends again).

Round 2 committed (4839240): all 24. hooks.server.ts and access.ts pass next on for a valid session only, limited to this site, by role and never to the login again; nothing weaker. Checked by the agent: full make test 1974 passed, one story file failed to load its module and passed alone; manage.e2e.ts 31, lint clean; the full run follows at the end. For document: a note is tied to the field it means; the error page has no line above it. Next: third blind critique.

Third blind critique: 31/40 (27, 31, 31), no P0 or P1, 4 P2, 21 P3. No progress for the first time. Round 3 fixes all but F6 (a path in a mailed link is not worth it; the request no longer carries one it drops), F7 (a login explains itself), F10 and F11 (said before), F24 (the truth would reveal the account, kept on purpose).

Round 3 committed (754090d): all 21. hooks.server.ts and lib/server/auth/ unchanged; in lib/server/oidc/ a third cookie, sealed with the flow key, httpOnly, 60 s, deleted when read; conditions of the decision unchanged. Checked by the agent: full make test 2000 passed, e2e 37, lint clean. Put back by the orchestrator: the owner's wording for a source that is gone. For document: error pages have short titles; on the pages of getting in a refusal goes with the first change; a blocked login marks no field. Next: fourth blind critique; 31 or less ends the area.

Fourth blind critique: 30/40 (27, 31, 31, 30), no P0 or P1, 6 P2, 25 P3. Two critiques in a row did not beat the best, so the stop rule ends the area at 31 of the 36 wanted. Closing fixes: F2, F3 (the address only), F5, F6, F10, F12 to F18, F20, F24, F27, F29 to F31. Left out: F1 (one more form that carries an address, for one field typed again), F4 (a switch of language or theme while getting in is rare), F7 (a warning tells a guesser where the limit is), F8, F9, F11, F19, F21 to F23, F25, F26, F28.

Closing fixes committed (386d9ac): all 18. Checked by the agent: full make test 2005 passed, lint clean. NOT proven: manage.e2e.ts broke off in three runs at three different source or sync tests while builds of other projects loaded the machine; to be repeated when it is quiet. For document: the focus on the single field of invitation and reset; the lead above the provider buttons. Next: measuring critique with audit, after images, document, full run.

docs/DESIGN.md refreshed (36533d7) with the owner's two corrections; otherwise only additions. ignore.md now says that who proved an address at a provider may learn of its account. Noted, not built: a cancel while linking a provider on Account is still an error; a login refused for its address empties the password without a hint.

Measured: detector 0, audit 19/20, 1 P2, 1 P3, both fixed (2f167ab): a double click accepted an invitation and was then told that it is not valid (test first; tried with a real invitation: one request); no spell check in fields for machine strings. Owner: the sentence at the empty password field of the setup is gone (62e19ae), the rule narrowed to what is easily overlooked. Images: .playwright-mcp/compare-{login,forgot,reset,invite,invalid,notfound,setup}-{dark,light}.png, compare-notfound-loggedin-{dark,light}.png. The full run follows after the three features.

Full run on 3a92c66, the three features included: lint clean, 2044 tests, 37 e2e, all passed; the e2e runs that broke off were the load of other projects. Result: critiques 27, 31, 31, 30 of 40, no P0 or P1; audit 17 to 19 of 20; ended by the stop rule.
<!-- SECTION:NOTES:END -->
