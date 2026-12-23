# agent-kit

Shared rules, skills and checks for coding agents. One source of text, copied into each repository and into your personal instruction files, for any tool: Claude Code, Codex, OpenCode, Cursor, Gemini CLI.

## Layout

| Folder | What it holds |
|---|---|
| `policies/` | The shared text, one file per block: quality bar, challenge, tests, autonomy, signoff, decisions, delegation, writing, comments, commits, instruction files, review bar. `signoff-own.md` is the signoff block of a repository with its own signoff command. |
| `kit/templates/` | `AGENTS.md` and `REVIEW.md` for a new repository. `{{block:name}}` lines become marked blocks. |
| `kit/files/` | Files the kit owns in a repository: `CLAUDE.md`, the commit hook, `scripts/kit-check`, the CI workflow, the ADR template, the guide for people. |
| `kit/scaffold/` | Files created once and then owned by the repository: the glossary, the ADR index and `scripts/signoff.conf`. `update` creates a missing one again. |
| `kit/modules/` | Optional modules. `design/` holds the design module: template, policies, adapter pages, scaffold, check script and five skills. |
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
node tools/agent-kit.mjs init <repo> [--name N] [--autonomy A0|A1|A2|A3] [--check CMD] [--e2e CMD] [--ci none|light|full]
                         [--no-semantic-commits] [--no-human-only-commits] [--with design --stack STACK] [--signoff CMD]
node tools/agent-kit.mjs check <repo>     # drift: edited here, changed in the kit, new in the kit
node tools/agent-kit.mjs update <repo>    # replace untouched managed text; report the edited text as a conflict
                                          # also takes --with design --stack STACK, or --without design,
                                          # and --signoff CMD, or --kit-signoff
node tools/agent-kit.mjs install          # compare your global files and skills with the kit; --write applies
```

`init` and `update` write files and never commit. Review the diff, then commit on a branch.

## Design module

For a product with a UI. Install it with `init` or `update`:

```sh
node tools/agent-kit.mjs update <repo> --with design --stack react-native
node tools/agent-kit.mjs update <repo> --without design
```

It adds:

- `DESIGN.md`: a short method and the rules of the journey player (two kit blocks), and the repository's own sections.
- One line in `AGENTS.md` that points to `DESIGN.md`.
- Five skills in `.agents/skills/` and `.claude/skills/`: `design-references`, `design-mockup`, `design-system`, `design-ux` and `design-review`.
- The adapter page of the stack in `docs/design/adapter.md`, created once and then owned by the repository.
- `scripts/design-check`, which `kit-check` runs. It matches the images in `design/references/` with the rows of their `README.md`.
- The `design/` scaffold, created once and then owned by the repository.

The stacks are the files in `kit/modules/design/adapters/`: `android-compose`, `ios-swiftui`, `react`, `react-native`, `vue` and `web-components`. Each page starts as a stub. The `design-system` skill fills it in the product repository from the first setup that works; copy the filled page back here.

The module adds no step to a change with no visual or UX part. `--without design` removes the kit's files and blocks and keeps `design/` and the text of `DESIGN.md`.

## Signoff and CI minutes

Hosted CI minutes are limited on private repositories, so the default gate runs on a developer's machine.

- `scripts/signoff` runs the commands in `scripts/signoff.conf` on a clean, pushed HEAD. On green it posts the `signoff` commit status, and `signoff/e2e` when `SIGNOFF_E2E` is set. Statuses cost no minutes.
- E2E is opt-in: leave `SIGNOFF_E2E` empty and only `signoff` is posted.
- `--ci` sets hosted CI per repository:

| `ci` | Hosted workflow |
|---|---|
| `none` (default) | None. |
| `light` | `kit-check` and commit messages on pull requests, with older runs cancelled. About 1 billed minute per push to a PR. |
| `full` | None from the kit: the project runs its own CI. |

A repository with its own signoff names it with `--signoff <command>`, on `init` or `update`. The kit then ships no `scripts/signoff` and no `scripts/signoff.conf`, and `scripts/.gitattributes` has no lines for them. The signoff block of `AGENTS.md` and `docs/WORKING-WITH-AGENTS.md` name the command. `.agent-kit.json` records it as `options.signoff`. `update --kit-signoff` returns to the kit's signoff; `update` does not delete a `scripts/signoff.conf` that the repository still has, and says so.

A local status is self-attested, and GitHub enforces a required status on a private repository only on paid plans. The reviewer checks that `signoff` is on the head commit before a merge.

## Rules for this repository

- `npm test` must pass. It also checks that no file here holds a personal or temporary path.
- A policy is the same text everywhere. Change it here, then run `update` on each repository.
- Keep each policy short: every line costs tokens in every session of every repository. A test caps the kit blocks of a new `AGENTS.md` at 12 KiB; `kit-check` fails when a repository's own text is over 12 KiB. It does not warn below the cap: a warning that comes on every run of a passing repository teaches people to skip the output.

## What kit-check checks

- `CLAUDE.md` holds only `@AGENTS.md`, and the own text of `AGENTS.md` is 12 KiB or less.
- No shared file holds a personal or temporary path. A personal path is one of the person who runs the check: their home folder, or a user folder with their user name. Another user's path, such as an example in an ADR, passes. With the design module, the check also reads `design/`.
- The managed blocks and files have the hashes in `.agent-kit.json`, and the two skill folders hold the same skills.
- Warnings, which do not fail: a TODO placeholder (a line, list item or table cell that starts with `TODO`), and a clone whose `core.hooksPath` is not `.githooks`. CI gets no hooks warning.
