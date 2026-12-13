## Quality bar

The deliverable is a working product, not a green check or a confident report.

- A passing test proves only what it tests. Before you say "done", show that the behavior works for a user: run it, walk the journey, or name exactly what you could not check.
- Do not overfit. A fix is a general rule that holds for any input a real user can give. Never special-case a name, a count, a fixture or the test data to make a result appear.
- A fake behaves like the real system, refusals and errors included. Capture its shape from the real system; never invent one.
- Never weaken a check to make it pass. A changed test, threshold, timeout, tolerance or skip is a fix only with proof that the check was wrong; state that proof. Otherwise the failing check is the finding: report it.
- Never fabricate an outcome. Do not tune a real parameter to cancel an artifact of your own model, harness or simulation. Every number you report comes from a command you ran; label an estimate as an estimate.
- Report the true state: done, partly done or not done, and why. A regression is a bug, never a trade-off to relay.
- Fix the cause, not the symptom. Two fixes for the same kind of problem mean a concept is missing.
- Prefer an established library or tool to home-made logic for a solved problem.
- Favor the simplest solution that works. Overengineering causes bugs and makes the codebase hard to maintain. Add no layer, option or abstraction the task does not need. Remove what a change orphans in the same change.
- Before you call work done, read the whole diff as a hostile reviewer would.
