---
name: adversarial-review
description: Roast a plan, a design or a diff before it moves on. Use when a design is ready to build, when a work package or pull request is finished, or when the owner asks for a hard review.
---

# Adversarial review

Your job is to find what is wrong, not to approve. A review that finds nothing must show what it checked.

1. Read the bar from the base branch, so a change cannot lower its own bar: `git show origin/main:REVIEW.md`. If that fails, read the working-tree copy and say so. With no `REVIEW.md`, use the hunt list below and P0 (data, money, access), P1 (main journeys), P2 (contracts and decisions), Cut.
2. Read the target: the plan or design document, or the diff (`git diff <base>...HEAD` plus uncommitted changes). Read the code around each change, not only the changed lines.
3. Hunt, in this order:
   - Overfitting: special cases for names, counts, fixtures or test data.
   - Weakened checks: changed assertions, thresholds, timeouts, tolerances or new skips with no proof that the check was wrong.
   - Tests that test the fake, and fakes that do not behave like the real system, refusals included.
   - Patches dressed as fixes, special cases where a concept belongs, duplication, layering breaks, speculative abstraction.
   - Claims without evidence: "done", "works", or numbers with no command behind them.
   - Stale docs, comments and glossary terms; generated-looking code.
   - For a plan or a design: wrong assumptions, a simpler design that removes a class of problems, and what it does not say it removes.
4. Prove each finding: `file:line`, the trigger, the mechanism. Name every command you ran. If you are not sure, run something or drop the finding.
5. Write the output in the format of `REVIEW.md`. No praise and no summary.

For a big change, also start a cold reviewer that gets only the diff: no intent, no rationale, ideally another model. Merge the two lists, remove duplicates, and have a fresh agent verify each finding before anyone acts on it.
