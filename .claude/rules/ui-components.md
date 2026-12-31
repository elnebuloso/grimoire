---
paths:
  - "app/src/**/*.svelte"
  - "app/src/app.css"
  - "app/src/routes/**"
  - "app/messages/**"
---

# UI components

Shared UI components live in `app/src/lib/components/`, each with `<Component>.stories.svelte`
next to it.

## A reactive application

- **A desktop web application.** Pages are built and checked for a desktop browser from 1024 px
  wide, which covers a tablet in landscape too. Nothing is laid out for phones and there are no
  touch sizes; below 1024 px a page stays usable, scrolling sideways if need be.
- **JavaScript is required.** The web UI is a reactive Svelte application; nothing is built to work
  without JavaScript, and no fallback for it is kept or tested. There is no SEO requirement on
  server rendering; loads and form actions on the server stay the place for data and state.
- **No full reload after an action.** Forms use `use:enhance`: scroll position and input stay, the
  affected data refresh in place, the button shows that its action is running.
- **Success is said on the page, an error stays at the field.** `Message` says what an action did
  and names the affected item: beside the button of a form, below the title for an action on a row
  of a list. It stays until the next action or page.
- **No browser validation bubbles.** Every form is `novalidate`, so the server names an empty or
  malformed field too. A refusal shows at its field (`error={fieldError(refusal, '<name>')}`), which
  gets the focus; what concerns no field stands above the button in a `FormError`.
- **Dialogs are Svelte dialogs**, not `confirm()` and not a separate confirmation page.
- **Confirmation in three levels.** An action that can be undone and affects nobody else asks
  nothing (save, sync, pause). One that affects others or is hard to take back asks in a dialog
  that states the consequence and names the action on its button ("Revoke", never "OK"): revoking
  a key, changing a role, deleting a user, making a source public. One that destroys data or breaks
  links from outside asks for the slug to be typed: deleting a source, changing its slug.
- **Help where the fix is done.** How to fix a problem is said on the page where it is fixed; an
  overview links there instead of explaining it.
- **Every list has an empty state** that says why it is empty and, where there is one, offers the
  action that changes that.
- **URLs stay** unless there is a reason to change them: the handbook, bookmarks and mails point
  to them.
- **Exceptions only for technical or security reasons:** the pages with `csr = false` (login,
  password reset, invitation, setup, single sign-on callback) stay plain forms, because hydrating
  them would reset what was typed before it finished, and the callback must not run its load a
  second time in the browser. A new exception names its reason in the same way.

## What belongs where

`docs/DESIGN.md` says how each of these looks; this is what they are for.

- **The panel** (`Panel`) is for one entry of a list with more than a few fields or several views: a
  source is created, edited and looked at there. It has an address of its own, so the back button
  closes it, and the list beside it stays usable and shows the result. Every way out asks before
  entered changes are lost; its main action stays in view in the footer.
- **A dialog** (`Dialog`, `ConfirmDialog`) is for a few fields, such as an invitation or a new key, or
  for a question before something risky. It names the item and the consequence. Where closing it loses
  something for good, `mayClose` asks first.
- **A page** has one lead and one primary action; a page of separate forms, such as Settings, has one
  primary action per form.
- **The "…" menu** (`ActionMenu`) holds the rare and the destructive actions of a row, in the list and
  in the panel alike.
- **The bookmark says "you are here"** and nothing else: top menu, side menu, the open row. A tab, the
  paging or a button never gets one.
- **Square is what lies over or fills the page** (panel, dialog, notes); what is clicked or typed into is
  slightly rounded.
- **A number in the side menu means something is broken.** Counts of anything else stay on their page.

## When something becomes a component

- **One thing, one place.** Every function has exactly one home; a second page links there or shows a
  filtered view of the same component. Markup one route needs stays in that route and moves to
  `app/src/lib/components/` once a second route needs it.
- **No third-party component library.** Native elements (`<dialog>`, `<details>`, `popover`) and
  the project's own small components carry the UI; a library would bring a second design system
  next to the tokens.
- **The catalog is the inventory.** Before writing markup for a form field, a table or a list,
  look through `app/src/lib/components/` (or `make storybook`, `http://localhost:6006`) and extend
  what is there instead of writing a second one. No list of components is kept anywhere else; it
  would go stale with the next one.
- **Only building blocks become components:** a group of elements with a structure or behaviour of
  its own, not a single back link or empty-state sentence. Where two wholes differ, such as the
  setup and the login form, they share the field components.

## Styling

- **`docs/DESIGN.md` describes the look:** which colour, shape and type has which role and why, with
  the do's and don'ts. Read it before changing how something looks. The binding values are in
  `app/src/app.css`; a colour changes in both files in the same commit.
- **Design values only through tokens.** Colours, shadows, radii, spacing, fonts and the transition
  are custom properties in `app/src/app.css`; components and pages use `var(--…)` and contain no
  raw value of their own. A new token comes into `app/src/app.css` with a light and a dark value;
  text colours keep a contrast of at least 4.5:1 against the backgrounds they are used on.
- **`app/src/app.css` holds what every page shares:** the tokens, the fonts, the base of native
  elements (type, links, focus ring, inputs, buttons, tables, code) and the page primitives
  `.sheet` (with `.sheet-head`), `.notice`, `.table-scroll`, `.muted` and `.sr-only` (with `.sr-only-focusable`, shown once focused). Nothing else goes there.
- **Component styles live in the component's own `<style>` block**, page arrangements in the
  page's. A style a second page needs moves into a component, not into `app.css`.
- **Both schemes, always.** Check a change in light and dark; the Theme switch in the Storybook
  toolbar sets `data-theme` on `<html>` as the product does.

## Stories

- **Every component comes with stories**, which run as tests in `make test` and CI: one per state
  it can be in, the usual one, empty, and error or validation states where it has them. Each has a
  `play` function that checks what the state shows; input, toggles and form state are checked by clicking and typing as a user would.
- **Stories pass the accessibility check.** Every story runs axe (`@storybook/addon-a11y`); a
  violation fails it. Fix the component; switch a rule off only for a single story, in its
  `parameters.a11y`, with the reason next to it – never globally.
- **Storybook stays out of the product:** nothing but `*.stories.svelte` imports it.

## Texts and languages

- **No text in markup.** Every text of a component or page is a message in each
  `app/messages/<locale>.json`, used as `m.<key>()` from `#lib/paraglide/messages.js`. A new text
  gets its key in every message file; English is the base language and the fallback.
