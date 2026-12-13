# Review guide

Every reviewer reads this file: each model, each round and each verifier. `AGENTS.md` holds the repository rules. This file holds the bar a finding must clear.

## Priorities

Tag every finding with one priority. List findings in priority order.

- **P0.** TODO: what can lose money, data, access or trust in this product.
- **P1.** TODO: what degrades the main journeys of a user.
- **P2.** The code disagrees with `docs/adr/`, the glossary, a contract between two components, or a rule in `AGENTS.md` that you quote word for word.
- **Cut.** Lines that can go with no change in behavior: dead code, a duplicate, a comment that restates the code, filler, or a simpler design that does the same job. Say how many lines the cut removes.

P0, P1 and P2 block the merge. A Cut does not block; the author applies it or says why not. A P0 or P1 in code that was there before the change gets `(pre-existing)` and goes to a follow-up. Report nothing else: no style nits.

{{block:review-bar}}
