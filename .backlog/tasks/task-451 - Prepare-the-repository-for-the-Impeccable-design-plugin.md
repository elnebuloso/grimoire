---
id: TASK-451
title: Prepare the repository for the Impeccable design plugin
status: Done
assignee:
  - '@claude'
created_date: '2026-12-31T11:41:17Z'
updated_date: '2026-12-31T11:52:26Z'
field_updated_at:
  status: '2026-12-31T11:41:37.578Z'
  content: '2026-12-31T11:52:26.522Z'
labels: []
dependencies: []
priority: medium
type: chore
ordinal: 513000
workflow_history:
  - at: '2026-12-31T11:41:19Z'
    status: In Progress
  - at: '2026-12-31T11:41:37Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner wants to work on the design with Impeccable (https://github.com/pbakaus/impeccable), a Claude Code plugin. It is installed for the user but disabled there, and is to be active in this repository only, without a second installation. It writes reports, screenshots, caches and runtime state into `.impeccable/`. Its context files `PRODUCT.md` and `DESIGN.md` lie in the root by default; here they belong into `docs/`, where `DESIGN.md` is already. Preparation only: writing `PRODUCT.md` and adapting `DESIGN.md` is a task of its own.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The plugin is enabled in this repository and stays disabled everywhere else, with one installation
- [x] #2 `.gitignore` leaves out what Impeccable writes at runtime and keeps what it means to be shared
- [x] #3 Impeccable finds `docs/DESIGN.md` from the root and from `app/`, and its hook checks an edit in both cases
- [x] #4 How it is set up and what to watch out for is in the project memory
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Tried in a throwaway clone first.
- The switch is in the committed `.claude/settings.json`, decided by the owner on 2026-12-31: contributors are to look after the design with the same tool. It installs nothing on their machines; the README names the two commands and the way to opt out.
- `docs/` is one of the places Impeccable looks in by itself. `"projectRoots": ["."]` was needed for `app/`; `["app"]` works there too but asks for a target in the root.
- The ignore list of the plugin's README misses files the source writes, such as `live/roots.json` and `seed-salt`; ours ignores everything and names what is shared. Compared with the README of 2026-12-29: all of its 17 entries are covered, all 7 shared files tracked.

What an agent must know stands under "Design" in `.claude/rules/index.md`, not in the project memory: rules are in the context of every session and of its general-purpose subagents, a memory file only once somebody reads it. Checked with a new session and a subagent of it, both of which also list the skill.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Impeccable is enabled in this repository through the committed `.claude/settings.json` and stays disabled elsewhere, with one installation. Checked with the setup of the owner and as a new contributor who follows the README. `.gitignore` keeps its shared files and leaves out the rest. It finds `docs/DESIGN.md` from the root and from `app/`; its hook named a foreign font in a test file in both cases. What to watch out for is under "Design" in `.claude/rules/index.md`.
<!-- SECTION:FINAL_SUMMARY:END -->
