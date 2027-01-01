---
name: impeccable-rounds
description: Improve the interface of grimoire in rounds with the Impeccable plugin, as the orchestrator of its commands - critique and audit an area with fresh agents, merge the findings, fix them with one agent per recommended command, polish, critique again without bias, and go on until the area is clean. Keeps track of all areas, so none is forgotten. Use when the user wants to run Impeccable rounds, improve the UI or an area of it with Impeccable, or asks which areas are still open.
---

# Impeccable rounds

**You stand in for the user.** You work as they would if they called Impeccable themselves: choose the
next command, call it, read its report, answer its questions, pick what gets fixed and judge the result.
The hands are agents: you write their briefs, merge, decide, read the diffs, commit and keep the task up
to date. Preparing data, taking images, checking findings, changing code and looking at a page in the
browser is work for an agent.

- **Agents are subagents of this chat,** so the user can watch them. No hidden sessions through
  `claude -p`.
- **Every agent starts with an empty context:** a new one per step, never a `fork`, which would take this
  chat along, and never an old one sent on to the next step. Only a fix that comes back goes to the
  agent that made it.
- **Keep this chat small.** An agent writes its full report to a file in the scratchpad and returns at most
  30 lines: the result, the findings as a table, open questions, the path. No images, logs or file
  contents. The two agents of a critique do the same with up to 60 lines, whatever its playbook asks.
- **One area per chat,** unless the user lets them run on. The state is in the task after every step, so
  a new chat, or this one after a summary, goes on from there.
- **`impeccable:impeccable` has to be in your list of skills.** If it is not, the chat is older than the
  plugin: say so, ask the user to open a new one, and stop.
- Say in one line before each step what runs now and why, and after it what came out.

Impeccable's own playbooks say how a command runs; this skill says which commands run in which order,
what you check between them and when an area is done. The rules under "Design" in
`.claude/rules/index.md` apply throughout.

Arguments: an area from the table, `next` (the default: the first one not done) or `status`.

## Areas

| Area | Pages | Target of the commands |
|---|---|---|
| Sources | `/manage/sources`, the panel with its four tabs, a new source | `app/src/routes/manage/sources/+layout.svelte` |
| Overview | `/manage` | `app/src/routes/manage/+page.svelte` |
| Start | `/`, with an answer, without a hit, as a visitor | `app/src/routes/+page.svelte` |
| API keys | `/account/api-keys`, `/manage/api-keys` | `app/src/routes/account/api-keys/+page.svelte` |
| Findings | `/manage/dead-links`, `/manage/missed-queries` | `app/src/routes/manage/dead-links/+page.svelte` |
| Users | `/manage/users` | `app/src/routes/manage/users/+page.svelte` |
| Settings | `/manage/settings`, `/account` | `app/src/routes/manage/settings/+page.svelte` |
| Getting in | `/login`, forgotten password, reset, `/invite`, `/setup`, the sign-on callback, error pages | `app/src/routes/login/+page.svelte` |

The top menu, side menu and footer belong to the area where a finding turns up first. A page missing
here (`find app/src/routes -name '+page.svelte'`) is added before the round starts.

**State lives in the backlog:** one task per area, a subtask of "Impeccable rounds". Its notes hold per
round the scores, the number of findings by severity, what was fixed and what was left out and why.
`status` reads them. The reports themselves are in `.impeccable/` and are not committed.

## Before a round

- Clean working tree, the local instance running with fresh data (`make dev-reset`, `make dev`; tell the
  developer first, who works with the same one), at least 10 GB free on `/mnt/d`.
- The task of the area in progress.
- An agent took the images "before" of every page of the area, in dark and light.

## One round

1. **`critique`** of the target. Call the skill yourself, here in the chat: its playbook starts two agents
   that know nothing of each other, and you join their reports. The one that measures uses the browser
   only after the other is done with it. Its snapshot goes to `app/.impeccable/critique/`, where `polish`
   finds it: that folder is ignored by git and may stay.
2. **`audit`** of the same target by a fresh agent that calls the skill, after the critique and not beside
   it: this machine has little memory for a second browser.
3. **Merge.** An agent that wrote none of the reports checks every P0 and P1, and every finding about to be
   fixed, at the code and in the browser, and says confirmed or wrong with its evidence.
   Drop what is wrong, what a decision settled (`docs/decisions/`, `docs/PRODUCT.md`, `docs/DESIGN.md`,
   `.impeccable/critique/ignore.md`) and what lies outside the area. Group the rest by the command the
   reports recommend. All P0 and P1 are fixed; P2 when it is worth its change; P3 only where a fix
   touches the place anyway. It writes the confirmed ones into one file per command in the scratchpad: what
   is wrong, how to reproduce it, root cause as `file:line`, the smallest fix, what else uses the code, which
   test covers it. That file is the brief of the fixing agent; read it and decide before you hand it on.
4. **Fix**, one fresh agent per command, which calls the skill with it, one after the other, functional
   defects first. More than about ten findings are split over two agents. It runs the tests its change calls
   for and looks at the result in dark and light. After each: read the diff against the findings and look at
   one or two of its images yourself, send it back if something is missing or too much, commit locally.
   A wish of the user in between gets an agent and a commit of its own.
5. **`polish`** of the target by a fresh agent, the same checks.
6. **`critique` again,** as in step 1. Its two agents are told nothing about the changes or the earlier
   findings.

**Done** when no P0 or P1 is left. Otherwise the next round starts at step 3 with the new report. After
three rounds stop and say what stays open and why.

**Goal of the owner, 2027-01-01: 36 of 40 in the blind critique of every area.** Once no P0 or P1 is left,
go on with the findings that earn the next point of a heuristic, lowest heuristics first. Stop an area
when one of these holds, and say which:
- 36 is reached;
- two critiques in a row did not beat the best score of the area by at least 1 point;
- six critiques were made;
- what is left needs a decision of the owner, a migration or breaks a rule of `docs/DESIGN.md`.
Critics differ by a point or two: never change something only to please one of them, never tell a critic the
goal, and never take a critique again just for a better number.

## Briefs

Every brief names the command, the target, the pages with their addresses, the login of the agent
environment, and:

- Do not read `.backlog/`, `docs/private/` or, for a critique, the git history.
- `critique` and `audit` change nothing outside `.impeccable/`; no agent commits.
- A question goes into the final report, with the answer the agent would choose; you answer it.
- Desktop from 1024 px, dark and light, German and English. Close the browser at the end.
- A fixing agent gets its findings word for word, may change only what they need, keeps the look, updates
  texts in both languages, stories and specs that its change breaks, and never edits `docs/DESIGN.md`.
- A new control or a changed flow is tried with the cases that break it: nothing left, very many, refused,
  offline, a second click. In the pilot the only P1 of round 2 came from a button added in round 1.
- It measures what the user complained about, not a stand-in for it: the row that was clicked, not the head
  of its table.
- Independent test runs start side by side, at most three, none beside an open browser. `make lint` and a
  test run can leave the local instance answering 500: `make dev-stop && make dev`. Agents never reset or
  restart it; you do, once none of them has it open.

The two critics get [critique-a.md](critique-a.md) and [critique-b.md](critique-b.md) as they are, with the
target, its pages and a prefix for images and report: the same measure for every area and round.

A fixing agent, `polish` included, gets [fixer.md](fixer.md) with the command, its findings, what is decided and
a prefix.

Do not tell a critic what you expect, what is known to be broken or that something was just fixed.

## Questions of Impeccable

Answer them in the place of the user, from `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/decisions/` and what
they said before. Note the question, the answer and its reason in the task, so they can correct it.

Leave to the user only what changes what a feature does, drops something, contradicts a rule in
`docs/DESIGN.md` or `docs/PRODUCT.md`, or needs a migration. Go on with the rest and ask these together at
the end of the round, each with a recommendation. A finding the user turns down goes into
`.impeccable/critique/ignore.md`, so it does not come back.

## After an area

Show before and after as images, dark first, with the scores of the first and last critique and what is
left. Run `make lint`, `make test` and `make e2e`, before the images. When every area is done, or when a change altered a
rule or a shared component: `document` refreshes `docs/DESIGN.md`, checked as the rules say.
