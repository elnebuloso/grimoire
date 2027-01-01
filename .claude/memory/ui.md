# UI and Storybook

## UI

- In a message of `app/messages/<locale>.json`, `{…}` is a placeholder: a literal `{ }` in the
  text becomes an input named " ". Name braces in words instead ("curly braces").

- A `ConfirmAction` inside a popover (`ActionMenu`) keeps its dialog inside the popover. The menu
  closes before the dialog opens, and `display: contents` on the closed menu keeps the dialog
  shown. That order lets the dialog give the focus back to the menu's button on its own.
- The list of sources is in `routes/manage/sources/+layout.svelte`; the open source is the page in it,
  shown by `Panel`. Links to a source go through `sourceAddress(page.url, …)`, or the list behind the
  panel loses its filter and page.
- Storybook's `beforeNavigate` does nothing: what `Panel` asks on the back button or a link is
  covered in `manage.e2e.ts` only.
- axe fails a button whose `aria-label` does not contain its visible text
  (`label-content-name-mismatch`): `buttonLabel` messages start with the visible label, e.g.
  „Password link for {email}“.
- `getByLabel('Name')` also matches the `SourcePicker` search; use
  `getByRole('textbox', { name: 'Name' })`.
- **`ConfirmDialog` with `password`** renders the field only while the dialog is open: a hidden
  required field of the form would fail the validity check that opens the dialog.
- **Paraglide in the browser takes the language from `<html lang>`** (`app/src/hooks.client.ts`). Its own
  `getLocale` decides again and stores the result in `PARAGLIDE_LOCALE` on the first visit, as if it had
  been picked. On the server it asks custom strategies before the cookie, whatever `strategy` says.
- **A new language is data, not code:** `app/messages/<locale>.json` with every key, and the locale
  in `locales` of `app/project.inlang/settings.json`. The switch in the header lists it on its own.

## Storybook

- A native `popover` opened through `popovertarget` gives its button no `aria-expanded` attribute
  to assert, and `userEvent.keyboard('{Escape}')` does not close it: check closing and focus in the
  real browser instead.
- Storybook's `$app/forms` `enhance` never runs the submit function; it dispatches
  `storybook:enhance` on `window` with the submit event, and its `goto` dispatches `storybook:goto`
  with goto's arguments. A story listens to these to see what a form posts or a table navigates to.
- `play` cannot use Storybook's deferred `mount` through the Svelte CSF wrapper
  (`MountMustBeDestructuredError`): stub timers after mount instead.
