# Journeys

One file per journey: `design/journeys/<journey>.md`. The person walks each journey in the journey player. Use this shape.

```markdown
# <journey>

State: discovered | wireframed | accepted | wired

## Who
## Goal
## Steps
## Edge cases
## Acceptance criteria
## Gaps

## Screens

| Id | Screen | Criteria |
|---|---|---|

## Decisions

| Date | Decision | Why | Rejected | Who |
|---|---|---|---|---|
```

- The name of the file is the id of the journey in the player and in its registry.
- `State:` is the state in the registry. A test fails when the two differ.
- `Gaps` lists each fact that the product cannot give today. Each item starts with "Proposed:". The note of the step that shows it starts the same way. A screen never draws a gap as true.
- `Screens` has one row for each step of the player: its id, what it shows, and the numbers of the acceptance criteria that it serves.
- The decision log holds real decisions only.
