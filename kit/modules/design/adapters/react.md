# React

Status: stub. The design-system skill fills this page from the first setup that works.

## Tools

Not set up yet.

## Tokens

Source: `design/tokens.json`

CSS variables

## Components and display parts

React

## Catalog

Storybook

## Images for review

Storybook + Playwright

## Token lint

Not set up yet.

## Journey player

The rules are in the `Journey player` section of `DESIGN.md`. The kit has no code for it. Build these parts on the UI primitives of the repository, and name the paths in this page when they work.

| Part | What it is |
|---|---|
| Journey type | `id` (the file name of the journey), `name`, `steps`, and `link(href, from)`. `link` returns the step that a link leads to, or nothing when it leads out of the journey. |
| Step type | `id`, `title`, `edgeCase`, `criteria` (numbers), `note`, `render(walk)`, and optional `from` (the step that a dialog opens over). |
| Walk | The object that `render` gets: `go(step)`, `back()` and `outside()`. A control calls `go` or `outside`. A dialog calls `back`, which returns to its `from` step. |
| Player component | The bar and the frame. It reads `journey`, `step`, `size` and `theme` from the address, and writes them back. |
| Registry | A list of `{ plan, state }`. The menu of journeys and the design route read it. |
| Design route | One route of the app, such as `/design`. It shows the journey that the address names, or the catalog. |
| State drift test | A unit test that reads `design/journeys/*.md`. |
| Browser test | One file for each journey, in the browser test runner of the repository. |
| Capture script | A script that writes one full-page image for each step, size and theme. |

How to build them:

- The route renders the journey in the app's own build, with its router, theme and providers. A step is a React element of the same display parts as the wired page, with sample data. A step imports no data loader and makes no request.
- The player shows the step in an `iframe` of the same route, with a bare mode (`frame=bare`) that shows the screen alone. The phone size is the width of the frame, so the media queries of the app answer as they do on a phone. The bare mode is the subject of the browser tests and the captures.
- A click on an `a[href]` inside the screen is caught in the capture phase. The journey's `link` maps it to a step. A link that maps to nothing calls `outside`, and the player says "Not in this journey".
- The frame and the player talk through `postMessage` with a check of the origin. The messages are `show` (go to a step), `step` (the screen moved), `outside` and `turn` (an arrow key in the frame).
- The theme is the theme setting of the app, so the screen looks as it does in use.
- The drift test reads each file's `State:` line with `/^State:\s*(\S+)/m`. It compares the file names (without `README.md`) with the registry ids, and each state with the state in the registry.
- A browser test renders every step at both sizes and asserts the rule of the step. For example, a count equals the items that are shown. It does not match a screenshot.
- The capture script opens each step in bare mode. For each size it grows the viewport until no pane of the step scrolls, then takes the image. A fixed bar outside the pane counts in that height. A step may name a scroll or an open menu for its capture. Run it in the check of the repository only if it is fast; the review runs it.
