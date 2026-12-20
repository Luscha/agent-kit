# Design module

Date: 2026-12-13. Owner: Matteo Roggia. Status: draft for the owner's approval.

## Why

Mockups, prototypes, design systems, tokens and wireframes made by agents in the owner's projects (Spot, Zeria, Clankyard, Kanji-do Android, kanjido-lake, digitwin) are inconsistent, careless and look AI-generated. References chosen by the team are ignored. Single design skills were tried; none raised the quality, none worked across coding tools, and none left a shared workflow.

What already works for the owner, and what this module turns into a method:

1. A mockup first, often interactive.
2. A design system built from the mockup, in the way of `noi-techpark/opendatahub-vue-design`: tokens, components grouped by role, a catalog (Storybook) that exercises every component and state.
3. Once the system is locked, the owner and the agent iterate on the user experience.
4. When a UI/UX designer delivers a Figma file, it is the best input. It is optional.

What is missing today:

- References reach agents as text, never as images. An agent fetching a reference site gets converted markdown with no colors, type or layout, so it paraphrases and drifts to the generic default.
- No record of UI and UX decisions.
- The mockup drifts from the app. Clankyard tried whole-screen screenshot baselines and dropped them: they were slow, tied to one platform, and meaningless, because every wording change re-recorded them.
- Nothing keeps mockup, design system and app in step when features change. The agent must do and check this itself.

## Goals

1. One shared method for every product with a UI, whatever its stack.
2. References are images in the repository, each with what to take from it and what to avoid. Every design step opens them.
3. UI and UX are separate passes. The UI mockup sets the direction and the primitives. The UX pass discovers the journeys, wireframes them and gets them accepted.
4. The mockup is never retired. It grows with the app and, with its journey notes, is the record of UI and UX decisions.
5. One token source per product, in one format for every stack.
6. Mockup and app cannot drift in look: they render the same display parts, and the token lint runs inside the repository's normal check.
7. The end of each stage is reviewed by a different model, against the target, with the images open.
8. It works in every coding tool the owner uses, and it is delivered and updated by agent-kit.
9. Light machinery. A change with no visual or UX part costs nothing extra: no skill loads and no check adds time. Process lives in skills, which load only when a design stage runs.

## Non-goals

- One component library shared across products. Each product keeps its own look. Shared parts across frameworks appear only when one product spans several frameworks.
- A hosted design tool or service. Files in git, commands on the developer's machine.
- Inventing taste. The method carries the team's taste (references, mockup choices, Figma) to the agent.
- Converting a whole existing app at once. Screens move to the design system one journey at a time.
- Figma tooling. The method keeps a slot for it (below); nothing is built for it now.

## Anti-goals

- Whole-screen pixel baselines in the check.
- Any change to the generic kit text or its size budget in repositories without a UI.
- A review that opens no image.
- Steps that the method does not name. An agent follows the stages in order and does not anticipate later ones.
- Bookkeeping checks: hand-kept lists, mandatory log lines, or a signoff rule on every UI change.
- A fixed screen list from the UI mockup. Screens come out of the UX pass and may change there.

## Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| A. An optional design module inside agent-kit | Reuses the kit's install, update and drift checks, so an improvement reaches every product with one `update`. The kit repository grows. | Chosen by the owner. |
| B. A separate design-kit repository with its own installer | Cleanest separation. Duplicates the install, update and drift machinery; two kits must stay compatible. | Rejected. |
| C. Starter templates per stack, copied once | Fastest start. Improvements never flow back, so products diverge again. | Rejected. |

Earlier, rejected as the whole answer: one stronger design skill (Anthropic's `frontend-design` or a community anti-slop skill). A skill alone stores nothing, gates nothing and checks nothing, and the owner's single-skill attempts did not raise quality. Such skills are useful inside the method: as taste guidance at the mockup stage and as a checklist in the review.

Stack tooling (Storybook, Style Dictionary, the image script, the token lint): the owner chose that the kit ships no dependencies. The `design-system` skill installs the tooling in the repository, following one adapter page per stack that names the tools and their versions. Rejected: per-stack templates with pinned npm dependencies inside the kit, which the kit would have to keep updated.

## The method

Five stages. Each has one skill. A stage starts only when the stage before it is approved.

`design/status.md` holds each stage's state, who approved it and the date. Every design skill reads it first and refuses to run a stage whose previous stage is not approved. Any team member may approve (for Spot, the maintainer).

### 1. References

Input: links, app names, screenshots and Figma frames from the owner, the maintainer or the team.

- The skill first writes `design/brief.md` with the person: what the product is, for whom, three to five traits in plain words, what it must not look like, platforms and viewports.
- Web pages are captured as images at the brief's viewports. Apps are captured from the store listing screenshots or from the team's phone screenshots. A link alone is not a reference.
- `design/references/README.md` has one row per image: file, source, date, take (what to borrow: a type scale, a spacing rhythm, a way to show a list), avoid. "Nice" is not a take.
- The skill opens every image it lists. When a name is ambiguous (two apps share a name), it asks the person who gave it.
- Done when the brief's owner approves the set. The skill refuses to start the mockup with fewer than five annotated images.

### 2. UI mockup: direction and primitives

- The agent builds two or three directions that differ on a stated axis (type, density, color, layout). Each is a clickable HTML prototype of the same two or three representative screens with real content. It screenshots them and shows them next to the references.
- The mockup sets the look: color, type scale, spacing, shape, motion, and the primitives (buttons, inputs, cards, list rows, navigation, sheets). It does not fix the screen list or the flows.
- The owner picks or mixes. The choice is an ADR in `docs/adr/`.
- The chosen direction becomes mockup v1 in `design/mockup/`. If a designer delivers Figma, exported frames become images in `design/mockup/` and the Figma link goes in `DESIGN.md`.

### 3. Design system

- `design/tokens.json` in the W3C design-token format (DTCG). Style Dictionary builds the files for the stack. UI code reads only the built files.
- The primitives from the mockup become components per the stack adapter, grouped by role as in opendatahub-vue-design. Each has catalog entries for its variants and states: empty, loading, error, long text, disabled, focus.
- The catalog builds to a static site that anyone can open without running the app.
- Done when the owner approves the catalog against the mockup. From here on, the catalog is the living mockup; the HTML from stage 2 stays as history.

### 4. UX pass: journeys, wireframes, acceptance

One journey at a time, for a new feature and for an existing screen that changes.

1. Discover: with the person, write `design/journeys/<journey>.md`: who, goal, steps, edge cases, acceptance criteria.
2. Wireframe: compose the journey's screens from design-system components as display parts (they draw only from their inputs) with sample data, and add a catalog flow story for the journey. Screens may be added, merged or dropped here.
3. Accept: the person walks the flow story and approves it. Each decision goes in the journey file's decision log: date, decision, why, rejected option, who decided. A direction-level decision is an ADR.
4. Wire: only after acceptance, the agent writes the data part that loads data and passes it to the display parts.

The app and the catalog render the same display parts, so their look cannot drift. A planned screen may exist as display part, story and journey before it has a data part.

The agent updates the journey file as part of this stage; no check enforces it. A decision log holds only real decisions.

Existing apps convert gradually. The token lint's own configuration lists the converted screens. A visual change to an unconverted screen runs that screen's journey through this stage first.

### 5. Review

Runs once at the end of stage 2, stage 3 and each accepted journey in stage 4, not on every change. It is the most expensive step in tokens.

- The agent renders what the stage produced (mockup directions, catalog entries, flow stories) at the brief's viewports.
- A different model gets the images, the target (Figma frames, else the approved stories and the references), the brief, the tokens and the journey file. It reviews against a fixed rubric: hierarchy, alignment and spacing rhythm, type scale, color use against tokens, states, consistency with neighboring screens, copy, and a checklist of generated-design tells.
- In Claude Code, the reviewer is a subagent on another model. In Codex, it is `codex exec` with the images attached. With one model only, the review runs in a fresh session, is labeled "same-model review" and does not block.
- Output follows `REVIEW.md` priorities. Every finding names an image and a region. A review that names no image is void.

## Stack adapters

| Stack | Components | Catalog | Images for review | Token output |
|---|---|---|---|---|
| Next.js / React | React | Storybook | Storybook + Playwright | CSS variables |
| Vue | Vue | Storybook | Storybook + Playwright | CSS variables |
| React Native (Spot) | React Native | Storybook for React Native, run on web | Playwright on the web build | TypeScript module |
| Android | Jetpack Compose | Compose previews + Showkase | Roborazzi | Kotlin |
| iOS | SwiftUI | SwiftUI previews | swift-snapshot-testing | Swift |
| Several frameworks in one product | Web components (Lit) | Storybook | Storybook + Playwright | CSS variables |

Each row is an adapter page in the kit: tools, versions, setup commands, token lint, how a display part is written. The adapter is chosen at install and recorded in `DESIGN.md`.

The kit ships every page as a stub: the row above and the section headings. No page is written ahead of a real setup. When the chosen page is a stub, the `design-system` skill sets the tooling up in the repository first, then writes the page from what worked and copies it back to agent-kit. For React Native, the Spot pilot does this.

## What the module installs

`agent-kit init --with design` (or `update --with design` on a repository already set up) adds:

- `DESIGN.md`: a short method (kit block) that points to the skills, and the repository's own sections: stack adapter, catalog command, image command, where the mockup lives, Figma link if any, token lint command.
- `AGENTS.md`: one line in a kit block, present only with the module, pointing to `DESIGN.md`.
- Five skills in `.agents/skills/` and `.claude/skills/`, in the repository only: `design-references`, `design-mockup`, `design-system`, `design-ux`, `design-review`.
- The adapter page for the chosen stack, and `scripts/design-check`.
- Scaffold, created once and then owned by the repository: `design/status.md`, `design/brief.md`, `design/references/README.md`, `design/journeys/`.
- `.agent-kit.json` records the module, so `check` and `update` cover its files.

A repository without the module gets none of this, and its `AGENTS.md` is unchanged. The kit stays free of npm dependencies.

## Checks

Two, both cheap and both rules, not pixels.

- `scripts/design-check`, installed only with the module and called by `kit-check` when it exists: every image in `design/references/` has a row in its `README.md`, every row names an existing image, every row has a take. It runs in milliseconds.
- The token lint, set up by the `design-system` skill, runs inside the repository's normal check. It fails on a raw color, size or font in a converted screen.

No signoff rule and no check on journey files: keeping them in step is a step of the `design-ux` skill.

## Pilot: Spot

The build ends when the module installs cleanly and its tests pass. The Spot pilot is the next phase: Spot (React Native, Expo SDK 54, web export) then runs every stage once, through the skills only.

- References from the maintainer: "Luma" (a longevity app), "Miora" and bear.inc. Luma and Miora each match several apps, so stage 1 asks the maintainer which ones.
- `design/tokens.json` generates `src/theme`, so unconverted screens keep working with the new values.
- Stage 3 writes the React Native adapter page from the setup that worked, and copies it back to agent-kit.
- The first UX pass covers one or two journeys, chosen with the maintainer in stage 4.
- Spot has no standard lint for raw values in `StyleSheet.create`; the `design-system` skill adds a small rule of its own, scoped to the converted screens.
- The pilot passes when the maintainer prefers the stage-2 mockup and the stage-4 screens to the current screens, side by side, and every step ran through a skill without work outside the stages.
- What the pilot teaches changes the module before any other product adopts it.

## Left to the builder

- Wording of the skills, the rubric and `DESIGN.md`.
- The checklist of generated-design tells: pick one established catalog (for example `unslop-ui`), check its license, and vendor or reference it.
