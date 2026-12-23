---
name: design-review
description: Stage 5 of the design method. A different model reviews the images of a finished stage against the target. Use at the end of stage 2, stage 3 and each accepted journey, not on every change.
---

# Design review (stage 5)

This is the most expensive step in tokens. Run it once per stage end.

1. Read `design/status.md`. Name the stage that you review. Stop when it is not `in progress` or `awaiting approval`.
2. Render what the stage produced at the viewports of `design/brief.md`: the mockup directions, the catalog entries or the steps of a journey. Capture each step of the journey player at both sizes, as full-page images. Save the images in a folder that you name in the review.
3. Collect the target: Figma frames if there are any, else the approved stories and the images in `design/references/`. Add `design/brief.md`, the journey file and the tokens source: the `Source:` line under `## Tokens` in `docs/design/adapter.md` names it.
4. Give images, target, brief, tokens and journey to a different model than the one that built the work.
   - Claude Code: a subagent on another model.
   - Codex: `codex exec`, with the images attached.
   - One model only: a fresh session. Label the result "same-model review". It does not block.
5. The reviewer opens every image. Its rubric: hierarchy; alignment and spacing rhythm; type scale; color use against the tokens; states; consistency with neighboring screens; copy; and the tells in `tells.md`. Read `tells.md` in this folder for the list.
6. The output follows the priorities in `REVIEW.md`. Every finding names an image and a region. A review that names no image is void: ask again.
7. Fix the findings, or record why you keep the work as it is. Render the images again after a fix.
8. Tell the person the result before they approve the stage.
