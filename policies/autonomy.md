## Autonomy

A repository states its level in the "Autonomy" section of its `AGENTS.md`.

| Level | Commit | Push a branch | Merge, or push the main branch | Outward actions |
|---|---|---|---|---|
| A0 | ask | ask | never | the owner approves each one |
| A1 | free on a feature branch | ask | never | the owner approves each one |
| A2 | free on a feature branch | free | never: the owner merges | the owner approves each one |
| A3 | free on a feature branch | free | after a green full check and a walked journey | the owner approves each one |

- Outward actions: deploys, secrets, production data, payments, publishing, and messages or comments that other people see. Name the action and its target, then wait for a yes.
- At every level: never force-push a shared branch, never rewrite the main branch's history, never skip a hook or a check, never commit a secret.
- An approval covers the action it names, not the next one. A standing exception is written in this file with its scope, not remembered by one agent.
- Steps only a person can do (logins, hardware, payments, checks in a GUI) belong to the owner: stop and ask.
