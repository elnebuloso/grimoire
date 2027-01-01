---
version: alpha
name: grimoire
description: Night blue, designed dark first; one coral bookmark marks where you are.
colors:
  page-dark: "#0D1320"
  page-light: "#FFFFFF"
  surface-dark: "#131B2C"
  surface-light: "#EEF0F4"
  panel-dark: "#182136"
  panel-light: "#F6F7F9"
  field-dark: "#0A0F1A"
  field-light: "#FFFFFF"
  line-dark: "#27324C"
  line-light: "#D9DDE6"
  edge-dark: "#65749A"
  edge-light: "#66738F"
  ink-dark: "#E3E8F2"
  ink-light: "#1A2338"
  muted-dark: "#9FABC5"
  muted-light: "#46526B"
  button-dark: "#DCE3F0"
  button-light: "#1F2C4D"
  button-hover-dark: "#F0F3F9"
  button-hover-light: "#2E3F6B"
  on-button-dark: "#0D1320"
  on-button-light: "#F1F3F7"
  link-dark: "#A9BFF7"
  link-light: "#25448F"
  bookmark-dark: "#F5785A"
  bookmark-light: "#CF4526"
  selected-dark: "#1F2A45"
  selected-light: "#D8E0EF"
  error-dark: "#FFB3B0"
  error-light: "#8C1826"
  error-well-dark: "#551A25"
  error-well-light: "#FAE3E5"
  error-ink-dark: "#FFE4E2"
  error-ink-light: "#4F121B"
  attention-dark: "#F2D489"
  attention-light: "#5C3F00"
  attention-well-dark: "#3D3214"
  attention-well-light: "#F7EBC8"
  attention-ink-dark: "#F4E4BC"
  attention-ink-light: "#443003"
  destructive-dark: "#FF5C6C"
  destructive-light: "#A51D2B"
  on-destructive-dark: "#1A0606"
  on-destructive-light: "#FBF3F4"
  logo-book-dark: "#E3E8F2"
  logo-book-light: "#1F2C4D"
  logo-ribbon: "#F5785A"
  hover-dark: "rgb(255 255 255 / 0.07)"
  hover-light: "rgb(23 32 58 / 0.06)"
  shade-dark: "rgb(0 0 0 / 0.4)"
  shade-light: "rgb(23 32 58 / 0.12)"
  backdrop: "rgb(0 0 0 / 0.63)"
typography:
  question:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 44px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.025em
  page-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.01em
  question-field:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.5
  panel-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 21px
    fontWeight: 600
    lineHeight: 1.25
  section-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 19px
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.5
  button-primary:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.5
  small:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  hint:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: 13.5px
    fontWeight: 400
    lineHeight: 1.6
  slug:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: 12.5px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  mark: 5px
  control: 6px
  menu: 8px
  count: 999px
spacing:
  s1: 4px
  s2: 8px
  s3: 12px
  s4: 16px
  s5: 24px
  s6: 32px
  s7: 48px
  header: 64px
  side-menu: 232px
  panel: 480px
  panel-narrow: 440px
components:
  page-dark:
    backgroundColor: "{colors.page-dark}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.body}"
  page-light:
    backgroundColor: "{colors.page-light}"
    textColor: "{colors.ink-light}"
    typography: "{typography.body}"
  button-dark:
    backgroundColor: "{colors.page-dark}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 0 14px
    height: 40px
  button-light:
    backgroundColor: "{colors.page-light}"
    textColor: "{colors.ink-light}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 0 14px
    height: 40px
  button-primary-dark:
    backgroundColor: "{colors.button-dark}"
    textColor: "{colors.on-button-dark}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.control}"
    padding: 0 14px
    height: 40px
  button-primary-dark-hover:
    backgroundColor: "{colors.button-hover-dark}"
    textColor: "{colors.on-button-dark}"
  button-primary-light:
    backgroundColor: "{colors.button-light}"
    textColor: "{colors.on-button-light}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.control}"
    padding: 0 14px
    height: 40px
  button-primary-light-hover:
    backgroundColor: "{colors.button-hover-light}"
    textColor: "{colors.on-button-light}"
  button-destructive-dark:
    backgroundColor: "{colors.destructive-dark}"
    textColor: "{colors.on-destructive-dark}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.control}"
    padding: 0 14px
    height: 40px
  button-destructive-light:
    backgroundColor: "{colors.destructive-light}"
    textColor: "{colors.on-destructive-light}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.control}"
    padding: 0 14px
    height: 40px
  field-dark:
    backgroundColor: "{colors.field-dark}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: 9px 11px
    height: 42px
  field-light:
    backgroundColor: "{colors.field-light}"
    textColor: "{colors.ink-light}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: 9px 11px
    height: 42px
  checkbox-dark:
    backgroundColor: "{colors.field-dark}"
    rounded: "{rounded.mark}"
    size: 18px
  checkbox-dark-checked:
    backgroundColor: "{colors.ink-dark}"
    textColor: "{colors.field-dark}"
  checkbox-light:
    backgroundColor: "{colors.field-light}"
    rounded: "{rounded.mark}"
    size: 18px
  checkbox-light-checked:
    backgroundColor: "{colors.ink-light}"
    textColor: "{colors.field-light}"
  panel-dark:
    backgroundColor: "{colors.panel-dark}"
    textColor: "{colors.ink-dark}"
    rounded: "{rounded.none}"
    width: "{spacing.panel}"
  panel-light:
    backgroundColor: "{colors.panel-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.none}"
    width: "{spacing.panel}"
  dialog-dark:
    backgroundColor: "{colors.page-dark}"
    textColor: "{colors.ink-dark}"
    rounded: "{rounded.none}"
    padding: "{spacing.s5}"
    width: 512px
  dialog-light:
    backgroundColor: "{colors.page-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.none}"
    padding: "{spacing.s5}"
    width: 512px
  menu-dark:
    backgroundColor: "{colors.panel-dark}"
    textColor: "{colors.ink-dark}"
    rounded: "{rounded.menu}"
  menu-light:
    backgroundColor: "{colors.panel-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.menu}"
  code-block-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.code}"
    padding: "{spacing.s4}"
  code-block-light:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.ink-light}"
    typography: "{typography.code}"
    padding: "{spacing.s4}"
  row-selected-dark:
    backgroundColor: "{colors.selected-dark}"
    textColor: "{colors.ink-dark}"
  row-selected-light:
    backgroundColor: "{colors.selected-light}"
    textColor: "{colors.ink-light}"
  mark-error-dark:
    backgroundColor: "{colors.error-well-dark}"
    textColor: "{colors.error-dark}"
    rounded: "{rounded.mark}"
    padding: 0 8px
  mark-error-light:
    backgroundColor: "{colors.error-well-light}"
    textColor: "{colors.error-light}"
    rounded: "{rounded.mark}"
    padding: 0 8px
  mark-attention-dark:
    backgroundColor: "{colors.attention-well-dark}"
    textColor: "{colors.attention-dark}"
    rounded: "{rounded.mark}"
    padding: 0 8px
  mark-attention-light:
    backgroundColor: "{colors.attention-well-light}"
    textColor: "{colors.attention-light}"
    rounded: "{rounded.mark}"
    padding: 0 8px
  count-dark:
    backgroundColor: "{colors.destructive-dark}"
    textColor: "{colors.on-destructive-dark}"
    rounded: "{rounded.count}"
    padding: 0 6px
  count-light:
    backgroundColor: "{colors.destructive-light}"
    textColor: "{colors.on-destructive-light}"
    rounded: "{rounded.count}"
    padding: 0 6px
  note-dark:
    backgroundColor: "{colors.selected-dark}"
    textColor: "{colors.ink-dark}"
    padding: 12px 14px
  note-light:
    backgroundColor: "{colors.selected-light}"
    textColor: "{colors.ink-light}"
    padding: 12px 14px
  note-error-dark:
    backgroundColor: "{colors.error-well-dark}"
    textColor: "{colors.error-ink-dark}"
    padding: 12px 14px
  note-error-light:
    backgroundColor: "{colors.error-well-light}"
    textColor: "{colors.error-ink-light}"
    padding: 12px 14px
  note-attention-dark:
    backgroundColor: "{colors.attention-well-dark}"
    textColor: "{colors.attention-ink-dark}"
    padding: 12px 14px
  note-attention-light:
    backgroundColor: "{colors.attention-well-light}"
    textColor: "{colors.attention-ink-light}"
    padding: 12px 14px
---

# Design System: grimoire

## Overview

**Creative North Star: "The Coral Bookmark"**

grimoire serves documentation to agents, and its interface is a tool for the people who look after the
sources or ask a question. It is calm and dense enough for long lists: a deep night blue, flat sections
divided by lines, and one coral bookmark that says where you are.

The look is designed in the dark scheme and the light one is derived from it. Both are complete, and
every change is checked in both. The values that ship are the custom properties in `app/src/app.css`; a
colour changes there and here in the same commit. Here each has the suffix `-dark` or `-light`, there one
name holds both.

The logo, a closed book out of which a bookmark cuts the G, has its own rules in
`docs/brand/logo/guidelines.md`.

**Key Characteristics:**

- Dark first, with a complete light scheme.
- One lead per page: one thing comes first and one action is primary; the rest is quieter.
- The result appears where the action was, in view and next to the control that caused it.
- Flat sections, divided by space and a line.
- Coral only for "you are here".

## Colors

Night blue in several depths, one coral, and signal colours that appear only when something needs a
person. Every colour has a role and a value in each scheme.

### Primary

- **Button** (dark `#DCE3F0`, light `#1F2C4D`): light on dark, night blue on light. It is for actions
  only, so the primary action stands out without a colour of its own.

### Secondary

- **Link** (dark `#A9BFF7`, light `#25448F`): a lighter or deeper blue for whatever leads somewhere and
  for the focus ring. It also colours the word of a running sync and the line of a plain note.

### Tertiary

- **Bookmark** (dark `#F5785A`, light `#CF4526`): coral says "you are here": in the top menu, in the side
  menu, in the user menu and at the open source in the list. The one other place is the line under the
  focused question field. In forced colours the bookmark takes the colour of text.

### Neutral

- **Page, surface, panel, field:** the grounds. The page is the darkest blue but for the fields, which
  are cut into it. In the light scheme page and fields are white, and the edge alone sets a field
  apart. Blocks of code stand on the surface, in the panel on the page: the surface is hardly told from
  the panel.
- **Line and edge:** a line divides and may be faint; an edge outlines something that can be used and
  keeps 3:1 against its ground. Scrollbars have the edge colour and no track.
- **Ink and muted:** text, and text that steps back. "ok" is muted text, not green: what works needs no
  signal.
- **Selected:** the ground of what is picked: the open row, the current page number, the chosen option of
  a switch, a chosen source. Plain notes and the message below a title stand on it too. None of these
  gets a bookmark except the open row.
- **Hover:** a faint tint over a row, a menu entry or the three dots.
- **Shade and backdrop:** the colour of shadows, and the dimmed page behind a dialog.
- **Logo book and logo ribbon:** the symbol only. Its ribbon keeps one coral in both schemes, as the logo
  guidelines ask.

### Signals

- **Error** (dark `#FFB3B0`, light `#8C1826`): something is broken or was refused. It also colours the
  text of a button that leads to something destructive.
- **Attention** (dark `#F2D489`, light `#5C3F00`): something waits for a person but is not broken, such as
  a paused source, a duplicate, the warnings of a sync, a key that expires soon or an account with no way
  to log in.
- **Destructive** (dark `#FF5C6C`, light `#A51D2B`): the button that deletes, and the number of errors in
  the side menu.

On a well, the plain name colours the mark or heading (`error`) and the `-ink` name the running text
(`error-ink`).

### Named Rules

**The You Are Here Rule.** Coral marks the current place and nothing else, with the line under the focused
question field as the only exception.

**The Not By Colour Alone Rule.** An error always comes with "!" and a word, so nobody has to tell its red
from the coral.

**The Contrast Rule.** Text keeps at least 4.5:1 against its ground, bookmarks and edges 3:1.

## Typography

**Text Font:** IBM Plex Sans, with system-ui and sans-serif behind it
**Label/Mono Font:** IBM Plex Mono, with ui-monospace and monospace behind it

Sans is for everything people read. Mono is for technical names: slugs, paths, branches, commits, commands
and code. The font files ship with the application.

### Hierarchy

- **Question** (500, 44px, 1.1, -0.025em): the heading of Start, the only large type, its lines balanced.
- **Page title** (600, 26px, 1.25, -0.01em): the one heading of a page.
- **Question field** (400, 22px, 1.5): what is typed into it on Start.
- **Panel title** (600, 21px, 1.25): the name of the open entry.
- **Section title** (600, 19px, 1.25): a section, a dialog, a hit in an answer, the name in the top menu;
  in the panel the headings in a tab and the sections of a form.
- **Body** (400, 15px, 1.5): text. A lead and the sentence of an empty list are at most 60ch wide,
  a rendered page 72ch.
- **Label** (500, 15px, 1.5): labels, names, the entries of the top and side menu, and buttons; at 600 the
  headings below a section title. What opens from three dots or in the user menu is a list of texts at 400.
- **Primary button** (600, 15px, 1.5): the filled buttons.
- **Small** (400, 14px, 1.5): where a hit comes from and the links to the hits; at 500 the head of a
  table, a field error, the outcome of a copy and the lowest heading.
- **Hint** (400, 13px, 1.5): hints, the second line in a cell and options of a switch; at 500 or 600
  state marks, filter labels and the line that folds the rest of a block.
- **Caption** (12px): the label of a switch, the line above the address in the user menu.
- **Code** (mono, 13.5px, 1.6): blocks and multi-line fields. In a line of text code is 0.9em, in a
  single-line field and in a secret 14px, in a value beside its copy button and in a cell of paths 13px.
- **Slug** (mono, 12.5px): the slug below or behind the name of a source and in the head of its
  panel, and the original text of a sync error.

### Named Rules

**The Three Weights Rule.** 400 for text, 500 for labels and names, 600 for titles, filled buttons and the
few small words that must stand out, such as a state mark. Nothing is heavier than 600.

**The Quiet Steps Rule.** Outside Start the size steps are small; weight and the muted colour do the
ordering.

**The Tabular Rule.** Numbers in columns use tabular figures.

## Layout

A desktop application from 1024 px; nothing is laid out for phones. Below that a page stays usable,
scrolling sideways if need be.

- **The top menu** stays in view, is 64 px high and runs from edge to edge of the window.
- **The footer** runs from edge to edge too and stands at the lower edge of the window under a short page.
  It holds language and theme for everyone: the browser keeps them, not the account, so they are not in
  the user menu.
- **Management** starts at the left edge with a side menu of 232 px, a plain list without group headings.
  The content beside it uses the width up to 1720 px in all.
- **The panel** opens on the right, over the full height below the top menu, 480 px wide and 440 px in
  windows up to 1240 px. The list beside it stays usable and is not dimmed; it keeps only what fits, and
  in those narrow windows the side menu gives way.
- **The overview** has two columns: the problems lead, the totals stand beside them, 304 px wide.
- **Start** has two columns, up to 1360 px in all: the question on the left, staying in view, and the
  sources or the answer on the right. A question column higher than the window scrolls until its lower end
  is in view and stays there.
- **Other pages** are centred, up to 1248 px. Login and the other pages of getting in are one column of
  480 px; the setup, with its two ways, takes 992 px. An error page stands where the other pages do, its
  text up to 480 px wide.
- **A dialog** stands at 15% of the height of the window and grows downwards only, so its title and fields
  keep their place while it is filled in.
- **A page that is one list** has one heading, its title, with the primary button in the same row, then
  the lead, the search with its filters, the line with the hits and the table. Only a page with several
  sections has headings below it. What explains the entries of the whole list stands once between the
  lead and the search, always open, and does not change with the filters.
- **Long lists have pages**, with the range, previous, numbers and next.

Distances come from the scale `s1` to `s7` (4, 8, 12, 16, 24, 32, 48 px). Sections are set apart by space
and a line, not by boxes.

## Elevation & Depth

The page is flat: no raised cards, no glossy edges, no pressed-in shadows. Only what lies over the page
has depth.

- **The panel** is a little lighter than the page in dark and a hair darker in light, with a line and a
  soft shadow on its left edge, because the list beside it stays bright.
- **A dialog** has the colour of the page and an edge; the dimmed page sets it apart, not a shadow.
- **A menu** has the colour of the panel, an edge and a soft shadow. So has a popover, which may hold
  fields.

### Shadow Vocabulary

- **Lift** (`0 12px 30px` in the shade colour): menus and popovers.
- **Panel edge** (`-18px 0 40px` in the shade colour): the left edge of the panel.

### Named Rules

**The Flat Page Rule.** Only what lies over the page casts a shadow.

## Shapes

Large surfaces are square, small controls slightly rounded.

- **Square:** panel, dialog, notes and code blocks.
- **6 px:** buttons, fields, switches and chosen sources.
- **5 px:** state marks, menu entries, checkboxes and the options of a switch.
- **8 px:** menus and popovers.
- **Fully round:** only the number in the side menu and radios.
- **The question field on Start** has no box, only a line below it, 2 px and on focus 3 px.
- **The bookmark** is a ribbon with a notch. It hangs from the top edge in the top menu, 13 by 17 px, and
  lies on its side, coming from the left edge, in the side menu and in a list, 24 by 14 px,
  and in the user menu, 12 by 14 px.

### Named Rules

**The Square Rule.** What lies over or fills the page is square; what is clicked or typed into is slightly
rounded.

## Components

Flat and quiet: controls show what can be used by an edge, and change only their colour when touched.

### Buttons

- **Primary:** filled, one per page, panel or dialog; a page of separate forms has one per form.
- **Others:** an edge and no fill; the edge turns to ink on hover.
- **Leading to something destructive:** the text in the error colour, in a menu or a list. In the line
  with the hits it has no edge until hovered, so it does not look like the button that copies. Red also
  marks what people cannot undo themselves, such as giving up their own admin role.
- **Destructive:** filled red, only in the dialog that confirms. It does not change on hover.
- **Size:** at least 40 px high with 14 px at the sides. Three dots, close, paging, "Clear
  filters", a chosen filter, the × of a chosen source and the button of the user menu are at least 34 px,
  the entries of a menu 36 px.
- **Disabled:** no fill, a dashed edge and muted text. A button that must keep the focus is
  `aria-disabled` instead and looks the same.
- **An action not available outside a menu** keeps its place as such a button, with its reason in small
  muted text below it, such as removing the only way to log in.
- **What is on or off for the whole instance** is one button that acts at once, without a field to save. It
  names what it does, such as "Pause all syncs" or "Resume all syncs". A line below it says the state in
  both cases, so the button keeps its place: muted text while on, an attention note while off.
- **Running:** a spinner before the label, and no second click: a form is sent once, also on the pages that
  are not hydrated. The button keeps its fill and edge, so it
  does not look disabled, and its width: the spinner takes its room from the padding.
- **On a warning or an error note:** text and edge take the ink of the note, since the usual edge is too
  faint there.
- **Focus:** a ring of 2 px in the link colour, 2 px away.

### Fields

- **Style:** the label above, 4 px (`s1`) away, the field cut into the page with an edge, a hint in
  small muted text below.
- **Hover and focus:** the edge turns muted, then the link colour, with the focus ring; selects too. The one
  exception is the question field on Start, whose line grows from 2 to 3 px instead.
- **Error:** an error edge of 2 px around the refused field or box alone, and the message right below it.
  The hint stays, below the message. Edge and message leave the field with its first change, as in the
  forms of a source, an API key, an invitation, the account and the export, in a dialog that confirms and on
  the pages of getting in.
- **What a form lacks** is refused all at once, each at its field, as in the setup, in the export and when
  changing the password. The current password is checked only once nothing is missing.
- **What a page does not keep** after a refusal is said only where it is easily overlooked, such as a chosen
  file, in a hint at its field that also names what was entered beside it: "Choose the file and enter the
  passphrase again: the page keeps neither." An empty password field needs no word. What was accepted and is
  hard to get again, such as the setup token, stays filled in.
- **A stored value that cannot be read,** such as an access token, is said in the label and in an error text
  below the field, without the error edge: nothing was refused, and an error would take the focus from who
  opens the form. It goes once the value is replaced or removed.
- **Read-only:** no fill, a dashed edge and muted text.
- **Search:** only the search field of a list carries its name inside, and not where a labelled select
  stands beside it.
- **A change that breaks references elsewhere,** such as the IDs agents have stored, is said at its field:
  an attention note below the hint, as soon as the value differs from the saved one and only until it is
  the same again. It does not keep anyone from saving.
- **A choice that takes something from others,** such as a source that becomes internal, says so in the same
  way below the choice, with the number of API keys that lose access. It needs no dialog, since it can be
  undone.
- **Required:** a star behind the label in the long form of a source.
- **The own password,** asked for before something risky, has a field where the account has one. Where it
  has none, an attention note stands in place of the field, with a link to where to set one, and the
  button stays disabled.
- **A refused current password** offers the way to a new one where the instance sends mail, on the account
  page and in the export: "Forgot it?" stands below the field, also while too many wrong ones block it, and
  stays while the password is typed again. On the account page a button mails the link; elsewhere a link
  leads there in a new tab, so the form keeps what it holds.
- **A new password or passphrase** is hidden as it is typed, with an eye within the edge of the field that
  shows it and hides it again. Sending the form hides it too. The focus ring of the eye lies inside the
  field. Without JavaScript the eye is left out.
- **A passphrase** is a text field that only looks masked, not a password field: browsers would offer to
  save it as the password of the account.
- **Checkbox and radio:** 18 px, the label after them. They are drawn: the ground and edge of a field, when
  ticked filled with ink, the mark in the field colour. In forced colours the native ones stay.
- **Choosing sources:** a search with at most eight matches below it, each with a checkbox. The chosen ones
  are gathered below the matches, on the selected ground with a × each, so the search keeps its place.
  Where eight or fewer can be chosen, the checkboxes alone say it. A source without pages has "no pages
  yet" behind its slug and can be chosen all the same.

### Search and filters

- **The search** finds the entries that hold every word typed, in any order and case.
- **The controls of its row** are all 42 px high.
- **One filter** is a labelled select beside the search.
- **What needs looking after** is found by a filter "Status", such as the keys that are expired, expiring
  soon or unused. An entry is listed under each that fits it.
- **Several filters** open from one button beside the search, in one row at every width. It counts those
  set, such as "Filter (2)". Its popover holds a labelled select for each; a choice applies at once, and
  the popover closes with Escape, a click beside it or when the focus leaves it.
- **The line with the hits** stands between the filters and the table and says how many entries there are,
  or which of them the page shows. After it come the filters set, in words such as "Status: Error", and
  "Clear filters", which empties the search too. A single select shows its choice itself, with "Clear
  filters" beside it, unless the chip of a link from another page is set.
- The line stands with nothing set too, so the table keeps its place. A list with a search alone leaves
  it out where the paging or the empty list says the same, and has "Clear filters" in the row of the
  search, which makes room for it.
- **What can be done with all that is listed** stands in the same line, on all pages of the list, and is
  gone when nothing is listed. Copying comes first, with the number of entries in its label and room
  beside it for its outcome. Removing stands at the far end, and only while a filter is set. What concerns
  one group stands at the far end of its head.
- **A filter set by a link in the page** shows where it was chosen, as a chip on the selected ground with
  an ×. "Clear filters" clears it too. The focus goes to the chip, and to the search once it is cleared.
- **A filter set by a link from another page,** such as the keys of one user, lists exactly what the link
  means. Its chip stands with "Clear filters" in the line with the hits, also where a single select stands
  beside the search, so the table keeps its place. Its name stands before it in muted text. Where room is
  short, the value in the chip is cut before the names of the other filters; the whole value is its
  tooltip.
- **With nothing found** the count is hidden, since the sentence in place of the table says it. It is still
  read aloud.
- A list may leave out its search, and a single filter with it, while everything fits on one page. Once
  offered, they stay.

### Question and answer

- **The question field** shows its focus by its line, 3 px in coral, in place of the ring. While the
  question is refused the line has the error colour, focused or not, until the first letter typed. In forced
  colours the focused field has an outline of 2 px.
- **Below the field** stand what is searched, such as "Searches 3 public sources", and "Search".
- **A running question** shows on its button; what is in view stays. A changed question can be asked
  meanwhile and takes its place.
- **Whose answer is in view** is said below the button when a question takes long or fails: "The answer
  shown is still the one to …". The failure itself stands there too, above that note, with "!" in the
  error colour. Neither moves the field or the button.
- **The answer** takes the place of the sources, with a link back to them. Its heading says how many hits it
  has, such as "Answer: 3 hits", or "Nothing found"; it is "Answer" alone where hits exist but none fits.
- **An answer with three or more hits** begins with a link to each, which names the source where there are
  several. The heading of the hit takes the focus and stands below the top menu. The address keeps the hit,
  so it can be passed on and the back button works.
- **Notes above the hits** say what limits the answer: that only public sources were searched, with the way
  to log in, and which words of a long question were left out. An attention note names the words no source
  contains and what was searched instead.
- **Hits that did not fit** are listed below the others, each a link with its source.
- **A wide table in an answer** scrolls sideways by itself, by keyboard too, before its words break.
- **A visitor** gets a lead 16 px below the heading of Start that says what is searched; who is logged in
  does not.

### Secrets and commands

- **A secret shown once,** a link to pass on included, stands on the ground of a field with an edge, in
  mono, beside its copy button. One click selects it whole.
- **In a dialog** copying it is the main action. **On a page** its copy button has no fill, since the page
  has its primary action already, and "Done" stands beside it. There it stays through search, filters and
  paging until it is dismissed.
- **One not copied yet** is not lost without a question: closing, "Done" and leaving the page ask first, and
  the way back is named, such as "Back to the key". Copying by hand counts too.
- **A long list** is fetched only when its copy button is clicked. When copying fails, the message links to
  the list, to be copied by hand.
- **The outcome of a copy** stands 12 px beside its button: "Copied." in muted text, a failure in the error
  colour with "!" and what to do instead. Below a secret, and below a single value to copy, it has a line
  of its own that always stands there, so nothing moves.
- **Where the browser offers no clipboard** the copy button is left out; the value can be selected by hand.
- **The block that connects an agent** says what to run and how to see that it worked, then shows the
  command as a block of code with its copy button below. What only some need, such as the address and
  header for other clients, is folded below a small muted line.
- **A command with a placeholder** says above it what goes in its place.

### Navigation

- **Top menu:** muted names at weight 500; the current one in ink, with the bookmark hanging above it. A
  page outside every area, such as one that does not exist, has no bookmark.
  "Log in" has an edge and no fill, so "Search" is the one filled button a visitor sees on Start.
- **Side menu:** the same names in a list, 39 px each, the bookmark lying to the left of the current one.
- **The number in the side menu** counts errors only and disappears when there are none. It is a link of
  its own beside "Sources", as high as the entry, and leads to the sources with a sync error.
- **Tabs** stand below the title. The current one has ink text and an ink line, not a bookmark; the others
  have no line.
- **User menu:** the address, the account and the way out. While the account page is open, its entry has
  weight 500 and the bookmark beside it, in the edge of the menu.
- **Switches** for language and theme: options on a surface ground, the chosen one on the selected ground. In
  forced colours, which drop that ground, the chosen one takes the system's highlight.

### Getting in

Login, a new password, an invitation and the setup work without JavaScript: each answer is a new page.

- **The outcome of a step** is a note that takes the focus on arrival, since a new page announces nothing by
  itself. It stands below the title, or above the button of the form it refuses, one per page. It has no
  focus ring: reading starts there, nothing is used.
- **A cancel** at an identity provider is no error: a plain note here, "Login cancelled.", and a plain
  message on the account page, "Cancelled. Nothing was linked."
- **Without an outcome** the first field to fill in has the focus where the page has one form. It does not
  where a note above must be read first, such as that somebody else is logged in.
- **A refused login** marks both fields and never says which was wrong. A blocked one marks none, since
  nothing in them is wrong.
- **A refusal by an identity provider** begins with its name and says what to do instead.
- **A link that no longer works** says why it may not and what is left to do, with one primary action. That
  differs for a visitor, for who is logged in, and where the instance sends no mail and only an admin can
  give a new link.
- **What these pages must not tell:** whether an address has an account, so a sent link is announced with
  "If … has an account". The page that sets a password by a mailed link names no address, before or after.

### Error pages

- **The title** is short and has no full stop, such as "Page not found" or "Access denied". It names what is
  gone where that is known: "This source no longer exists".
- **Below it** stands what leads on: a link to the start page, to the list the missing thing was in, or to
  what the reader may open instead.
- **An unexpected error** shows neither its message nor its status, as either can name internals.

### Links

- Links are underlined, faintly until hovered.
- Names that open an entry in the list of sources are not; they are underlined on hover. Source names on
  Start lead to other sites and look like any link.
- A link that opens a new tab says so in its text, such as "Connecting agents (new tab)". Links
  beside a form that holds a secret, such as the export, open one, since what is typed would be gone with
  the page.
- The German label of a link into the handbook says that it is in English: "Agents verbinden (englisch)".
  The one exception is "Hilfe" in the top menu.
- **A link that means one field** opens the section the field is in and puts the focus on it. One that means
  an entry to change opens its form.
- **The next step fits the reader:** a link where they can take it themselves, such as on a key of their
  own, else the name of who can.
- A total that leads to its page is a link over its whole cell, since a figure alone is hard to hit.

### Tables

- Muted headings, a line under each row, no stripes and no frame.
- A heading may explain its column in small muted text below it.
- Counts and dates whose highest or latest is asked for sort descending on the first click. The arrow
  stays with the last word of a heading that wraps.
- Numbers are written in the reader's locale.
- The head and the rows keep their place when a filter changes, and the column that explains has a width of
  its own, so long texts beside it do not crush it. Where the rows differ much, every column has one, so
  none moves with the rows a search, a filter or the sort shows.
- A table is a tab stop only while it scrolls.
- Rows that belong together stand under a head of their own, across all columns. Heads that tell two kinds
  apart, such as invitations and accounts, stand only while both exist, whatever the filters show.
- In the list of sources the whole row opens the entry; the menu of the row stays a target of its own.
- The row under the pointer is tinted; the open one has the selected ground and the bookmark.
- Rows are equally high with and without their menu.
- In the list of sources every source takes one line. Its name has the room the other columns leave and
  ends in an ellipsis where that is too little; the whole name is its tooltip.
- The status column there has a fixed width, 200 px and from 1440 px on 280 px, so no column moves when a
  sync starts, counts or ends. What does not fit is left out whole: the number of warnings first, the
  state never.
- In windows up to 1240 px the list of sources leaves out the last check. Beside the panel it keeps name
  and status only.
- **A second line in a cell** is small and muted, such as "created Oct 30, 2026" below "never used".
- **A long text in a cell,** such as a question, is cut after four lines; the whole text is its tooltip.
- **A cell that explains** has the reason in ink and notes on it small and muted. Several results stand in
  one cell, at most three, the rest folded.
- **A date in a cell** does not wrap. Only in windows up to 1240 px may its time go below it, never parted
  from its AM or PM. In a column of the last weeks it has no year, and the heading names the time zone.
  What the date means stands below it at weight 500, without a well: "! expired" in the error colour,
  "expires soon" in the attention colour.
- **A date within a sentence in a cell** has the month by name and breaks only before its time, never
  within the date or the time.
- **What no longer holds,** such as a role an invitation no longer gives, is struck through in muted text.
  The next cell says so in words, with the reason and what to do.
- **What is no longer configured,** such as a former identity provider, keeps its entry, so it can be
  removed: by its host, with the whole address as its tooltip and "(former identity provider)" in muted
  text.
- **A disclosure in a cell** has the weight and height of the cells beside it.
- **The menu of a row** opens from three dots without a frame; hovering gives them a ground. It holds every
  action on the row, also those that remove only a part of it, such as one login of a user. The frequent
  ones come first, such as "Sync now" and "Pause", the destructive ones last. The menu of an open source
  leaves out what has a button in its panel.
- **An open menu** keeps its entries as they were when it opened, so none changes under the pointer. The
  second click of a double click does nothing: it would fall on what lies under the menu.
- **An action not available** stays in the menu, muted and without an edge, with its reason in small muted
  text below it. A click on either leaves the menu open.
- **Every menu and popover** opens below its button, or above it where there is room only there. It closes
  when the focus leaves it.
- **When a row is removed,** or an action makes a filter drop it, the focus goes to the menu of the next
  row that has one, past the heads of groups, else of the one before, else to the title of the page. In a
  list without such menus it goes to the button of the next entry, else of the one before, else to the
  heading of the section.

### State marks and notes

- **State marks:** "! Error" and "Paused" stand on their well, "ok" is plain muted text.
- **What else needs attention in a source** stands beside its state and in place of "ok": "Duplicate" or
  "Overlap", then the number of warnings, in the attention colour without a well. A duplicate comes
  before an overlap. The list and the "Status" tab show these marks beside every state, the head of the
  panel only in place of "ok", so the tabs keep their place.
- **Where a list shows what the last sync found,** its time stands with the source. "! Error" or "Paused"
  beside it leads to the source, and a sentence says that what is listed stays until a sync succeeds.
- **A running sync** says how far it is: in percent in the list of sources, in its panel in pages, such as
  "syncing, 40 of 120". The overview says only how many run or wait.
- **Notes:** running text on a well with a line of 4 px on the left, for an error or something that needs
  attention, or on the selected ground for something under way. An error note begins with "!" and
  may end in links to where it is fixed, such as the sources whose token cannot be read.
- **A warning before saving a source** stands in the form as an attention note, with a checkbox below it
  that names the consequence, such as "Save anyway, although no page is left". Nothing is saved until the
  box is ticked or the cause is gone; saving again without either puts an error at the box.

### Problems and totals

- **The line below the title** of the overview says how many syncs run or wait, else when the last check
  was. It is one link whose text changes, so nothing below it moves.
- **Sync errors** come first, everything else follows under "Housekeeping". Without an error the section
  says so, and it claims nothing about sources not synced yet.
- **A heading names the unit it counts,** such as "Sync errors in 2 sources" or "Duplicates and overlaps:
  1 pair". Five entries stand below it, and a link leads to all.
- **An entry** has a line of 3 px on the left, name and slug in one line and its statement below. The slug
  wraps below the name only where both do not fit.
- **An error** has that line in the error colour and "!" before what it means. Then come what agents get
  and since when the sync fails, the fix in muted text, and a button that leads to it.
- **Warnings** are quoted, at most three per source; a link leads to the rest.

### Pages that keep up

- The overview, the list of sources and its panel keep themselves current while they are in view. The end
  of a sync shows together with its outcome.
- When the server does not answer, an error message below the title of the page says since when, and that
  what is shown may be out of date. It goes once the server answers.
- A refresh keeps the focus and what was entered. Where the focused control is gone, the title of the
  panel or the page takes the focus.

### Panel and dialog

- **Panel:** a source is created and edited here. Its main action stays in view at the foot.
- **The head of the panel** holds the title with the menu and the close button, the facts and the tabs.
  Without tabs a line closes the head.
- **The facts of a source** take one line, so the tabs keep their place. A long slug ends in an ellipsis,
  the whole slug is its tooltip, and the link to the documentation gives way during a sync.
- **The tabs of a source** are "Status", "Edit", "Pages" and "History". A source opens on "Status", one
  whose last sync failed on "Edit", where the error is corrected.
- **The buttons for the syncs of a source** stand at the top of "Status". "Sync now" comes first and keeps
  its place during a sync; "Cancel sync" then stands at the far end, in place of "Pause" or "Resume". On
  "Edit" the notice of a failed sync has a "Sync now" of its own.
- **The message of an action on a source** stands below these buttons on "Status", on the other tabs below
  the tabs.
- **Dialog:** for a few fields or for confirming something risky. It names the item and the consequence;
  for several items their number, the filters that chose them and that all pages are meant.
- **The consequence** begins with one paragraph that says what matters most. What else follows stands below
  it, several things as a list: what ends, what stays and what is left to do elsewhere. Revoking a key
  begins with the access that is lost; whose key it is and how much it was used follow.
- **The way back** is "Cancel", or is named where that could mean something else, such as "Back to the
  link".
- **An entry is renamed** in the form that changes the rest of it, not by an action of its own. In a dialog
  the name comes first.
- **Typing to confirm** is for what takes more from agents than the item it names: deleting a source or a
  user who has API keys, changing a slug. A slug must be typed exactly; in an address neither case nor
  spaces around it count.
- **The buttons of a dialog** stay in view at its foot while the content scrolls behind them. When its
  content is replaced, the dialog starts at its top.
- **A dialog whose request may have created something** waits for the answer: "Cancel", Escape and a click
  beside it do not close it meanwhile. When no answer comes, it says that the thing may exist and where to
  look. One that shows a key not copied yet asks before it closes.
- **A dialog that confirms** waits for the answer too, as closed it would seem cancelled. After 20 s it can
  be closed again, and a refusal that comes later is said on the page. Where the item is gone meanwhile,
  the dialog closes, the page is refreshed and its message says so.

### Icons

- Few, from Lucide, 18 px in the colour of the text, the × of a chip 16 px. The GitHub mark in the footer
  is the only brand icon.

### Motion

- Motion explains where something came from and is otherwise absent.
- The panel slides in from the right once (220ms, ease-out); changing its tab or the source in it does not
  move it again.
- Hover and focus change colour only (180ms).
- Nothing loops except the spinner of a running action.
- `prefers-reduced-motion` turns movement off; only the spinner goes on, at a third of its speed.

### Voice and texts

- **Tone:** plain, short and exact. No marketing, no jokes, no exclamation marks; the "!" belongs to
  errors.
- **Capitalization:** sentence case everywhere.
- **Terminology:** one word, one meaning. The name in the menu is the heading of the page and the word in
  every text.
- **Actions:** a button names what it does, such as "Create a key" or "Revoke", never "OK".
- **Success** is a text on the page near what was clicked, such as "Saved" beside the button; for an action
  on a row it stands below the title, for one on an open source in its panel. It stays until the next
  action or page. Where the result may be out of view, also because the change took the entry out of the
  list, the message ends with a link to it, such as "Show it in the list".
- **What goes on after the click,** such as a sync started from the menu of a row, says there how it ended,
  in place of the message that it started, also where a filter dropped the row meanwhile.
- **A message below the title** stays in view while the page scrolls, directly below the top menu, in the
  panel directly below its head.
- **Errors** say what failed and what to do about it, at the field they belong to.
- **A form sent after the session ended** is never a success: the login says that nothing was changed and
  leads back to the page. A page that keeps the user for what is not saved says it itself.
- **The next runs of a schedule** follow each other in one text. A day is named once, at its first run, and
  a line breaks only between runs, never within one.
- **Empty lists** say why they are empty and offer the action that changes it. Where it fills an empty
  page, it is the primary button, below the sentence. On the first login that sentence is the welcome.
- **A search without a hit** names what was searched and whether filters limit it, and offers the next step
  where there is one, such as "Invite name@example.com" for an address nobody has.
- **What was not done is said too:** sources not searched, pages left out, access wider than chosen.
- **Languages:** every text exists in English and German.

## Do's and Don'ts

### Do:

- **Do** design in dark first, then check light.
- **Do** give every error "!" and a word besides its colour.
- **Do** take every value from a token.
- **Do** keep one primary action per page, panel, dialog or separate form.
- **Do** show the result where the action was.

### Don't:

- **Don't** use coral for a button, a link, a tab, the paging or decoration.
- **Don't** confirm success with a toast.
- **Don't** combine violet with gold or use beige backgrounds.
- **Don't** move towards near-black with green or a centred column with a table: that is context7.com.
- **Don't** lay a page out as an open book.
