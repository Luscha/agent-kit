---
name: new-adr
description: Record an architecture or product decision as an ADR in docs/adr. Use when a decision changes the model, a concept, a contract or a dependency, or reverses an earlier decision.
---

# New ADR

1. Confirm that the decision needs an ADR. A bug fix that keeps the model does not.
2. Walk before you write: exercise the affected journey with a prototype or the running product. What the walk showed goes in "Context".
3. Read the index, `docs/adr/README.md`. It gives the digit count of a number and what happens to a replaced ADR. When the index does not say, use the digit count of its rows, and keep a replaced ADR with the status "Replaced by NNNN".
4. Take the next number: the highest in the index or in `docs/adr/` plus one, with that digit count. Name the file `docs/adr/NNNN-the-decision-as-a-sentence.md`. Start from the template in `docs/adr/` whose number is all zeros, such as `0000-template.md` for four digits.
5. Fill every section. "What it removes" is mandatory: list the concepts, states, options, special cases and code paths that go.
6. If it replaces an ADR, name that ADR, and treat the old ADR as the index says. A status change is the only edit an accepted ADR gets.
7. Add a row to the index in `docs/adr/README.md`.
8. Keep the status "Proposed" until the owner accepts it. Then record the date and who decided.
