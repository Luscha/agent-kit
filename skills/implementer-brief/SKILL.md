---
name: implementer-brief
description: Write a self-contained brief for another agent or model that implements a work package. Use when you hand implementation to a subagent or to another coding tool.
---

# Implementer brief

Write the brief as a file and give the implementer its path. The implementer knows only what the brief says.

1. **Read first.** The `AGENTS.md` sections, ADRs and plan sections it needs, and the decisions it must not reopen.
2. **What exists.** `file:line` anchors and function names, so it starts from the code you read.
3. **The task.** Behavior, formats and API shape; the edge cases you already know; what must keep working. One stage at a time.
4. **Hard rules.**
   - No commit, push, branch change, deploy or other change to git state.
   - Never weaken a check. A failing check is reported, with its output.
   - General rules only: no special case for a name, a count or the test data. A fake matches the real system's shape.
   - No new dependency or download unless the brief names it. Never write a look-alike of a third-party library.
   - Keep each file's line endings and encoding. Touch only the files the task needs.
   - Extend the existing code. No parallel layer.
   - Comments follow `AGENTS.md`.
5. **Verification.** The exact commands it runs, and what green looks like.
6. **Report.** Files changed with diff stats, the new API, the last lines of every command it ran, every test it changed and why, and what it could not do and why.

When it reports, review the diff yourself (`adversarial-review`) and rerun the checks. Never relay its claims unverified.
