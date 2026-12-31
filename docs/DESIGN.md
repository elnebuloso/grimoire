---
version: alpha
name: grimoire
description: Night blue, designed dark first; one coral bookmark marks where you are.
colors:
  primary: "{colors.light.button}"
  dark:
    page: "#0D1320"
    surface: "#131B2C"
    panel: "#182136"
    field: "#0A0F1A"
    line: "#27324C"
    edge: "#65749A"
    ink: "#E3E8F2"
    muted: "#9FABC5"
    button: "#DCE3F0"
    button-hover: "#F0F3F9"
    on-button: "#0D1320"
    link: "#A9BFF7"
    bookmark: "#F5785A"
    selected: "#1F2A45"
    error: "#FFB3B0"
    error-well: "#551A25"
    error-ink: "#FFE4E2"
    attention: "#F2D489"
    attention-well: "#3D3214"
    attention-ink: "#F4E4BC"
    destructive: "#FF5C6C"
    on-destructive: "#1A0606"
    logo-book: "#E3E8F2"
    logo-ribbon: "#F5785A"
  light:
    page: "#DCE1EA"
    surface: "#E8ECF2"
    panel: "#E8ECF2"
    field: "#F1F3F7"
    line: "#BCC5D5"
    edge: "#66738F"
    ink: "#1A2338"
    muted: "#46526B"
    button: "#1F2C4D"
    button-hover: "#2E3F6B"
    on-button: "#F1F3F7"
    link: "#25448F"
    bookmark: "#CF4526"
    selected: "#C9D3E6"
    error: "#8C1826"
    error-well: "#F0CDD1"
    error-ink: "#4F121B"
    attention: "#5C3F00"
    attention-well: "#EBDBAE"
    attention-ink: "#443003"
    destructive: "#A51D2B"
    on-destructive: "#FBF3F4"
    logo-book: "#1F2C4D"
    logo-ribbon: "#F5785A"
typography:
  question:
    fontFamily: IBM Plex Sans
    fontSize: 44px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.025em
  page-title:
    fontFamily: IBM Plex Sans
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.01em
  panel-title:
    fontFamily: IBM Plex Sans
    fontSize: 21px
    fontWeight: 600
    lineHeight: 1.3
  section-title:
    fontFamily: IBM Plex Sans
    fontSize: 19px
    fontWeight: 600
    lineHeight: 1.3
  question-field:
    fontFamily: IBM Plex Sans
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: IBM Plex Sans
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: IBM Plex Sans
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.5
  button-primary:
    fontFamily: IBM Plex Sans
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.5
  small:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: IBM Plex Mono
    fontSize: 13.5px
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: 0px
  mark: 5px
  control: 6px
  menu: 8px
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
motion:
  state-change:
    duration: 180ms
    timingFunction: cubic-bezier(0.2, 0.7, 0.3, 1)
  panel-enter:
    duration: 220ms
    timingFunction: ease-out
components:
  page-dark:
    backgroundColor: "{colors.dark.page}"
    textColor: "{colors.dark.ink}"
    typography: "{typography.body}"
  page-light:
    backgroundColor: "{colors.light.page}"
    textColor: "{colors.light.ink}"
    typography: "{typography.body}"
  button-dark:
    backgroundColor: "{colors.dark.page}"
    textColor: "{colors.dark.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 8px 14px
  button-light:
    backgroundColor: "{colors.light.page}"
    textColor: "{colors.light.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 8px 14px
  button-primary-dark:
    backgroundColor: "{colors.dark.button}"
    textColor: "{colors.dark.on-button}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.control}"
    padding: 8px 14px
  button-primary-dark-hover:
    backgroundColor: "{colors.dark.button-hover}"
    textColor: "{colors.dark.on-button}"
  button-primary-light:
    backgroundColor: "{colors.light.button}"
    textColor: "{colors.light.on-button}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.control}"
    padding: 8px 14px
  button-primary-light-hover:
    backgroundColor: "{colors.light.button-hover}"
    textColor: "{colors.light.on-button}"
  button-destructive-dark:
    backgroundColor: "{colors.dark.destructive}"
    textColor: "{colors.dark.on-destructive}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.control}"
    padding: 8px 14px
  button-destructive-light:
    backgroundColor: "{colors.light.destructive}"
    textColor: "{colors.light.on-destructive}"
    typography: "{typography.button-primary}"
    rounded: "{rounded.control}"
    padding: 8px 14px
  field-dark:
    backgroundColor: "{colors.dark.field}"
    textColor: "{colors.dark.ink}"
    rounded: "{rounded.control}"
    padding: 9px 11px
  field-light:
    backgroundColor: "{colors.light.field}"
    textColor: "{colors.light.ink}"
    rounded: "{rounded.control}"
    padding: 9px 11px
  panel-dark:
    backgroundColor: "{colors.dark.panel}"
    textColor: "{colors.dark.ink}"
    rounded: "{rounded.none}"
    width: "{spacing.panel}"
  panel-light:
    backgroundColor: "{colors.light.panel}"
    textColor: "{colors.light.ink}"
    rounded: "{rounded.none}"
    width: "{spacing.panel}"
  dialog-dark:
    backgroundColor: "{colors.dark.page}"
    textColor: "{colors.dark.ink}"
    rounded: "{rounded.none}"
    padding: "{spacing.s5}"
  dialog-light:
    backgroundColor: "{colors.light.page}"
    textColor: "{colors.light.ink}"
    rounded: "{rounded.none}"
    padding: "{spacing.s5}"
  menu-dark:
    backgroundColor: "{colors.dark.panel}"
    textColor: "{colors.dark.ink}"
    rounded: "{rounded.menu}"
  menu-light:
    backgroundColor: "{colors.light.panel}"
    textColor: "{colors.light.ink}"
    rounded: "{rounded.menu}"
  code-block-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.ink}"
    typography: "{typography.code}"
  code-block-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.ink}"
    typography: "{typography.code}"
  row-selected-dark:
    backgroundColor: "{colors.dark.selected}"
    textColor: "{colors.dark.ink}"
  row-selected-light:
    backgroundColor: "{colors.light.selected}"
    textColor: "{colors.light.ink}"
  mark-error-dark:
    backgroundColor: "{colors.dark.error-well}"
    textColor: "{colors.dark.error}"
    rounded: "{rounded.mark}"
  mark-error-light:
    backgroundColor: "{colors.light.error-well}"
    textColor: "{colors.light.error}"
    rounded: "{rounded.mark}"
  mark-attention-dark:
    backgroundColor: "{colors.dark.attention-well}"
    textColor: "{colors.dark.attention}"
    rounded: "{rounded.mark}"
  mark-attention-light:
    backgroundColor: "{colors.light.attention-well}"
    textColor: "{colors.light.attention}"
    rounded: "{rounded.mark}"
  note-error-dark:
    backgroundColor: "{colors.dark.error-well}"
    textColor: "{colors.dark.error-ink}"
    padding: 12px 14px
  note-error-light:
    backgroundColor: "{colors.light.error-well}"
    textColor: "{colors.light.error-ink}"
    padding: 12px 14px
  note-attention-dark:
    backgroundColor: "{colors.dark.attention-well}"
    textColor: "{colors.dark.attention-ink}"
    padding: 12px 14px
  note-attention-light:
    backgroundColor: "{colors.light.attention-well}"
    textColor: "{colors.light.attention-ink}"
    padding: 12px 14px
---

# grimoire design

The visual identity of the web interface. The values that ship are the custom properties in
`app/src/app.css`; a colour changes there and here in the same commit.

## Overview

grimoire serves documentation to agents, and its interface is a tool for the people who ask a
question or look after the sources. It is calm and dense enough for long lists: a deep night blue,
flat sections divided by lines, and one coral bookmark.

- **Dark first.** The look is designed in the dark scheme and the light one is derived from it. Both
  are complete, and every change is checked in both.
- **One lead per page.** One thing comes first and one action is primary; the rest is quieter.
- **The result appears where the action was**, in view and next to the control that caused it.

The logo, a closed book out of which a bookmark cuts the G, has its own rules in
`brand/logo/guidelines.md`.

## Colors

Every colour has a role and a value in each scheme, under the same name.

- **Page, surface, panel, field:** the grounds. The page is the darkest blue but for the fields,
  which are cut into it. The light scheme has a blue-grey page and no pure white anywhere.
- **Line and edge:** a line divides and may be faint; an edge outlines something that can be used
  and keeps 3:1 against its ground.
- **Ink and muted:** text, and text that steps back. "ok" is muted text, not green: what works needs
  no signal.
- **Button:** light on dark, night blue on light. It is for actions only, so the primary action
  stands out without a colour of its own.
- **Link:** a lighter or deeper blue, for whatever leads somewhere, and for the focus ring.
- **Bookmark:** coral says "you are here" and nothing else: in the top menu, in the side menu and at
  the open source in the list. The one other place is the line under the focused question field.
- **Selected:** the ground of the open row and of the current page number, which gets no bookmark.
- **Error:** always with "!" and a word, so nobody has to tell its red from the coral.
- **Attention:** something waits for a person but is not broken, such as a paused source.
- **Destructive:** the button that deletes, and the number of errors in the side menu.
- **Logo book and logo ribbon:** the symbol only. Its ribbon keeps one coral in both schemes, as the
  guidelines ask.

On a well, the plain name colours the mark or heading (`error`) and the `-ink` name the running text
(`error-ink`). Text keeps at least 4.5:1 against its ground, bookmarks and edges 3:1.

## Typography

**IBM Plex Sans** for everything people read, **IBM Plex Mono** for technical names: slugs, paths,
branches, commits, commands and code. Three weights: 400 for text, 500 for labels and names, 600 for
titles and the primary button.

The question on Start is the only large type. Everywhere else size steps are small, and weight and
the muted colour do the ordering. Numbers in columns use tabular figures.

## Layout

A desktop application from 1024 px; nothing is laid out for phones.

- **The top menu** stays in view, is 64 px high and runs from edge to edge of the window.
- **The footer** runs from edge to edge too and stands at the lower edge of the window under a short
  page. It holds language and theme for everyone: the browser keeps them, not the account, so they are
  not in the user menu.
- **Management** starts at the left edge with a side menu, a plain list without group headings. The
  content beside it uses the width up to 1720 px in all.
- **The panel** opens on the right, over the full height below the top menu. The list beside it stays
  usable and is not dimmed; it keeps only what fits, and on narrow windows the side menu gives way.
- **Start** has two columns, up to 1360 px in all: the question on the left, staying in view, and the
  sources or the answer on the right.
- **A page that is one list** has one heading, its title, with the primary button in the same row, then
  the lead, the filters and the table. Only a page with several sections has headings below it.
- **Long lists have pages**, with the range, previous, numbers and next.

Distances come from the scale `s1` to `s7`. Sections are set apart by space and a line, not by boxes.

## Elevation & Depth

The page is flat: no raised cards, no glossy edges, no pressed-in shadows. Only what lies over the
page has depth:

- **The panel** is a little lighter than the page, with a line and a soft shadow on its left edge,
  because the list beside it stays bright.
- **A dialog** has the colour of the page and an edge; the dimmed page sets it apart.
- **A menu** has the colour of the panel, an edge and a soft shadow.

## Shapes

Large surfaces are square, small controls slightly rounded.

- Panel, dialog and notes: square corners.
- Buttons and fields: 6 px. State marks: 5 px. Menus: 8 px.
- The question field on Start has no box, only a line below it.
- The bookmark is a ribbon with a notch. It hangs from the top edge in the top menu, and lies on its
  side, coming from the left edge, in the side menu and in a list.

## Motion & Micro-interaction

Motion explains where something came from and is otherwise absent. The panel slides in from the right
once; changing its tab or the source in it does not move it again. Hover and focus change colour only.
Nothing loops except the spinner of a running action, and `prefers-reduced-motion` turns movement off.

## Voice & Content Strategy

- **Tone:** plain, short and exact. No marketing, no jokes, no exclamation marks; the "!" belongs to
  errors.
- **Capitalization:** sentence case everywhere.
- **Terminology:** one word, one meaning. The name in the menu is the heading of the page and the word
  in every text.
- **Actions:** a button names what it does, such as "Create a key" or "Revoke", never "OK".
- **Success** is a text on the page near what was clicked, such as "Saved" beside the button. It stays
  until the next action or page.
- **Errors** say what failed and what to do about it, at the field they belong to.
- **Empty lists** say why they are empty and offer the action that changes it.
- **What was not done is said too:** sources not searched, pages left out, access wider than chosen.
- **Languages:** every text exists in English and German.

## Components

- **Buttons:** the primary one is filled, one per page, panel or dialog; a page of separate forms has one
  per form. The others have an edge and no
  fill. The destructive one is filled red and appears only in the dialog that confirms. A disabled
  button has no fill, a dashed edge and muted text.
- **Fields:** the label above, a hint in small muted text below. A wrong field has an error edge and
  its message in place of the hint. Only the search field of a list without further filters carries its
  name inside.
- **Links** are underlined. Names in a table are not; they are underlined on hover.
- **Tables:** muted headings, a line under each row, no stripes and no frame. A heading may explain its
  column in small muted text below it. Rows that belong together stand under a head of their own, across
  all columns.
- **The menu of a row** opens from three dots without a frame; hovering gives them a ground.
- **Tabs** stand below the title. The current one has ink text and an ink line, not a bookmark.
- **State marks:** "! Error" and "Paused" stand on their well, "ok" is plain muted text.
- **Notes:** running text on a well with a thick line on the left, for an error or something that
  needs attention, or for something under way.
- **The number in the side menu** counts errors only and disappears when there are none.
- **Panel or dialog:** a source is created and edited in the panel; a dialog is for a few fields or for
  confirming something risky. It names the item and the consequence.

## Do's and Don'ts

- Do design in dark first, then check light.
- Do give every error "!" and a word besides its colour.
- Do take every value from a token.
- Don't use coral for a button, a link, a tab, the paging or decoration.
- Don't use pure white in the light scheme.
- Don't confirm success with a toast.
- Don't combine violet with gold or use beige backgrounds.
- Don't move towards near-black with green or a centred column with a table: that is context7.com.
- Don't lay a page out as an open book.
