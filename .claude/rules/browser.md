# Browser

- **Never open a browser with a window.** It comes to the front, covers what the user is working on and
  takes the keyboard while they type. Run it headless, in your own scripts as well as through an MCP
  server; one that can only open a window is not used.
- **This goes before any rule that asks for a visible or maximized window.**
- **Look at screenshots instead,** and show the user those that matter: they cannot watch along.
- **Keep the scrollbars.** Playwright hides them when headless, and with them every shift they cause:
  launch with `ignoreDefaultArgs: ['--hide-scrollbars']`.
- **Close the browser when the check is done,** in a `finally`, so a failed script leaves none behind.
