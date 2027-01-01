---
id: TASK-454
title: 'Impeccable rounds: improve every area of the interface'
status: Done
assignee: []
created_date: '2026-12-31T12:15:07Z'
updated_date: '2027-01-01T20:59:23Z'
field_updated_at:
  status: '2027-01-01T20:59:23.060Z'
  content: '2027-01-01T20:59:23.061Z'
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
  - at: '2027-01-01T20:19:44Z'
    checked: {ac: [3]}
  - at: '2027-01-01T20:59:23Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner wants the interface improved step by step with Impeccable: critique and audit find the problems, agents fix them with the commands the reports recommend, a fresh critique judges the result. The skill `.claude/skills/impeccable-rounds/` describes a round and lists the areas. One subtask per area holds the state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every area of the skill went through its rounds and ends without P0 and P1
- [x] #2 `document` refreshed `docs/DESIGN.md` afterwards, and no rule got lost
- [x] #3 README.md describes keys, sources and the menu as they are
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

Decisions of the owner, discussed one by one from here on (recommendation in brackets): 1 warn who loses access when a source goes from public to internal (yes); 2 mark unsaved input at the Edit tab (yes); 3 name the username a token needs per Git host (yes); 4 say that a source was deleted in place of an error page (yes); 5 show sync warnings that cost pages apart from housekeeping (yes); 6 mark sources without pages in the key's picker (yes); 7 an error replaces the hint, except one needed to correct the value (yes); 8 dialogs keep their top edge (yes); 9 day of the last login in the list of users, migration (yes); 10 the invitation mail names who invites (yes); 11 refuse the present password as the new one (yes); 12 show the address of a linked provider account, migration (yes); 13 take the three position checks out of the e2e tests (yes); 14 copy dead links of all sources (no); 15 queries open by frequency (no); 16 several at once in users (no); 17 role of an open invitation (no); 18 language of the invitation mail (no); 19 paused since (no, migration); 20 lead on Start for people logged in (no); 21 thicker question line on focus (keep).

Decided, 1: yes. A note below the choice once it is switched from public to internal, no dialog, no link, no list: 'Ohne API-Key kann diese Quelle dann niemand mehr lesen. Auch {count} API-Keys, die nur ausgewählte Quellen lesen, verlieren den Zugriff.' The second sentence only where there are such keys (not expired, source not chosen). To be built.

Decided, 2: no mark at the Edit tab; the input survives a change of tab and leaving asks.

Decided, 3: the list of tokens per Git host leaves the section Access of a source; one link into the handbook (admin.md#access-tokens-per-git-host, new tab) at the end of its lead takes its place. To be built.

Decided, 4: a source that does not exist says 'Diese Quelle gibt es nicht mehr.' and leads to the sources. To be built.

Decided, 5: sync warnings stay under housekeeping, all of them.

Decided, 6: a source without pages says 'noch keine Seiten' in muted text in the picker of API keys and stays selectable. To be built.

Decided, 7: a field shows its error and its hint; docs/DESIGN.md is corrected by the next document run (error below the field, the hint stays below it), and the Git URL keeps its hint too. Settles criterion 2 of TASK-453. To be built.

Decided, 8: every dialog keeps its top edge at a fixed distance from the top and grows downwards only. To be built after the running work.

Decided, 9: no last login in the list of users; it misleads (agents go on with a key), is data about employees and needs a migration. The filter of unused keys serves the purpose.

Decided, 10: the invitation mail begins with who invites ('{inviter} hat dich als {email} zu {name} eingeladen.'). The owner leaves the rest to the orchestrator, who looks at each recommendation critically and asks only when unsure. So decided: 11 yes, the present password is refused as the new one when it is changed on Account; 12 NO, against the first recommendation: one provider has at most one link per account, the address would be one more stored piece of personal data, go stale and need a migration; 13 yes, the three position checks leave the e2e tests; 14 to 19 no, as recommended (19 by itself is not worth a migration); 20 no lead on Start for people logged in; 21 the thicker question line stays and docs/DESIGN.md names it as the exception. No further migration. To be built: 8, 10, 11, 13; for document: 7, 21.

Owner: stop before the second pass begins; first a talk about what is open and the backlog.

Owner: no second pass and no more critiques. Only the three approved features are built, then stop and wait: subtasks below. The noted breaks of rules (SlugAction, revoke-consequence.ts, the plain Cancel before an uncopied key) are not part of it and stay open for the talk, as do README and release.

All eight areas went through their rounds and the three features are built; full run green on 3a92c66. Waiting for the owner. Open for the talk: breaks of rules noted (SlugAction can be closed while its request runs; revoke-consequence.ts names the lost access last; the plain Cancel before an uncopied key; cancelling the link of a provider on Account is still an error), a last document run for the three features, README (criterion 3, TASK-453), docs/HANDOFF.md, benchmark and release.

Owner: the four noted breaks of rules are fixed now, then README and a last document run.

The four breaks of rules are fixed (e5577e8), README updated (6fd4710), TASK-453 done. Checked by the agent: --changed 241 passed, storybook 474, manage.e2e.ts 31, lint clean. Next: last document run, then the full run.

Full run on f5ae713: lint, tests, e2e and benchmark, see the last note of the run. All areas ended without P0 and P1, docs/DESIGN.md refreshed (aaed60b), README updated. Open beside this task: docs/HANDOFF.md is out of date; release on the owner's word.
<!-- SECTION:NOTES:END -->
