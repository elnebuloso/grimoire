---
id: TASK-428
title: 'UI: top menu, side menu and new logo'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-30T20:47:08Z'
updated_date: '2026-12-30T22:44:19Z'
field_updated_at:
  status: '2026-12-30T22:44:19.886Z'
  assignee: '2026-12-30T22:27:22.007Z'
  content: '2026-12-30T22:44:19.886Z'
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
  - at: '2026-12-30T22:27:22Z'
    from: To Do
    status: In Progress
  - at: '2026-12-30T22:44:19Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4, 5]}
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
- [x] #1 Menus, names and numbers are as described for visitor, user and admin
- [x] #2 An error inside Management shows both menus
- [x] #3 The new logo and tab icon appear in both schemes
- [x] #4 /manage/duplicates leads to the overview
- [x] #5 The favicon of the app is the new one, as SVG and ICO, on every page including login and setup
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Message.svelte sticks to the top of the window below the title: once the top menu stays in view, its top has to clear the menu.

Done with TASK-427 already: the top menu is 64 px high and stays in view, Message and the side menu stick below it.

Unknown addresses below /manage are matched by manage/[...rest], so their error keeps both menus too. An error of the access check (a user without the role) renders without the side menu, which they may not use. /manage/duplicates answers 308 to the overview, which lists duplicates in full; TASK-436 ranks them. The handbook icon of the footer stays on the login pages only, which have no top menu. The web manifest and the larger icons of docs/brand/logo/web are not used.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Top menu Start, API keys, Management, Help and the menu with the email address; side menu as a plain list with one red number for sync errors; the bookmark marks the current place in both. New logo as Logo.svelte in the colours of the scheme shown, new tab icons in app/static linked from app.html. Browser titles name tab and source, headings use the words of the menu. Verified: make lint, all 1430 specs and stories, 29 e2e tests, and by hand as visitor, user and admin in light and dark.
<!-- SECTION:FINAL_SUMMARY:END -->
