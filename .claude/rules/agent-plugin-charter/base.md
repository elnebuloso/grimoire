# Agent Guide

## Working Principles

- **Ask only when two readings would lead to materially different work.** Otherwise name the
  assumption and build. Once the approach is agreed, work autonomously.
- **Simplicity first.** Minimum code that solves the problem: no speculative features, no
  error handling for impossible cases.
- **Surgical changes.** Touch only what the request requires. Match existing style, don't
  refactor what isn't broken. Remove orphans your change creates; mention pre-existing
  dead code, don't delete it unasked.
- **Evidence over estimate.** A claim about third-party behavior (framework, library, platform)
  or a quantity names its evidence — documentation, source code or a measurement — or is marked a
  guess.

## Design & Maintainability

- **Write for a human maintainer.** Known patterns over invented ones, plain constructs over
  language tricks. Shorter means doing less, never writing denser.
- **Everything in source is English** — identifiers, comments, commits, logs, test descriptions,
  script output — whatever language the prompt or ticket was in.
- **Abstractions are earned.** Introduce an abstraction or inject a dependency only where a
  second implementation, a test seam or a concrete plan already exists.
- **Default to no comment.** Comment only a *why* the code can't show (constraint, workaround,
  trade-off) — no narration, no section banners. State the why itself, never a pointer to a ticket,
  issue or document; that holds for doc comments, log lines and test descriptions too.
  ❌ `// retry, see ticket 4711` ✅ `// max 3 retries: provider locks after the 4th`
- **Doc comments go on public API only** (docstring, JSDoc, Javadoc, `///`) — and only for what
  the signature doesn't already say.

## Git

- **Never push on your own.** Commit locally; the user pushes, or asks you to in so many words.
- Never force-push, amend pushed commits, or hard-reset.
