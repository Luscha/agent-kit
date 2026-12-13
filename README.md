# agent-kit

Shared rules, skills and checks for coding agents. One source of text, copied into each repository and into your personal instruction files, for any tool: Claude Code, Codex, OpenCode, Cursor, Gemini CLI.

## Layout

| Folder | What it holds |
|---|---|
| `policies/` | The shared text, one file per block: quality bar, challenge, tests, autonomy, decisions, delegation, writing, comments, commits, instruction files, review bar. |
| `kit/templates/` | `AGENTS.md` and `REVIEW.md` for a new repository. `{{block:name}}` lines become marked blocks. |
| `kit/files/` | Files the kit owns in a repository: `CLAUDE.md`, the commit hook, `scripts/kit-check`, the CI workflow, the ADR template, the guide for people. |
| `kit/scaffold/` | Files created once and then owned by the repository: the glossary and the ADR index. |
| `skills/` | Skills in the Agent Skills format, copied to `.agents/skills/` and `.claude/skills/` of each repository and to your personal skill folders. |
| `personal/` | Your own layer: global rules, Windows notes, the `promote-memory` skill, and `install.json` (which policies and which tool paths). |
| `tools/` | `agent-kit.mjs` and its tests. Node 20 or later, no dependencies. |

## How text reaches a repository

`init` copies the kit into a repository. Kit text sits between markers:

```markdown
<!-- agent-kit:begin quality-bar -->
…text from policies/quality-bar.md…
<!-- agent-kit:end quality-bar -->
```

Everything outside the markers belongs to the repository. `.agent-kit.json` records the kit version, the options and a hash of each managed block and file. The repository needs nothing from this kit at run time: `scripts/kit-check` and `.githooks/commit-msg` are plain `sh`.

## Commands

```sh
node tools/agent-kit.mjs init <repo> [--name N] [--autonomy A0|A1|A2|A3] [--no-semantic-commits] [--no-human-only-commits]
node tools/agent-kit.mjs check <repo>     # drift: edited here, changed in the kit, new in the kit
node tools/agent-kit.mjs update <repo>    # replace untouched managed text; report the edited text as a conflict
node tools/agent-kit.mjs install          # compare your global files and skills with the kit; --write applies
```

`init` and `update` write files and never commit. Review the diff, then commit on a branch.

## Rules for this repository

- `npm test` must pass. It also checks that no file here holds a personal or temporary path.
- A policy is the same text everywhere. Change it here, then run `update` on each repository.
- Keep each policy short: every line costs tokens in every session of every repository.
