## Signoff

Nothing merges without a green signoff on its head commit.

- `{{signoffCommand}}` is this repository's signoff. Run it on a clean, pushed HEAD.
- A signoff is bound to one commit: run it again after a rebase, an amend or a new commit.
- Do not edit, check out or rebase while a signoff runs.
- A failure is a finding. Rerun a failure alone once to tell machine load from a real fault.
- Before a merge, the reviewer checks that the signoff passed on the head commit.
