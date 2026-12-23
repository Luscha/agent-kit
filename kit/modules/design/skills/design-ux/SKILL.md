---
name: design-ux
description: Stage 4 of the design method. Take one journey from discovery to wireframe, acceptance and wiring. Use for a new feature, or for an existing screen with a visual or UX change.
---

# Design UX (stage 4)

One journey at a time. A visual change to a screen that is not yet in the design system goes through this stage first.

1. Read `design/status.md`. Stop when stage 3 is not `approved`.
2. Discover. With the person, write `design/journeys/<journey>.md` in the shape of `design/journeys/README.md`: who, goal, steps, edge cases, acceptance criteria. List each fact that the product cannot give today under `Gaps`, starting with "Proposed:". Set `State: discovered`.
3. Wireframe. Compose the screens of the journey from the display parts, with sample data. Add the journey to the journey player: its steps, its entry in the registry, and one browser test. Follow the `Journey player` section of `DESIGN.md` and the adapter page. Add, merge or drop screens as the journey needs. List the screens in the journey file. Set `State: wireframed`.
4. Run the `design-review` skill on the journey player.
5. Accept. The person walks the journey in the player and approves it. Only their words count. Log each real decision in the journey file: date, decision, why, rejected option, who. A decision about the direction of the product is an ADR (`new-adr` skill). Set `State: accepted`.
6. Wire. Only after acceptance, write the data part that loads data and passes it to the display parts. The app and the player render the same display parts. Set `State: wired`.
7. Add each converted screen to the scope of the token lint.
8. Update the journey file in the same change: the state, the screens and the decision log. No check enforces this. You do.
