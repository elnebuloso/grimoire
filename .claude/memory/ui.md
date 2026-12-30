# UI and Storybook

## UI

- In a message of `app/messages/<locale>.json`, `{…}` is a placeholder: a literal `{ }` in the
  text becomes an input named " ". Name braces in words instead ("curly braces").

- A `ConfirmAction` inside a popover (`ActionMenu`) keeps its dialog inside the popover. The menu
  closes before the dialog opens, and `display: contents` on the closed menu keeps the dialog
  shown. That order lets the dialog give the focus back to the menu's button on its own.
- axe fails a button whose `aria-label` does not contain its visible text
  (`label-content-name-mismatch`): `buttonLabel` messages start with the visible label, e.g.
  „Password link for {email}“.
- `getByLabel('Name')` also matches the `SourcePicker` search; use
  `getByRole('textbox', { name: 'Name' })`.
- **`ConfirmDialog` with `password`** renders the field only while the dialog is open: a hidden
  required field of the form would fail the validity check that opens the dialog.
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
