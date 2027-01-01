---
paths:
  - "app/messages/**"
---

# German glossary

`app/messages/de.json` uses these terms and no others for the same thing. A new German text
follows the table; a term not listed is chosen once and added here.

| English | German | Not |
|---|---|---|
| user | Nutzer | User, Benutzer |
| account | Account | Konto |
| API key | API-Key, short Key | Schlüssel |
| encryption key | Verschlüsselungsschlüssel | Schlüssel alone |
| access token | Zugriffstoken | Zugangstoken, Access-Token |
| source / page / snippet | Quelle / Seite / Snippet | Source, Pages |
| sync (noun) | Sync, e.g. Sync-Fehler, Sync-Verlauf | |
| to sync | synchronisieren, „Jetzt synchronisieren“ | syncen, synct, gesynct |
| polling | automatischer Sync | Polling |
| dead link | toter Link | |
| log in / login | anmelden / Anmeldung | Login, einloggen |
| identity provider | Anmeldedienst | Identitätsanbieter, Identity Provider, Anbieter |
| Management (area) | Management | Verwaltung |
| admin / invitation | Admin / Einladung | |
| agent, agents | Agent, Agents | Agenten |
| query without results | Abfrage ohne Treffer | |
| question (the text of a query) | Frage | Abfrage for the text |
| outcome (of a query, a sync) | Ergebnis | |
| only similar words found (outcome of a query) | nur ähnliche Wörter gefunden | |
| words not found (of a query) | nicht gefundene Wörter | unbekannte Wörter |
| owner (of a key) | Besitzer | Owner |
| operator (who runs grimoire) | Betreiber | Betrieb, die Person, die grimoire betreibt |
| duplicate | Duplikat | Dublette |
| documentation site | Dokumentations-Website | Dokumentation Website |
| exclusion (of a source) | Ausschluss | Exclusion |
| overlap (of two sources) | Überschneidung | Overlap |
| schedule | Zeitplan | Schedule |
| setup page | Setup-Seite | Einrichtungsseite |
| housekeeping (on the overview) | Zum Aufräumen | |
| short description (of a source) | Kurzbeschreibung | |

- The Git username of a source stays „Benutzername“: it is the Git server's term, not a grimoire
  user.
- A count comes with its singular, as variants of the message; it is passed as a number and formatted
  there (`{count: number}`), as the text „1.000“ would count as one.
- Address the reader with „du“, also in hints that say what to do: „Prüf …“, not „… prüfen“.
- Account is masculine: „der Account“, „den ersten Admin-Account“.
