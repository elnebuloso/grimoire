---
id: TASK-440
title: 'Texts: the small findings of the UX review'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:33Z'
labels: []
milestone: Night blue UI
dependencies:
  - TASK-439
  - TASK-429
  - TASK-434
priority: low
type: enhancement
ordinal: 502000
workflow_history:
  - at: '2026-12-30T20:47:35Z'
    status: To Do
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
- [ ] #1 Each listed text is corrected or gone with its page
- [ ] #2 Both languages have every key, and de.json follows the glossary
<!-- AC:END -->
