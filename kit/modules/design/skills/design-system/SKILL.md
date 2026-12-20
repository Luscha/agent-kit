---
name: design-system
description: Stage 3 of the design method. Build design tokens, components and a catalog from the approved mockup. Use when stage 2 is approved and the product has no design system.
---

# Design system (stage 3)

1. Read `design/status.md`. Stop when stage 2 is not `approved`. Set stage 3 to `in progress`.
2. Read `docs/design/adapter.md`. It names the tools for the stack of `DESIGN.md`.
3. If the page says `Status: stub`, set up the tooling in this repository first. Prove that it runs: the catalog builds and one image renders. Then fill the page from what worked: tools, versions, commands, how a display part is written, how images are made, the token lint. Change the status line. The page belongs to this repository. Give the person the filled page to copy back to `kit/modules/design/adapters/` in agent-kit, so the next product starts from it.
4. Write the tokens source from the approved mockup, in the W3C design-token format (DTCG). Its path is the `Source:` line under `## Tokens` in `docs/design/adapter.md`. Without that line, use `design/tokens.json` and add the line. Build the files for the stack with Style Dictionary. UI code reads only the built files.
5. Turn each primitive of the mockup into a component, as the adapter page says. Group the components by role. Make each one a display part: it draws only from its inputs.
6. Give each component catalog entries for its variants and for each state: empty, loading, error, long text, disabled and focus.
7. Set up the token lint. It fails on a raw color, size or font in a converted screen. Scope it to the converted screens in its own configuration. Run it inside the normal check command of the repository.
8. Fill `## Commands` in `DESIGN.md`: the catalog, the images and the token lint.
9. Build the catalog as a static site that opens without the app.
10. Run the `design-review` skill on the catalog entries.
11. Set stage 3 to `awaiting approval` in `design/status.md`. Ask the person to approve the catalog against the mockup. Only their words set `approved`. From then on, the catalog is the living mockup. The HTML of stage 2 stays as history.
