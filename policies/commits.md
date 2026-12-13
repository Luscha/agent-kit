## Commits

- Semantic messages with a scope: `feat|fix|refactor|perf|test|docs|chore(scope): what changed`.
- Related changes may share one commit, each as its own semantic line.
- Each line: at most 3 sentences or 200 characters. Say what changed and, when it is not obvious, why. No narrative.
- One logical change per commit. No unrelated reformatting.
- `.githooks/commit-msg` checks the first line.
