## Tests

- Every bug fix lands with the test that would have caught it.
- Test behavior at the public boundary of a module, not private helpers, so the internals stay free to change.
- Tests are hermetic: temporary directories, no network beyond loopback, no real accounts, no state shared between tests.
- A wait in a test is a hang guard, never the thing the test measures. A test that needs a deadline drives an injected clock. A fixed sleep is a defect.
- A test pins a rule, not the data. Ask of every test: which general rule does this pin?
- A flaky test is a bug. Rerun a failure alone once to tell load from logic, then fix it or record it. Never ignore it.
- Speed is a feature: run the affected tests while you iterate, and the full signoff once before the merge.
