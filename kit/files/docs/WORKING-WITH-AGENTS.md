# Working with coding agents in this repository

This repository is set up for coding agents such as Claude Code, Codex, OpenCode, Cursor and Gemini CLI. This page is for the people who use them.

## What the files do

| File | What it is for |
|---|---|
| `AGENTS.md` | The rules every agent reads first. |
| `CLAUDE.md` | Points Claude Code to `AGENTS.md`. |
| `REVIEW.md` | The bar a review must clear. |
| `docs/GLOSSARY.md` | The words this product uses. |
| `docs/adr/` | Decisions, with dates and who made them. |
| `.agents/skills/`, `.claude/skills/` | Step-by-step procedures an agent can run. The two folders hold the same files, because different tools read different folders. |
| `.agent-kit.json` | Which version of agent-kit this repository has. |

## Before your first session

Run this once in each clone, so the commit checks run on your machine:

```sh
git config core.hooksPath .githooks
```

In a project with `package.json`, `npm install` does it for you.

## Start a session

1. Open your agent in the repository root. It reads `AGENTS.md` by itself.
2. Say what you want and why. A good request names the user and the result, not the code.
3. For a large change, ask for a plan first and review it before any code is written.

## What to expect

- The agent challenges a request when it sees a problem. That is on purpose: decide, and it carries on.
- It does not make a failing test pass by weakening the test. It reports the failure.
- It asks before an outward action: a deploy, a secret, a payment, a message to people.
- "Done" comes with what it checked. If it does not say how it checked, ask.

## Before a merge

Run the signoff on your pushed branch:

```sh
sh scripts/signoff
```

It runs the commands in `scripts/signoff.conf` and, on green, marks the commit with the `signoff` status on GitHub. A change merges only with that status on its last commit. After a new commit or a rebase, run it again.

## Useful requests

| Say | The agent runs |
|---|---|
| "Review this plan hard" or "Review my changes" | `adversarial-review` |
| "Check before you say done" | `done-check` |
| "Fix this bug" | `fix-a-bug` |
| "Record this decision" | `new-adr` |
| "Write a brief for another agent" | `implementer-brief` |

## Change the rules

- Project rules: edit the sections of `AGENTS.md` outside the `agent-kit` markers.
- Text between `agent-kit:begin` and `agent-kit:end` comes from agent-kit. Ask the kit's owner to change it there. `scripts/kit-check` fails when it is edited here.
