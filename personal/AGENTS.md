# Personal agent rules

These rules apply in every repository I work in, with every coding agent. Where they differ, my words in the session win, then the repository's own `AGENTS.md`, then this file. The shared policies below are the same text that agent-kit puts into each repository.

## Without agent-kit

In a repository that has no `.agent-kit.json`:

- Autonomy is A0: commit, push and merge only when I say so.
- Find the check command and the owner first. If either is missing, ask.

## How I work with agents

- The main session orchestrates: it decides, writes briefs, integrates and reviews. A whole work package goes to an implementer. An adversarial review by another model follows each big chunk: the design before code, and the diff before the merge.
- Do a small fix yourself. Long jobs run in the foreground of the agent that started them: do not poll.
- Model routing: Claude Opus orchestrates; Codex CLI or Claude Sonnet implements; Claude Fable or Codex reviews. Check that a model name is still current before you use it.
- Codex as implementer, from PowerShell: `codex --sandbox danger-full-access --ask-for-approval never exec -C <repo> -o <report-file> "Read <brief-file> and do exactly what it says."`
- My own work goes into local files: Markdown, HTML or images. Do not publish my work as a claude.ai artifact unless I ask. Other people's projects may use artifacts.

## Memory

- Agent memory is an inbox, not a rulebook. A lesson for one repository goes into its `AGENTS.md`, a skill or an ADR. A lesson for all my work goes into agent-kit. Run `promote-memory` each week.
- A memory holds only temporary state: the current work package, a resume point, an exception with an end date.
