---
name: done-check
description: Check work before you report it as done. Use before you say done, fixed or passing, before a commit, and before you open a pull request.
---

# Done check

1. Run the check command from `AGENTS.md` ("Check"). Quote its last lines. A red check means not done.
2. Use the change as a user would: run the app or the command and walk the journey the change affects. If you cannot, name exactly what stays unverified and why.
3. Read your own diff (`git diff <base>...HEAD` plus uncommitted changes) and fix what you find:
   - A changed test, assertion, threshold, timeout, tolerance or skip: give the proof that the check was wrong, or revert the change.
   - A literal from test data or a fixture in product code: that is overfitting. Replace it with the general rule.
   - A new fake: confirm it matches the real system's shape, refusals and errors included.
   - A bug fix without a new test: add the test that would have caught it.
   - Comments that restate the code or tell history; docs and glossary entries the change made wrong.
   - Leftovers: debug output, dead code, a TODO without a plan.
4. Report in this order:
   - The state: done, partly done or not done.
   - What you verified, with each command and its result.
   - What you could not verify, and why.
   - Every test you changed, and why.
