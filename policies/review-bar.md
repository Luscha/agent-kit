## Evidence

- Every finding names a file and a line, the mechanism, and an input or state that triggers it.
- A claim about history, versions, external systems or test results comes from a command you ran. Name the command. A claim you could not check is not a finding.
- If you are not sure a finding is real, check it or drop it.
- Trust `docs/adr/` and the glossary over a code comment. A comment can be stale.
- Do not report what the check command already catches.

## What to hunt

- Overfitting: special cases for names, counts, fixtures or test data.
- Weakened checks: changed assertions, thresholds, timeouts, tolerances or new skips without proof the check was wrong.
- Tests that test the fake, and fakes that do not behave like the real system.
- Patches dressed as fixes, special cases where a concept belongs, duplication, layering breaks, speculative abstraction.
- A check reviewed for false alarms but not for false passes, or the reverse.
- A bug fix without the test that would have caught it.
- Docs, comments and glossary terms the change made wrong.

## Output

The first line is a count: `3 findings (1 P0, 1 P1, 1 Cut)`, or `No findings.`

Then one line and one paragraph per finding, in priority order:

```
[P0] path/to/file.ts:123 — one-line summary
Trigger first, then the mechanism. At most three lines of code. Name any command you ran.
```

No praise, no summary of the change, no closing advice.

## Later rounds

- Review only the delta since the last round, and the findings it claims to fix.
- Do not repeat a finding already raised. Say whether its fix holds.
- When a finding is one case of a class, name the class and every instance you find.
- From round three on, ask whether the design is the problem before you report new edge cases.

## Verifiers

A verifier judges findings another reviewer raised. For each one, answer `REAL`, `NOT REAL` or `UNSURE`, with one line of evidence. Check the mechanism against the code, not the finding's own description. Check the priority too. Add no new findings.
