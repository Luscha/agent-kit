---
name: fix-a-bug
description: Fix a reported or observed bug at its root cause, never with a patch on the symptom. Use when a bug is reported, a test fails for an unknown reason, or behavior in production is wrong.
---

# Fix a bug

1. **Pin the report.** Write down the observed behavior, the expected behavior, and where it happened (version, environment, input). If the report is vague, ask one precise question.
2. **Reproduce.** Write the smallest test at the public boundary that fails for the reported reason. Run it and quote the failure. If you cannot reproduce, stop and report what you tried; do not change code on a guess.
3. **Find the root cause.** Read the code path; trace the data. Ask why until the answer is a wrong rule, a missing concept or a broken assumption. Check the cause with a probe or a log line, then remove the probe.
4. **Find the class.** Search for every other place with the same cause: the same pattern, the same assumption, the same copy. List them.
5. **Fix the cause** in the place that owns it, for every instance in the class. If two fixes for the same kind of problem already exist, the model is missing a concept: propose it, and write an ADR when it changes the model.
6. **Prove it.** The new test fails without the fix and passes with it: revert the fix once to see it fail. Run the full check.
7. **Report:** the root cause in one or two sentences, the fix, the test, the other places fixed, and anything you could not verify.

A production hotfix that stops active harm comes before step 3. Label it a mitigation, tell the owner, and continue from step 3 at once. The real fix removes the mitigation.
