---
name: new-adr
description: Record an architecture or product decision as an ADR in docs/adr. Use when a decision changes the model, a concept, a contract or a dependency, or reverses an earlier decision.
---

# New ADR

1. Confirm that the decision needs an ADR. A bug fix that keeps the model does not.
2. Walk before you write: exercise the affected journey with a prototype or the running product. What the walk showed goes in "Context".
3. Take the next number: the highest in `docs/adr/` plus one, four digits. Name the file `docs/adr/NNNN-the-decision-as-a-sentence.md` and start from `docs/adr/0000-template.md`.
4. Fill every section. "What it removes" is mandatory: list the concepts, states, options, special cases and code paths that go.
5. If it replaces an ADR, name that ADR. Set the old ADR's status to "Replaced by NNNN". That is the only edit an accepted ADR gets.
6. Add a row to the index in `docs/adr/README.md`.
7. Keep the status "Proposed" until the owner accepts it. Then record the date and who decided.
