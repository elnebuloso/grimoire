---
id: TASK-440
title: 'Texts: the small findings of the UX review'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:33Z'
updated_date: '2026-12-31T02:41:00Z'
field_updated_at:
  status: '2026-12-31T02:41:00.362Z'
  assignee: '2026-12-31T02:28:34.208Z'
  content: '2026-12-31T02:41:00.362Z'
labels: []
milestone: Night blue UI
dependencies:
  - TASK-439
  - TASK-429
  - TASK-434
modified_files:
  - .claude/rules/glossary-de.md
  - app/messages/de.json
  - app/messages/en.json
  - app/src/lib/components/QuestionForm.stories.svelte
  - app/src/lib/components/RequestsPerDay.svelte
  - app/src/lib/revoke-consequence.ts
  - app/src/routes/manage/manage.e2e.ts
  - docs/handbook/admin.md
  - app/src/lib/messages.spec.ts
priority: low
type: enhancement
ordinal: 502000
workflow_history:
  - at: '2026-12-30T20:47:35Z'
    status: To Do
  - at: '2026-12-31T02:28:34Z'
    from: To Do
    status: In Progress
  - at: '2026-12-31T02:41:00Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`app/messages/en.json` and `de.json`.

### Problem
The review of 2026-12-30 found texts that are wrong, stiff or missing. Several go with the pages rebuilt in this milestone; this task covers what is left.

### What to build
- Singular: "1 snippets", „1 Anfragen in den letzten 90 Tagen“.
- „Mit Claude Code; einen API-Key, angelegt nach der Anmeldung unter Meine API-Keys, braucht es nur für …“ → „Für interne Quellen brauchst du einen API-Key.“
- „aus den Quellen, die ein API-Key von dir liest“ → „aus allen Quellen, auf die du Zugriff hast“
- „dieselbe Antwort wie query über HTTP und MCP“: the bare „query“ reads like a mistake.
- „Beim Anlegen eines API-Keys steht dieser Befehl mit eingesetztem Key da“ → „Wenn du einen Key anlegst, bekommst du den Befehl mit eingesetztem Key.“
- „Die Änderung meldet jede andere Sitzung ab; diese bleibt angemeldet.“ → „Danach bist du überall sonst abgemeldet, hier bleibst du angemeldet.“
- „z. B. Rollback Deployment“ → „z. B. Deployment zurückrollen“
- „Key … widerrufen.“ as a message → „Key … wurde widerrufen.“
- „Suche ausprobieren“ and „Abfragen ohne Treffer“ do not show that they belong together.
- "sign-on providers" and "identity providers" are one thing with two names.

### Notes for the implementer
`.claude/rules/glossary-de.md` applies; new terms (panel, bookmark if it appears in a text) are added there. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each listed text is corrected or gone with its page
- [x] #2 Both languages have every key, and de.json follows the glossary
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Counts with a singular as variants of the message (plural of paraglide), given numbers rather than formatted text
2. The listed German texts, and English "identity provider" throughout
3. Texts of this milestone checked against the glossary; new terms added to it
4. A spec that both languages have every key and that de.json avoids the words the glossary rules out
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Gone with their pages: "Mit Claude Code; einen API-Key …", "aus den Quellen, die ein API-Key …", "dieselbe Antwort wie query …" and "Suche ausprobieren". Queries without results now link each question to Start and say so at the column.
- Counts with a singular are variants of the message (`count: plural`). They get the number and format it themselves: "1.000" as text would be read as one in German.
- English says "identity provider" everywhere, German "Anmeldedienst".
- Texts from TASK-431 to TASK-439 that broke the glossary ("Konto", "Verwaltung", "Single Sign-on") are corrected.
- `messages.spec.ts` checks that both languages have every key and that de.json avoids the words the glossary rules out.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The listed texts are corrected or gone, counts have a singular, and one term stands for identity providers. A spec now guards both languages and the glossary. Verified with specs, every story and the full e2e suite.
<!-- SECTION:FINAL_SUMMARY:END -->
