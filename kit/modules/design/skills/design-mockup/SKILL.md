---
name: design-mockup
description: Stage 2 of the design method. Build two or three mockup directions from the references, then record the choice. Use when stage 1 is done and the product has no approved look.
---

# Design mockup (stage 2)

The mockup sets the look: color, type scale, spacing, shape, motion and the primitives (buttons, inputs, cards, list rows, navigation, sheets). It does not set the screen list or the flows. Those come out of stage 4.

1. Read `design/status.md`. Stop when stage 1 is not `done`. Set stage 2 to `in progress`.
2. Open every image in `design/references/` and read `design/brief.md`.
3. Give each direction its own concept of the product's structure: what fills the screen, how a person navigates, where the main objects live. Directions that differ only in color, type or effects are one direction.
4. Apply the takes as principles, in a look of the product's own. Reuse no signature element from an avoid column. A direction that a person could mistake for a reference is a copy: start it again.
5. Write down the product's main journey, from the repository and the team's prototypes. Every direction lets a person click through that whole journey with real content, not lorem ipsum. Give every direction the same start states, so a compare page can open them side by side.
6. Build one clickable HTML prototype per direction in `design/mockup/<direction>/`. Build each direction on its own, with no shared screen code: use a separate agent per direction when you can. Use the `frontend-design` skill as taste guidance when it is available.
7. Screenshot each direction at the viewports of the brief. Put the screenshots of all directions side by side, small. When two read as the same app, rebuild one. Then compare them with the references.
8. Show the directions to the person. They pick one or mix several.
9. Record the choice as an ADR with the `new-adr` skill. Name the rejected directions.
10. Make the chosen direction mockup v1 in `design/mockup/`. When a designer delivers Figma, export the frames as images into `design/mockup/` and put the Figma link in `DESIGN.md`.
11. Run the `design-review` skill on the directions.
12. Set stage 2 to `awaiting approval` in `design/status.md`. Ask the person to approve. Only their words set `approved`.
