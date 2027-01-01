---
id: TASK-454
title: 'Impeccable rounds: improve every area of the interface'
status: In Progress
assignee: []
created_date: '2026-12-31T12:15:07Z'
updated_date: '2027-01-01T11:14:54Z'
field_updated_at:
  status: '2026-12-31T18:32:36.781Z'
  content: '2027-01-01T11:14:54.985Z'
labels:
  - admin
dependencies: []
priority: high
type: enhancement
ordinal: 516000
workflow_history:
  - at: '2026-12-31T12:15:09Z'
    status: To Do
  - at: '2026-12-31T18:32:36Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner wants the interface improved step by step with Impeccable: critique and audit find the problems, agents fix them with the commands the reports recommend, a fresh critique judges the result. The skill `.claude/skills/impeccable-rounds/` describes a round and lists the areas. One subtask per area holds the state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Every area of the skill went through its rounds and ends without P0 and P1
- [ ] #2 `document` refreshed `docs/DESIGN.md` afterwards, and no rule got lost
- [ ] #3 README.md describes keys, sources and the menu as they are
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decided by the owner: area by area with rounds of its own, one chat each, as the skill says. One survey of all remaining areas, with the findings sorted by component, was proposed as the cheaper way and put off.

The owner on 2026-12-31: go on by itself through all areas in the order of the skill, without a new call of the skill per area; so they follow in the same chat, against "one area per chat". State after each step goes into the subtask of the area, so that a summary of the chat loses nothing. Questions are decided in the place of the owner and noted; what changes or drops a feature, contradicts a rule or needs a migration is collected for the end. Nothing is pushed.

Images before of all remaining areas, taken at 5bd3a58, German, 1440 px, full page: .playwright-mcp/<name>-before-{dark,light}.png with <name> = start, start-answer, start-none, start-visitor, start-visitor-answer, keys, keys-new, keys-created, keys-all, deadlinks, missed, users, users-invite, users-invited, settings, account, login, forgot, reset, invite, invalid, notfound, setup.
How to get the states again: scheme by page.emulateMedia; scrollbars hidden by CDP Emulation.setScrollbarsHidden; visitor: clear cookies, then PARAGLIDE_LOCALE=de. Answers: /?q=How+do+I+correct+an+invoice, /?q=Parkplatz+reservieren. missed: GET /query?q=… with the key of the fixture: Urlaubsantrag einreichen, Wireguard Zertifikat erneuern, Parkplatz reservieren, How do I create an invoice. keys-new: name claude-code, only certain sources, the first two; keys-created: submit it. users-invite: neu@example.com, role user; users-invited: send and reload; invite and reset: links from the mails at :5825 (reset for user@example.com); invalid: /invite/not-a-valid-token; notfound: /no-such-page. setup: git archive of HEAD in the scratchpad with linked node_modules, an empty database and GRIMOIRE_AGENT_DIR of its own on port 5199.

Wanted by the owner: update README.md at the very end, after the last area (private sources and "My API keys" are out of date, the command as one line, and everything else the rounds changed; criterion 4 of TASK-453).

Goal of the owner, 2027-01-01: 36 of 40 in the blind critique of every area, with a criterion to stop (in the skill under "Done"). Order: the remaining areas 5 to 8 as before, then a second pass over Sources (29), Overview (30), Start (27) and API keys (29). Heuristic 7, efficiency, stands at 2 everywhere: what is missing there are mostly the features collected for the owner.

Approved by the owner on 2027-01-01, to be built in the second pass of the area each belongs to: (1) Sources: "Sync now" and "Pause"/"Resume" in the row menu; (2) API keys: renaming a key, and a filter for expired, soon expiring and unused keys; (3) Start: jump links to the hits when there are many; (4) Overview: queries without results under "At a glance", with a link.

For the second pass, found while documenting the users page (rules of DESIGN.md the code breaks; not for the critics): API keys - revoke-consequence.ts says the lost access last in one paragraph, and the question before an uncopied key offers a plain Cancel; Sources - the confirming step of SlugAction.svelte can be closed while its request runs. The export in Settings is noted in 454.7.
<!-- SECTION:NOTES:END -->
