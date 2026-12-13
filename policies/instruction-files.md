## Instruction files

`AGENTS.md` is the one instruction file for every coding agent; `CLAUDE.md` only imports it. A package may add its own `AGENTS.md` for its own traps.

- A line earns its place when a capable newcomer would otherwise get it wrong. Delete the rest.
- When a check enforces a rule, name the check in one line. A rule that must always hold gets a check.
- Procedures go in a skill (`.agents/skills/`, mirrored in `.claude/skills/`), plans in `docs/`, decisions in `docs/adr/`, history in git.
- Text between `agent-kit:begin` and `agent-kit:end` markers comes from agent-kit. Change it in the kit, not here.
- No personal paths, hostnames, secrets or session files in a shared file. `scripts/kit-check` enforces this.
- A lesson learned in a session goes into this file, a skill or an ADR, so every agent and every teammate gets it. Private agent memory reaches no one else.
