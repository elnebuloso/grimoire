---
id: TASK-454.6
title: 'Impeccable round: Users'
status: Done
assignee: []
created_date: '2026-12-31T18:32:45Z'
updated_date: '2027-01-01T11:41:07Z'
field_updated_at:
  status: '2027-01-01T11:41:07.402Z'
  content: '2027-01-01T11:41:07.403Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 522000
workflow_history:
  - at: '2026-12-31T18:32:47Z'
    status: To Do
  - at: '2027-01-01T07:19:02Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T11:41:07Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /manage/users. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The last critique names no P0 and no P1
- [x] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Found while documenting the API keys: an expired invitation is in the error colour without "!" (routes/manage/users/+page.svelte:176); the dialog that invites can be closed while its request runs, and without an answer nothing says that the invitation may exist (:290, :348), as it was with API keys. Do not name them in a brief of the critics.

Started. Images before exist (users, users-invite, users-invited, dark and light). First: blind critique A, then the measuring critique with the audit.

First blind critique: 25/40, P1 2 (own only login can be removed; an admin without a password always reads wrong password), 17 P2, 14 P3. Next: measuring critique with audit, then the check of the findings.

Measured: detector 0, audit 17/20, 5 P2, 6 P3. Decided for the orders: no removal of a login in the own row (Account does it), removal of a login moves into the row menu, a link shown once stays until dismissed, group heads for invitations and accounts, an expired invitation is replaced by a new one, menus open upwards without room below (shared code). Left out: F23 invite another, F33 role of an open invitation. Next: an independent agent checks and merges the findings.

Findings checked: P1 2 confirmed (the last login of an admin could really be removed), most P2 confirmed, three orders: harden, layout, clarify. Dropped: F23, F33, F34, M11 (shared Dialog: for the owner, should a dialog keep its top edge when it grows, recommended yes).

Round 1, harden committed (44461ef): H1 to H10. Server checks of the password and the last admin untouched. Checked by the agent: --changed 237 passed, manage.e2e.ts 31, lint clean; H1 and H6 specs fail without their fix. Known rest: for 'Password link' and 'Send again' the list refreshes before the link is taken over, so a refresh that fails just then loses it; a new one can be created. For document: a link shown once on a page stays until dismissed and asks first if not copied; an unavailable menu entry carries its reason below it; 'no way to log in' in the attention colour. Next: layout, clarify.

Round 1, layout committed (a4b51b2 menus open upwards in every list, 40b985f users): L1 to L6. Checked by the agent: --changed 128 passed, manage.e2e.ts 31, lint clean; no overflow at 1024, 1440 and 1920. For document: menus open upwards without room below; the focus after a removal skips group heads. Next: clarify.

Round 1, clarify committed (febc260): C1 to C7; added by the orchestrator: the two dialogs that send an admin invitation again also tell an admin without a password so. Checks: --changed 177 passed, lint clean, manage.e2e.ts 31 before the last two lines. Next: polish, then the second blind critique.

Polish committed (453dac1): five defects, four of them texts untrue in one state. Checks: --changed 10 passed, users.spec.ts 17, manage.e2e.ts 31, lint clean. Left: two refusals speak of a mail or of sending again where there is no mail server; harmless. Next: second blind critique.

Second blind critique: 29/40 (25, 29), no P0 or P1, 7 P2, 10 P3. Round 2 fixes F1 to F7, F9 to F16. Left out: F8 (rare actions belong into the row menu in every list), F17 (the order state, remedy, provider was chosen in round 1). For the owner: should deleting a user with API keys ask for the address to be typed, as principle 5 of docs/PRODUCT.md asks for the slug where data is destroyed; recommended yes with keys, no without.

Round 2 committed (b4bc2d7 dialogs, 9d614fe users): F1 to F7, F9 to F16. lib/server/auth/ unchanged. Checked by the agent: --changed 289 passed, stories 44, manage.e2e.ts 31, lint clean. For document: confirming dialogs wait for the answer, Cancel works again after 20 s; a link shown on the page has an unfilled copy button with Done beside it; former providers appear by host. Known rest: the send button of the invite dialog loses the focus while it runs. Next: third blind critique.

Third blind critique: 30/40 (25, 29, 30), no P0 or P1, 4 P2, 19 P3. One point above the best, so the stop rule does not apply. Round 3 fixes F1 to F4, F6 to F10, F12, F13, F15, F17, F18, F21 to F23. Left out: F11 (tried on the findings pages and taken back), F14, F16, F20 (actions stand in the row menu, destructive ones in red, in every list). For the owner: F5, inviting several addresses at once (a new feature; recommended no while instances have few users); F19, typing the address before deleting a user with keys (noted before).

Round 3 committed (6832547 shared, 7b97ed6 users): all 17. lib/server/auth/ unchanged. Checked by the agent: --changed 446 passed, manage.e2e.ts 31, lint clean. For document: a filter set by a link from another page as a chip beside 'Clear filters'; the consequence of a dialog as a paragraph and a list; the role not granted struck through; a table as tab stop only while it scrolls; links in a row menu. Next: fourth blind critique.

Fourth blind critique: 31/40 (25, 29, 30, 31), no P0 or P1, 6 P2, 12 P3. One point above the best, so a round 4 follows: F1 to F3, F5, F7 to F11, F13 to F18. F3 as text only (withdraw, then invite anew). Left out: F6 (actions stand in the row menu in every list). For the owner: F4, typing the address before deleting a user with keys (noted before, now named by three critics); changing the role of an open invitation; F12, actions for several rows at once.

Round 4 committed (ad57749 shared, 0f73e5f users): all 15. F17 differs from the finding: the account page is no way on for a forgotten password, so the refusal names logging out and 'Forgot your password?' or another admin. lib/server/auth/ unchanged. Checked by the agent: --changed 644 passed, stories 86, manage.e2e.ts 31, lint clean. For document: menus close when the focus leaves them; the message sticks directly below the top menu or the head of the panel; a chip gives way before the names of filters; a date in a narrow cell has the month by name. Next: fifth blind critique.

Fifth blind critique: 31/40 (25, 29, 30, 31, 31), no P0 or P1, 2 P2, 18 P3. No progress for the first time; the sixth is the last by the stop rule. Last round fixes F2 to F4, F6, F7, F9, F11, F12, F17 to F20. Left out: F5 (the message stands where DESIGN.md puts it), F8, F10, F13 (limits of one shared table), F14 (M11, for the owner), F15 and F16 (new features). For the owner: F1, typing the address before deleting a user with keys, now the only P2 left on purpose.

Decided by the owner (F1 of the fifth critique): deleting a user with API keys asks for their address to be typed, one without keys does not. Given to the agent of round 5, with a check on the server.

Round 5 committed (8b1430b button, c0f33b0 users): F1 (owner), F2 to F4, F6, F7, F9, F11, F12, F17 to F20. F20 leaves out the reset page on purpose: it would tell whoever holds a leaked link whose account it opens. No migration. Checked by the agent: --changed 354 passed, storybook 434, manage.e2e.ts 31, lint clean. For document: a running button keeps its fill; the way back is named where Cancel is ambiguous; deleting a user with keys asks for the address; giving up the own role is red; German labels of links into the handbook say that it is in English. Seen, not changed: 'a@example.com,' passes as an address (looksLikeEmail). Next: sixth and last blind critique.

Sixth blind critique: 32/40 (25, 29, 30, 31, 31, 32), no P0 or P1, 2 P2, 14 P3. Six critiques are made, so the stop rule ends the area at 32 of the 36 wanted. Closing fixes: F1, F2, F4 to F6, F9. Left out: F3 (what needs the database waits for the password on purpose), F7, F10 (taken back before), F11, F14, F16. For the owner: F8, showing when an account was made or last used (needs a migration; recommended the day of the last login only, as it finds stale accounts); F12 and F15, the invitation mail could name who invites and follow a chosen language; F13 as noted before.

Closing fixes committed (4dc6afc): F1, F2 (proved by a request), F4 to F6, F9. A sweep of the agent over 44 other German imperatives (Korrigier, Ignorier, Ergänz) was taken back: too colloquial, and not asked for. For document: a typed address ignores case and spaces, a typed slug is exact. Next: measuring critique with audit, after images, document, full run.

docs/DESIGN.md refreshed (aff75d0); only additions. A date within a sentence in a cell may break before its time at any width, a date in a cell of its own only up to 1240 px: both rules stand.

Measured: detector 0, audit 19/20, no P0 to P2, 3 P3, all fixed (e816f2a): key count linked over its cell, the lost role named for an expired invitation too, the gap below a label from the scale (4 px). Images: .playwright-mcp/compare-users-{dark,light}.png, compare-users-invite-{dark,light}.png, compare-users-invited-{dark,light}.png. Next: full run; no benchmark, as search, parsing and sync did not change since the last one.

Owner: no '(englisch)' at the help link of the top menu; the links within pages keep it. docs/DESIGN.md still names 'Hilfe (englisch)' as its example: to be corrected by the next document run. Full run on e816f2a: lint clean, 1868 tests passed, e2e 1 failed (documentation link of a source looked for while a sync still ran, on a machine loaded by other projects; the test now waits for the sync), 13 did not run; to be repeated.

e2e repeated on 1813b5a: 37 passed. Result: critiques 25, 29, 30, 31, 31, 32 of 40; P1 2 to 0; audit 17 to 19 of 20; ended by the stop rule (six critiques).
<!-- SECTION:NOTES:END -->
