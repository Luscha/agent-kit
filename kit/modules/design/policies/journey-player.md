## Journey player

The journey player is how stage 4 shows a journey. The person walks it in the running app's own build, at a design route of the app. The catalog stays a static site; the player is not part of it.

The player:

- Shows one screen at a time. The screen fills the window and looks as the app shows it.
- Has a small bar: the name of the journey, the number and title of the step, a list of steps, previous and next, a phone or desktop size, and a light or dark theme.
- Names the journey in a menu of every journey, with the state of each.
- Turns the steps with the arrow keys, unless a field or a menu has the focus.
- Keeps the journey, the step, the size and the theme in the address. A person can link to one step.

Each step has:

- A title.
- The edge case it shows.
- The numbers of the acceptance criteria it serves.
- A note. A fact that the product cannot give today is never drawn as true. The note starts with "Proposed:", and the `Gaps` list of the journey file holds it.

Rules for the screens:

- Every control moves to the step it leads to, or says that it leads out of the journey.
- A dialog step names the step that it opens over. Cancel returns there.
- A screen uses the display parts that the app renders when it is wired, with sample data. Acceptance then tests the real parts.
- All steps share one sample world. A person, a count, a name or a state reads the same on every step that shows it. The signed-in person of the frame is the person that the words name.
- Sample data stresses the layout. Short and long values sit side by side in every column: names, paths, counts, lists. The journey file says what a long value does: it wraps, or it is cut with the full value reachable.
- A rule about who may do what comes from the code. The journey file has a "Facts from the code" table that cites the place for each rule. Every page says the same rule.

Rules for the checks:

- A registry lists each journey with its state: `discovered`, `wireframed`, `accepted` or `wired`.
- A test fails when the state in the registry is not the `State:` line of the journey file. It also fails for a file with no entry and for an entry with no file.
- A browser test for each journey renders every step at both sizes. It pins the rule that the step shows.
- A browser test reads every button of every step at several widths. It fails when the text of a button does not fit.
- The review images are full-page captures of every step at both sizes. Grow the viewport until no pane scrolls, so that the end of a long page is in the image.
- Only the words of a person set `accepted`.
