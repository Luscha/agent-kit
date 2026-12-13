## Comments

- The default is no comment. A comment says what the code cannot: why this approach, which invariant holds, which edge case forced the branch, which external contract applies.
- One short line where one line does. When the code changes, its comment changes or goes.
- Never: narration of the steps, a restatement of the code, section banners, history ("was", "now", "added for", "replaces"), or the bug or rejected alternative that led here. History belongs in git; a dated decision belongs in an ADR.
- Directive comments (lint suppressions, build tags, type-check overrides) are code. Keep them, and give each suppression its reason.
