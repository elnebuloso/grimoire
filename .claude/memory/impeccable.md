# Impeccable

The design plugin (https://github.com/pbakaus/impeccable), tried with 4.13.20 on 2026-12-31.

## Setup

- **Enabled in the committed `.claude/settings.json`,** which wins over a user who has it installed but
  disabled, and leaves other projects alone. It installs nothing: a contributor without the plugin
  sees "isn't installed here" under `/plugin` until they run the commands in the README. `false` in
  `.claude/settings.local.json` turns it off for one person. A running session sees a change only
  after a restart.
- **`PRODUCT.md` and `DESIGN.md` lie in `docs/`.** Impeccable looks in the root first, then in
  `.agents/context/`, then in `docs/`, and takes the first directory that holds either file.
- **Never put one of the two into the root:** a `PRODUCT.md` there hides `docs/DESIGN.md`. The skill
  writes a new `PRODUCT.md` into the root unless told otherwise, so name `docs/PRODUCT.md` as the
  target whenever `init` runs without one.
- **`"projectRoots": ["."]` in `.impeccable/config.json`** makes the lookup work from `app/` too.
  Without it `app/` counts as a project of its own without a design, and the hook reports nothing there.

## Using it

- Run its commands from the root of the repository: from `app/` it keeps a second `.impeccable/` there.
- Its hooks run after every edit of a UI file and at the end of a turn, and name what departs from
  `docs/DESIGN.md`. They only report. Exceptions go through `impeccable hooks ignore-value`, which
  writes them into `.impeccable/config.json`.
- `.gitignore` lists what is shared and leaves out everything else below `.impeccable/`. A new kind of
  shared file after an update needs a line there; the README of the plugin lists them.
- The hook also adds lines of its own to `.git/info/exclude`.
- `impeccable detect app/src` checks Svelte files with regular expressions only; the full check needs
  the address of a running page.
