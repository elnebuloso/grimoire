---
id: TASK-429
title: 'Start: ask on the left, sources or the answer on the right'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:10Z'
labels:
  - search
milestone: Night blue UI
dependencies:
  - TASK-421
  - TASK-428
  - TASK-426
priority: high
type: feature
ordinal: 491000
workflow_history:
  - at: '2026-12-30T20:47:12Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
The start page (`app/src/routes/+page.svelte`, `QueryForm.svelte`, `SourceTable.svelte`), seen by visitors, users and admins.

### Problem
It opens with a table of sync states and token counts. After a search the page jumps to the top and the answer is about 1,290 px down. A visitor reads "Nothing found" when the answer is in an internal source. Source names and hits look like links but are not.

### What to build
Two columns from 1024 px:
- Left, staying in view: the heading as a question, the question field, "Searches all 38 sources" or "Searches 3 public sources", the button, and below it the way to an API key ("Create a key" opens the dialog straight away).
- Right: the sources with name, description, visibility and number of pages, a filter and pages. After a search the answer takes their place, with "Show all sources" to go back.
- Logged in, a source name leads to its documentation site, or to the Git repository if it has none; a hit leads to its section there, or to the file. For visitors an internal source is no link.
- A visitor sees above the answer that only the public sources were searched, with a link to log in that returns to the question.
- "Not in any searched source: …" stands above the hits, not only in the raw answer. Hits are readable text with code blocks, not raw Markdown in a narrow column.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. grimoire gets no reader pages of its own: people read in MkDocs or Zensical (`docs/CONCEPT.md`). `/sources` and `/sources/<slug>` belong to the agents over HTTP. The token budget may go from the form or behind "Advanced"; the raw answer stays available for authors. The link of a hit to its section on the documentation site depends on the generator: check what `docsUrl` allows, else link to the page or site. `?q=` in the address stays. Its look must stay clearly different from context7.com (no near-black with green, no centred column with a table). Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Start shows question and sources side by side from 1024 px, and an answer appears without scrolling
- [ ] #2 Sources show only name, description, visibility and number of pages
- [ ] #3 A visitor is told that only public sources were searched and returns to the question after logging in
- [ ] #4 Source names and hits lead to the documentation or the repository, never for an internal source to a visitor
<!-- AC:END -->
