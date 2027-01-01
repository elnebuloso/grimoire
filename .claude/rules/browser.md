# Browser

- **Never open a browser with a window.** It comes to the front, covers what the user is working on and
  takes the keyboard while they type. Run it headless, in your own scripts as well as through an MCP
  server; one that can only open a window is not used.
- **Look at screenshots instead,** and show the user those that matter: they cannot watch along.
- **Keep the scrollbars.** Playwright hides them when headless, and with them every shift they cause:
  launch with `ignoreDefaultArgs: ['--hide-scrollbars']`.
- **Close the browser as soon as the check is done,** in a `finally`, not at the end of the session: a
  Chrome keeps a dozen processes running, and memory is short under WSL.
- **Clear away what a crashed one left behind,** and say so, but only what you started: another session
  may have a browser of its own open.
