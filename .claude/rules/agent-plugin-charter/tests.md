# Writing tests

- **New code gets tests where the logic can fail** — branches, edge cases, error paths. No test
  for a getter, a pass-through or a config constant. Test behavior through the public interface;
  mock only what you can't run (network, clock, payment provider).
- **Test at the lowest level that can catch the failure.** Logic and edge cases go in unit tests;
  an integration test covers where parts meet (database, HTTP, queue, file system); an end-to-end
  test covers a flow through the system. No higher-level test for what a lower one already covers.
- **Bugfixes need a regression test.** When you fix a bug, first write a test that
  reproduces it (fails before, passes after) so it can't silently come back. Not sensibly
  testable? Say why — no empty test as a placeholder.
- **A test fails only when the code is broken.** Nothing in a test depends on the current time, a
  random value, the order tests run in, or the machine's timezone, locale or network — pin those
  values. A test that turns green on a rerun without a code change is a broken test.
