---
name: promote-memory
description: Move lessons out of private agent memory into files every agent and teammate reads. Use weekly, when memory grows past a few dozen entries, or when two memories contradict each other.
---

# Promote memory

1. List the memory entries of the current project, and of every project if asked.
2. Sort each entry into exactly one place:
   - **agent-kit `policies/` or `personal/`:** it applies to all my work.
   - **The repository's `AGENTS.md` (Traps or Invariants):** a teammate's agent needs it in this repository.
   - **A skill:** it is a procedure with steps.
   - **An ADR:** it is a decision with a date and an owner.
   - **Stays in memory:** temporary state only: the current work package, a resume point, an exception with an end date.
   - **Delete:** it is outdated, already in a file, or contradicted by a later decision.
3. When two entries contradict each other, keep the later decision and delete the other. Never stack "reverses the earlier rule" notes.
4. Show me the table (entry, destination, the new text) before you write anything. Then write the files and delete the promoted entries.
5. Rewrite promoted text as a rule with its reason. Leave out the incident story, the session id and the date, unless the date is the decision's date.
