---
name: design-references
description: Stage 1 of the design method. Write the design brief and collect annotated reference images. Use when a product with a UI has no references, or when the team gives new links, apps or screenshots as design input.
---

# Design references (stage 1)

Input: links, app names, screenshots and Figma frames from the team. A link alone is not a reference. An image is.

1. Read `design/status.md`. Set stage 1 to `in progress`.
2. Collect the team's own design work first. Run `git fetch` and look at every branch, prototype and screenshot that is not merged. Capture it as references: it is the base, not a copy.
3. Write `design/brief.md`: the product, for whom, three to five traits in plain words, what it must not look like, and the platforms and viewports. Draft each part from the repository (`AGENTS.md`, README, plans, screens) and from the references, and name the source under it. Ask the person only for a part that no source answers. They confirm the whole brief at approval.
4. Capture each web reference as an image at the viewports of the brief. When the viewports are not settled yet, capture at 390×844 and 1440×900; a later capture costs seconds. Run `npx playwright screenshot --viewport-size=<w>,<h> --full-page <url> <file>`. Run `npx playwright install chromium` once, or add `--channel msedge` or `--channel chrome`. Save the file in `design/references/`.
5. Capture each app reference from its store screenshots or from the phone screenshots of the team. Save them in `design/references/`.
6. Add one row to `design/references/README.md` for each image: file, source, date, take, avoid. The take is a principle to borrow: a hierarchy, a rhythm, a restraint. It is never an element to copy. "Nice" is not a take. The avoid column names the signature elements of the source (logo, mascot, illustration style, a distinctive texture or component), which no stage reuses.
7. Open every image you list. Read what it shows. Fix a row that does not match its image. A full-page capture can miss content that loads on scroll: blank panels show it. Capture that part again, or name the gap in the row.
8. Ask the person who gave the name when it is ambiguous, for example when two apps share a name. Do not choose.
9. Count the annotated images. Stage 2 needs at least five. Collect more when there are fewer.
10. Run `sh scripts/kit-check` to match the images with their rows.
11. Set stage 1 to `done` in `design/status.md`. Stage 1 has no approval: go on to stage 2. The person corrects the brief and the references when they react to the mockup.
