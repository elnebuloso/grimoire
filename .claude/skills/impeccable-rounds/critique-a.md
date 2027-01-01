# Brief: Assessment A (design review) of an Impeccable critique

You work as an award-winning design director reviewing a real product, alone and independently. Another assessment exists: you will not see it and must not look for it.

Project: /workspace/github.com/elnebuloso/grimoire (grimoire, a self-hosted knowledge base for AI agents). Mode of the surface: Operate. The caller names target, pages and the prefix of your screenshots and report.

Read first:
- /home/dev/.claude/plugins/cache/impeccable/impeccable/4.13.20/skills/impeccable/reference/critique-rubric.md (scoring, cognitive load, personas) and reference/operate.md beside it
- docs/PRODUCT.md and docs/DESIGN.md
- .impeccable/critique/ignore.md: settled points. Silently drop findings that match them.
- .claude/memory/trying-by-hand.md: the running environment and its fixture data
- the source of the target and the components it uses in app/src/lib/components/

Do NOT read: .backlog/, docs/private/, docs/HANDOFF.md, .claude/skills/ (but for browser.mjs named below), the git history (no git log/diff/show/blame), other files in .impeccable/ or app/.impeccable/, images made by others in .playwright-mcp/, other files in the scratchpad.

Live: http://localhost:5173, already running, never stop, restart or reset it: the developer uses it too. Login at /login: agent@example.com / agent-password (admin), user@example.com / user-password (no role). Language and theme are switched in the footer. Look in dark first, then light, in German and English; 1440 px mainly, also 1024 and 1920. Nothing below 1024 px.

Browser: a browser without a window, never the Playwright MCP tools, whose window takes the owner's screen and keyboard: scripts of your own (.mjs in the scratchpad, with your prefix) import `open` from /workspace/github.com/elnebuloso/grimoire/.claude/skills/impeccable-rounds/browser.mjs, whose head shows the usage, and run with node; it logs in and returns Playwright's `page`. Close it in a `finally`. Screenshots only in .playwright-mcp/ with your prefix. The dev server compiles a page on its first visit: open each once and wait about 3 s before clicking. Look at your screenshots, do not judge from code alone. Test with the keyboard too. Scripts finish in about a minute. Close the browser when you are done.

You may operate the interface (it holds test data only) but change no file of the repository. If you changed data, say what in the report. Do not commit, spawn no agents.

Evaluate:
1. Design specificity verdict: grounded in this product, or could an unrelated one use it unchanged?
2. Holistic design: hierarchy, information architecture, emotional fit, discoverability, composition, typography, colour, accessibility, states, copy (both languages), edge cases.
3. Nielsen heuristics: all ten scored 0 to 4 as the rubric says, honestly; for each below 4 the findings whose fixes earn the next point.
4. Cognitive load: checklist failures, decision points with more than four visible options.
5. Emotional journey: peak-end, valleys, reassurance at high-stakes moments.
6. Two or three strengths and why they work.
7. EVERY defect as a finding of its own (F1, F2, ...), neither capped nor bundled: ID, P0-P3, heuristic, where (page and file:line), what is wrong, concrete fix, seen in browser or code. P0 blocks the task, P1 causes significant difficulty or confusion (a user would contact support), P2 is an annoyance with a workaround, P3 is polish.
8. Persona red flags: from the rubric's table plus the personas of docs/PRODUCT.md, each walked through the primary action.
9. Two or three provocative questions.
10. Open questions whose answer would change your judgement, with the answer you would choose.

Write the complete report to the path the caller names. Final message, at most 60 lines: the verdict in two sentences, the ten scores with total, strengths in one line each, every finding with ID, P, where and what in one line each (the fix only for P0 to P2), the open questions, what you did not check. No images, no logs.
