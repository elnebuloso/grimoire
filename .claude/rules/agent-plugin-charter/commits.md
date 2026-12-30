# Commits

- **Conventional Commits, one coherent change per commit.** Don't bundle unrelated work.
  Example: `fix(auth): handle expired tokens on refresh`
- **Every commit has a scope.** It names the part of the project the change touches, in the words
  the history already uses. A change across several parts takes the one it is about — never a
  commit without a scope.
- **Pick the type for what the user gets.** `feat` and `fix` only for behaviour that ships;
  everything else — `chore`, `docs`, `ci`, `test`, `refactor` — for what doesn't. Release tooling
  derives the next version from it. A fix to something not released yet belongs to its feature and
  is no `fix` of its own.
- **An empty `feat` commit, when asked for, is made.** The user records a finished state —
  planning included — as a release this way; don't object that nothing ships.
- **Always `git pull --rebase` before pushing.** Rebase, not merge.
