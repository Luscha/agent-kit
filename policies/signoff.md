## Signoff

Nothing merges without a green signoff on its head commit.

- `scripts/signoff` runs the commands in `scripts/signoff.conf` on a clean, pushed HEAD. On green it posts the `signoff` commit status, and `signoff/e2e` when an e2e command is set. It uses no CI minutes.
- A signoff is bound to one commit: run it again after a rebase, an amend or a new commit.
- Do not edit, check out or rebase while a signoff runs. It voids itself when HEAD or a tracked file changes.
- A failure is a finding. Rerun a failure alone once to tell machine load from a real fault.
- GitHub may not enforce the status on this plan. Before a merge, the reviewer checks that it is on the head commit.
