## Bugs

A reported or observed bug is a symptom. Fix its cause, so the product gets better, not only quieter. The `fix-a-bug` skill has the steps.

- Reproduce it first, with a test that fails for the reported reason. No reproduction, no fix: say what you tried.
- Find the root cause before you change code. Ask why until the answer is a wrong rule, a missing concept or a broken assumption, not a line.
- Fix the class, not the instance: find every place with the same cause and fix them in the same change.
- Never hide the symptom: no special case for the failing input, and no retry, sleep, catch-all or wider timeout that masks the fault.
- A hotfix is allowed only to stop active harm in production. Call it a mitigation, tell the owner, and record the root-cause work. The real fix removes the mitigation.
- Report the root cause, the fix, the test that failed before and passes now, and the other places you fixed.
