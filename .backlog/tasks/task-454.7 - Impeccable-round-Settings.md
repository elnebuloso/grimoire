---
id: TASK-454.7
title: 'Impeccable round: Settings'
status: Done
assignee: []
created_date: '2026-12-31T18:32:47Z'
updated_date: '2027-01-01T15:22:11Z'
field_updated_at:
  status: '2027-01-01T15:22:11.082Z'
  content: '2027-01-01T15:22:11.082Z'
labels:
  - admin
dependencies: []
parent_task_id: TASK-454
priority: high
type: enhancement
ordinal: 523000
workflow_history:
  - at: '2026-12-31T18:32:49Z'
    status: To Do
  - at: '2027-01-01T11:41:08Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T15:22:11Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rounds of the skill impeccable-rounds for /manage/settings and /account. The notes hold the state after each step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The last critique names no P0 and no P1
- [x] #2 Images before and after in dark and light are there for the owner
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Found while checking the users page, not for the critics: Account tells the only admin without a password and without a mail server to ask an admin; the export in Settings uses the same password check and so answers 'Wrong current password.' where none is set.

Started. Images before exist (settings, account, dark and light). First: blind critique A.

First blind critique: 27/40, P1 3 (a refusal of a provider stands out of view; the export asks an admin without a password for it; Account says 24 hours for a link that lasts one), 8 P2, 9 P3. Next: measuring critique with audit, then the check of the findings.

Measured: detector 0, audit 18/20. The three P1 of critique A were found independently by the measuring critique too (M1, M2, M3), so no separate check; the fixing agent verifies each finding first. Round 1 fixes F1 to F20 and M1 to M12 in one order, duplicates merged. Decided: pausing all syncs becomes one button that acts at once, as it does for a single source; the self-requested link keeps its hour, the text changes; removing the only login is shown but not available, with its reason.

Round 1 committed (3c82fe4 account with the texts of both, 623c275 settings): all of F1 to F20 and M1 to M12. In lib/server/auth/ only LINK_MINUTES is exported now; no check changed, no migration. Checked by the agent: --changed 312 passed, lint clean, manage.e2e.ts 31 (before the last CSS rule). Known rest: a sole admin without a mail server who forgot the password has nobody to ask. For document: an unavailable action outside a menu is a dashed button with its reason below; an error note may end in links; a list without menus gives the focus to the next button, else to the heading of the section. Next: second blind critique; its round uses polish.

Second blind critique: 30/40 (27, 30), no P0 or P1, 5 P2, 23 P3. Round 2 fixes all but F15 (the figure next to the heading says it) and F26 (a change in lib/server/auth, for the owner: refuse the present password as the new one; recommended yes). Decided: new passwords and the passphrase get a button that shows them, in every form that sets one, as they are typed once and a slip locks people out.

Round 2 committed (5e67335 show button with the texts, 6470448 the rest): all 26. In lib/server/auth/ two constants exported and the texts chosen by mail server; no check changed, no migration. Checked by the agent: full make test 1891 passed, full e2e 37, lint clean. Decided on F5: the passphrase is a masked text field, as browsers take two equal password fields for a new password of the account and may save it over the login; the price is that a screen reader reads it out (told to the owner). For document: the show button of secret fields; the passphrase as masked text; the bookmark also marks the entry in the user menu. Next: third blind critique.

Owner: the passphrase stays a masked text field. Recorded in .impeccable/critique/ignore.md.

Third blind critique: 28/40 (27, 30, 28), 1 P1, 3 P2, 22 P3. The P1 is in shared code: with the session over, every form with a success text says it on the login page although nothing was done (forms.ts). No progress for the first time. Round 3 fixes all but F5 (noted for the owner before), F14 and F16 (need a migration: when the syncs were paused, which account at the provider is linked; for the owner, recommended no and yes), F26 (the bookmark marks areas, decided).

Round 3 committed (2b5dbb9 ended session, d080aa4 the rest): all given findings. lib/server/auth/, OIDC flow and account/link unchanged; no migration. Checked by the agent: full make test 1902 passed, manage.e2e.ts 31, lint clean. Known rest: a session that ends while the user is at the provider still reads 'did not complete', which is true of the link. For document: the login note after an ended session; the mail link at a refused current password; a stored value that cannot be read as an error text without the error edge. Next: fourth blind critique.

Fourth blind critique: 30/40 (27, 30, 28, 30), no P0 or P1, 3 P2, 16 P3. Two critiques in a row did not beat the best, so the stop rule ends the area at 30 of the 36 wanted. Closing fixes: F1 to F13, F16 to F19. Left out: F15 (the help belongs to the refusal). For the owner: F20, a password set by a mailed link does not lift the block of failed logins (a change of the login protection; recommended yes, for that account only), F14 (noted before).

Owner: F20 yes. Done by the orchestrator (82ab52a), test first: a password set by a link forgets the wrong passwords of the client that used it, for that account; the block of other clients, of other accounts and the limit per client stay. 88 tests of auth and login passed.

Closing fixes committed (9a43f69): F1 to F13, F16 to F19. Checked by the agent: --changed 630 passed, lint clean; e2e adjusted, runs at the end. For document: the export warning is a plain note; a line that says the state of the syncs; the 'Forgot it?' line under a password field. Next: measuring critique with audit, after images, document, full run.

docs/DESIGN.md refreshed (cfb3e72); only additions, and the example 'Hilfe (englisch)' corrected.

Measured: detector 0, audit 19/20, 1 P2, 3 P3 (M1 to M4), fixed together with the owner's decisions 1, 3, 4, 6, 7. Images: .playwright-mcp/compare-settings-{dark,light}.png, compare-account-{dark,light}.png. Full run after that.

M1 to M4 and the owner's decisions 1, 3, 4, 6, 7 committed (12201cf, 39d91f0). Checked by the agent: --changed 435 passed, stories 62, manage.e2e.ts 31, lint clean. Next: decisions 8, 10, 11, 13, then the full run.

Owner's decisions 8, 13, 11 and 10 committed (9e23a81, 83f2a6b, 2bc5dcd). Checked by the agent: --changed 425 passed, storybook 452, manage.e2e.ts 31, lint clean. For document: a dialog keeps a fixed distance from the top and grows downwards. Full run started.

Full run on 2bc5dcd: lint clean, 1937 tests, 37 e2e, all passed. Result: critiques 27, 30, 28, 30 of 40; P1 3 to 0; audit 18 to 19 of 20; ended by the stop rule (two critiques without progress).
<!-- SECTION:NOTES:END -->
