---
id: TASK-428
title: 'UI: top menu, side menu and new logo'
status: To Do
assignee: []
created_date: '2026-12-30T20:47:08Z'
updated_date: '2026-12-30T22:26:56Z'
field_updated_at:
  content: '2026-12-30T22:26:56.991Z'
labels:
  - admin
milestone: Night blue UI
dependencies:
  - TASK-424
priority: high
type: enhancement
ordinal: 490000
workflow_history:
  - at: '2026-12-30T20:47:10Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
### What this is
`AppShell`, `AreaSwitch`, `UserMenu`, `AuthLayout`, `app/src/routes/manage/+layout.svelte` and `app/src/routes/account/+layout.svelte` frame every page.

### Problem
"Account" opens the API keys while the page headed "Account" is its second tab. Numbers in the side menu count errors, links and invitations alike. "Duplicate sources" fills a menu item for something rare. An error inside Management removes the side menu and with it the way back.

### What to build
- Top menu: Start, API keys, Management (admins), then Help and the menu with the email address: account (password, sign-on), language, theme, log out. The account tabs go.
- Side menu, a plain list without group headings: Overview, Sources, Dead links, Queries without results, Users, All API keys, Settings.
- The bookmark of the logo marks the current item: hanging from the top edge above the area, lying beside the item in the side menu.
- A number only when something is broken (sync errors), in red. None for dead links, duplicates and invitations.
- `/manage/duplicates` redirects to the overview.
- An error page inside Management keeps both menus (`manage/+error.svelte`).
- Logo and tab icon from `docs/brand/logo/`: the symbol for the scheme shown, `web/favicon.svg` as tab icon with `favicon.ico` for browsers that take no SVG, and `apple-touch-icon.png`. The old `app/src/lib/assets/favicon.svg` is also the logo in `AppShell` and `AuthLayout`: replace both uses.
- Browser titles name tab and source ("Pages · Platform docs"); heading, menu and browser title use the same word.

### Notes for the implementer
The clickable draft `docs/ux/entwurf/index.html` shows it (ignored by git, on the owner's machine only, serve it with `python3 -m http.server 5190 --bind 127.0.0.1 --directory docs/ux/entwurf`). It is throwaway HTML with German texts: take over look and behaviour, not code. Addresses stay: `/account/api-keys`, `/account`. The logo needs its light and dark version by `data-theme`, not only by `prefers-color-scheme`. "Help" leads to the handbook. Commit type `feat` or `fix` as it fits; nothing is pushed until the whole milestone is done, the owner releases it together. Adapt `app/src/routes/manage/manage.e2e.ts` with this task, not later.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Menus, names and numbers are as described for visitor, user and admin
- [ ] #2 An error inside Management shows both menus
- [ ] #3 The new logo and tab icon appear in both schemes
- [ ] #4 /manage/duplicates leads to the overview
- [ ] #5 The favicon of the app is the new one, as SVG and ICO, on every page including login and setup
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Message.svelte sticks to the top of the window below the title: once the top menu stays in view, its top has to clear the menu.

Done with TASK-427 already: the top menu is 64 px high and stays in view, Message and the side menu stick below it.
<!-- SECTION:NOTES:END -->
