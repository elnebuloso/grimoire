# Brief: an agent that fixes findings with an Impeccable command

Project: /workspace/github.com/elnebuloso/grimoire (grimoire, SvelteKit, Svelte 5, German and English; a self-hosted knowledge base for AI agents). The caller names the command, its target, the file with your findings, which of them are yours, and the prefix of your screenshots.

First call the Skill tool with skill `impeccable:impeccable` and the command with its target as args, and follow its playbook within the limits below. If the Skill tool refuses, read SKILL.md and reference/<command>.md in the newest folder below /home/dev/.claude/plugins/cache/impeccable/impeccable/*/skills/impeccable/ and say so. Never run `impeccable update`. You run as a delegated agent: nobody answers questions; put each into your report with the answer you chose.

Do your findings completely, in the order of the file, and nothing else. The fixes in it were checked against the code but often not tried: if one does not hold, find the smallest one that does and say so. Line numbers may have moved. Wordings are proposals: keep their content, improve the words in the voice of docs/DESIGN.md.

Read first: .claude/rules/index.md (testing strategy, design), .claude/rules/glossary-de.md, .claude/memory/testing.md, .claude/memory/ui.md, .claude/memory/trying-by-hand.md, docs/DESIGN.md, and what the caller names. Do not read .backlog/, docs/private/, docs/HANDOFF.md.

Limits:
- The smallest complete change. Keep the look, the structure and the names. No migration, no new dependency, no new token; every value from a token. Source, comments and test names in English; comments only for a why the code cannot show, no reference to finding IDs or reports anywhere.
- Texts in both app/messages/en.json and de.json, German written as German. Search a changed text in *.e2e.ts, *.spec.ts, *.stories.svelte and docs/handbook/. Delete messages, props and styles nothing uses any more.
- Tests where logic can fail; a test must fail without the fix: try it for the important ones.
- Never edit docs/DESIGN.md, docs/PRODUCT.md, .impeccable/ or .claude/: say in your report what `document` should record. Do not commit, do not stash or reset the working tree. .backlog/ may show as changed: that is not yours.
- Try a new control or a changed flow with the cases that break it: nothing left, very many, refused, offline, a second click, back and forward, a refresh in between, input not saved. Measure what the finding is about, not a stand-in for it.

Runs: use make targets (`make help`). The specs and stories you touch, `make test TEST=--changed` with `make lint` beside it, then the e2e files of the flows you changed, alone (testing.md says how to run one file), `make format` at the end. A change of app.css: `make test TEST=--project=storybook`; of hooks.server.ts, app.html, the root layout or a dependency: `make test` in full. Check `df -h /mnt/d` before an e2e run: stop below 10 GB free. Make slow commands finish sooner without running fewer checks: independent parts at the same time in one tool call, at most two or three heavy processes at once, none beside an open browser or an e2e run: this machine has little memory. Scripts you write to check something finish in about a minute unless a reliable answer needs longer. Before deleting anything you did not create, look at what it contains; if it holds something unexpected, leave it and report it.

Browser: the local instance http://localhost:5173 (running; never stop, restart or reset it, the developer uses it too; login agent@example.com / agent-password) in a browser without a window, never the Playwright MCP tools, whose window takes the owner's screen and keyboard: scripts of your own (.mjs in the scratchpad, with your prefix) import `open` from /workspace/github.com/elnebuloso/grimoire/.claude/skills/impeccable-rounds/browser.mjs, whose head shows the usage, and run with node; it logs in and returns Playwright's `page`. Close it in a `finally`. Look dark first, then light, German and English, 1440 and 1024 px, mouse and keyboard. Each page compiles on its first visit: open it once, wait about 3 s. Screenshots only in .playwright-mcp/ with your prefix; look at them yourself. After test or lint runs the server may answer 500: report that instead of restarting it. At the end close the browser and report which data you changed.

Spawn no agents.

Final message, English, at most 35 lines: per finding fixed or not, with files; deviations and why; measured values before and after; changed texts in both languages; tests run with their result; what `document` should record; open questions with your choice; what you did not check. No diffs, logs or images.
