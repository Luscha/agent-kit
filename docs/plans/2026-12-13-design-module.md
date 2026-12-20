# Design module implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `agent-kit init|update --with design --stack <stack>` installs an optional, light design module: `DESIGN.md`, five design skills, one stack adapter page, the `design/` scaffold and a reference check.

**Architecture:** The module lives in `kit/modules/design/`, in the shapes the kit already uses: a template with `{{block:…}}` lines, policies, kit-owned files, scaffold and skills. One manifest option, `design` (`false` or a stack name), switches it on; `desired()` adds its items, so `check` and `update` cover them with no new drift logic. The only check is `scripts/design-check`, a module file that `kit-check` calls when it exists.

**Tech Stack:** Node 20+ ES modules, `node:test`, POSIX `sh` and `awk` (GNU, BSD and BusyBox). No npm dependencies.

**Spec:** `docs/specs/2026-12-13-design-pipeline-design.md` (approved 2026-12-13, slimmed the same day).

## Global Constraints

- Light machinery: a change with no visual or UX part costs nothing extra. No signoff rule, no check on journey files, no hand-kept lists. `scripts/signoff` does not change.
- The kit stays free of npm dependencies. The design skills install stack tooling in the product repository.
- A repository without the module is what 0.3.3 produces: same `AGENTS.md`, same files, same `kit-check` result.
- Five skills, these names: `design-references`, `design-mockup`, `design-system`, `design-ux`, `design-review`. They go to `.agents/skills/` and `.claude/skills/` of the repository only; `install()` does not change.
- Stacks: one stub page per stack in `kit/modules/design/adapters/`: `react-native`, `react`, `vue`, `android-compose`, `ios-swiftui`, `web-components`. The valid stacks are the files there. No page is written ahead of a real setup.
- Every shell rule strips carriage returns and runs on BusyBox.
- Every text file follows `policies/writing.md`. `DESIGN.md`'s method block points to the skills and stays under 3 KiB.
- Commits: semantic, with a scope, no AI attribution. agent-kit is A0: the owner authorizes commits on this branch when execution starts; push and merge stay with the owner.
- Version: `package.json` goes to `0.4.0`.

## Review Focus

1. A CRLF checkout of `design/references/README.md` gives the same result as LF. Test in Task 4.
2. Reference images with spaces in the name or an upper-case extension (`Home screen.PNG`) count as images and match their row. Test in Task 4.
3. `update --with design` on a repository with its own `DESIGN.md` or `design/` files overwrites nothing of the repository's; missing blocks are appended. Test in Task 1.
4. `update --without design` removes the kit-owned module files, skills and blocks and keeps `design/` and the repository's own `DESIGN.md` text. Test in Task 1.
5. A repository with `design/` but without `scripts/design-check` (module removed) passes `kit-check` with no design rule. Test in Task 4.

---

### Task 1: Module option, install and removal

**Files:**
- Modify: `tools/agent-kit.mjs`
- Create: `kit/modules/design/templates/DESIGN.md`
- Create: `kit/modules/design/policies/design.md` (the one-line `AGENTS.md` block), `kit/modules/design/policies/design-method.md` (block in `DESIGN.md`)
- Create: `kit/modules/design/scaffold/design/status.md`, `design/brief.md`, `design/references/README.md`, `design/journeys/README.md`
- Create: `kit/modules/design/adapters/react-native.md` with one line `# React Native` (Task 3 writes the stubs)
- Create: `kit/modules/design/skills/<name>/SKILL.md` for the five names, frontmatter only (`name`, `description`); Task 2 writes the bodies
- Test: `tools/agent-kit.test.mjs`

**Interfaces:**
- Produces: option `options.design`: `false` (default, in `DEFAULT_OPTIONS`) or a stack name. `export function designStacks(kit = KIT): string[]`: the adapter file names without `.md`, sorted.
- Produces: kit items when `options.design` is a stack: `AGENTS.md#design`, `DESIGN.md#<block>` for each `{{block:…}}` line of the module template, `docs/design/adapter.md` (body of `adapters/<stack>.md`), every file under `kit/modules/design/files/` (Task 4 adds `scripts/design-check`), and `.agents/skills/<rel>` plus `.claude/skills/<rel>` for every file under `kit/modules/design/skills/`.
- Produces: `DESIGN.md` own sections with these headings: `## Stack` (filled with `{{stack}}`), `## Commands` (catalog, images, token lint), `## Mockup` (where it lives, Figma link if any).
- Produces: CLI `--with design`, `--without design`, `--stack <stack>` on `init` and `update`.

- [ ] **Step 1: Write the failing tests**

```js
test('init without the design module gives the same repository as before', () => {
  const repo = tempRepo(); init(repo, { check: 'true' });
  assert.ok(!fs.existsSync(path.join(repo, 'DESIGN.md')));
  assert.ok(!fs.existsSync(path.join(repo, 'design')));
  assert.equal(readBlock(readText(repo, 'AGENTS.md'), 'design'), null);
  assert.ok(!fs.existsSync(path.join(repo, '.agents/skills/design-ux')));
});

test('init --with design installs the module, and check and kit-check pass', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo(); init(repo, { check: 'true', options: { design: 'react-native' } });
  assert.notEqual(readBlock(readText(repo, 'AGENTS.md'), 'design'), null);
  assert.notEqual(readBlock(readText(repo, 'DESIGN.md'), 'design-method'), null);
  assert.match(readText(repo, 'DESIGN.md'), /## Stack\n\nreact-native/);
  for (const rel of ['docs/design/adapter.md', 'design/status.md', 'design/brief.md', 'design/references/README.md',
    'design/journeys/README.md', ...['design-references', 'design-mockup', 'design-system', 'design-ux', 'design-review']
      .flatMap((s) => [`.agents/skills/${s}/SKILL.md`, `.claude/skills/${s}/SKILL.md`])]) {
    assert.ok(fs.existsSync(path.join(repo, rel)), rel);
  }
  assert.deepEqual(check(repo), { problems: [], updates: [] });
  const out = kitCheck(repo);
  assert.equal(out.status, 0, out.stdout);
});

test('init refuses an unknown stack', () => {
  assert.throws(() => init(tempRepo(), { options: { design: 'flutter' } }), /stack takes .*react-native/);
});

test('update --with design keeps a DESIGN.md and design files the repository already has', () => {
  const repo = tempRepo(); init(repo);
  fs.mkdirSync(path.join(repo, 'design'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'DESIGN.md'), '# Design\n\nOur own notes.\n');
  fs.writeFileSync(path.join(repo, 'design/brief.md'), 'Our brief.\n');
  update(repo, { options: { design: 'react-native' } });
  assert.match(readText(repo, 'DESIGN.md'), /Our own notes\./);
  assert.notEqual(readBlock(readText(repo, 'DESIGN.md'), 'design-method'), null);
  assert.equal(readText(repo, 'design/brief.md'), 'Our brief.\n');
  assert.deepEqual(check(repo), { problems: [], updates: [] });
});

test('update --without design removes what the kit owns and keeps what the repository owns', () => {
  const repo = tempRepo(); init(repo, { options: { design: 'react-native' } });
  update(repo, { options: { design: false } });
  assert.equal(readBlock(readText(repo, 'AGENTS.md'), 'design'), null);
  assert.equal(readBlock(readText(repo, 'DESIGN.md'), 'design-method'), null);
  assert.match(readText(repo, 'DESIGN.md'), /## Commands/);
  assert.ok(!fs.existsSync(path.join(repo, '.claude/skills/design-ux')));
  assert.ok(!fs.existsSync(path.join(repo, 'docs/design/adapter.md')));
  assert.ok(fs.existsSync(path.join(repo, 'design/status.md')));
  assert.deepEqual(check(repo), { problems: [], updates: [] });
});

test('changing the stack replaces the adapter page', () => {
  const kit = tempKit();
  fs.writeFileSync(path.join(kit, 'kit/modules/design/adapters/vue.md'), '# Vue\n');
  const repo = tempRepo(); init(repo, { options: { design: 'react-native' } }, kit);
  update(repo, { options: { design: 'vue' } }, kit);
  assert.equal(readText(repo, 'docs/design/adapter.md'), '# Vue\n');
});
```

Import `designStacks` in the test file. Extend the existing budget test: the kit blocks of a new `AGENTS.md` with `design: 'react-native'` also stay within 12288 bytes.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test`
Expected: the six new tests FAIL; the 23 existing tests PASS.

- [ ] **Step 3: Implement**

In `tools/agent-kit.mjs`:
- `policy(kit, name, dir = 'policies')`, `templateBlocks(kit, file, dir = 'kit/templates')`, `renderTemplate(..., dir)`: a directory parameter, so the module reuses them with `kit/modules/design/...`.
- `desired(kit, options)` adds the module items listed under Interfaces when `options.design` is truthy.
- `addModuleFiles(kit, repo, options, report)`: when the module is on, writes `DESIGN.md` from the module template (vars `{ stack }`) if it is missing, and each missing module scaffold file. `init` and `update` call it before they walk `desired()`.
- `init` inserts every enabled `AGENTS.md` block the rendered template lacks (today it only does this for an adopted `AGENTS.md`); this is how `AGENTS.md#design` gets in.
- `init` and `update` throw `stack takes <designStacks().join(', ')>` for a stack with no adapter page.
- `parseArgs`: `--with design` without `--stack` throws `--with design needs --stack <stack>`; `--without design` sets `design: false`. Update `USAGE`.
- Add `scripts/design-check` to `EXECUTABLE`.

`update` needs no other change: an item no longer wanted is removed, a missing block is inserted.

Text (wording is the implementer's, under the writing policy):
- `policies/design.md`: one line: this repository has a UI; before visual or UX work, read `DESIGN.md` and use the design skills.
- `policies/design-method.md`: the five stages in one line each, each naming its skill; the gate (`design/status.md`; any team member approves; only a person's words set `approved`); review only at the end of a stage; a change with no visual or UX part needs none of this. Under 3 KiB.
- `scaffold/design/status.md`: table `| Stage | State | Approved by | Date |`, rows `1. References`, `2. UI mockup`, `3. Design system`, state `not started`; one line names the states `not started`, `in progress`, `awaiting approval`, `approved`; one line says the UX pass is tracked in each journey file.
- `scaffold/design/brief.md`: headings for product, for whom, traits (three to five), must not look like, platforms and viewports; each with `TODO`.
- `scaffold/design/references/README.md`: table `| File | Source | Date | Take | Avoid |`, no rows; two lines: the file column is the path under `design/references/`; "nice" is not a take.
- `scaffold/design/journeys/README.md`: the shape of a journey file: `# <journey>`, `State:` (`discovered`, `wireframed`, `accepted`, `wired`), Who, Goal, Steps, Edge cases, Acceptance criteria, Screens, and a decision log `| Date | Decision | Why | Rejected | Who |` for real decisions only.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test`
Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add tools kit/modules
git commit -m "feat(design): optional design module, installed with --with design --stack and removed with --without design"
```

### Task 2: The five design skills

**Files:**
- Modify: `kit/modules/design/skills/{design-references,design-mockup,design-system,design-ux,design-review}/SKILL.md`
- Create: `kit/modules/design/skills/design-review/tells.md`
- Test: `tools/agent-kit.test.mjs`

**Interfaces:**
- Consumes: the file shapes from Task 1 and `docs/design/adapter.md`.

- [ ] **Step 1: Write the failing test**

```js
test('every design skill reads the gate first and names its stage', () => {
  const dir = path.join(KIT, 'kit/modules/design/skills');
  const stage = { 'design-references': /stage 1/i, 'design-mockup': /stage 2/i, 'design-system': /stage 3/i,
    'design-ux': /stage 4/i, 'design-review': /stage 5/i };
  for (const [name, re] of Object.entries(stage)) {
    const text = fs.readFileSync(path.join(dir, name, 'SKILL.md'), 'utf8');
    assert.match(text, new RegExp(`^---\\nname: ${name}\\ndescription: .+\\n---\\n`), name);
    assert.match(text, re, name);
    assert.match(text, /design\/status\.md/, `${name} must read the gate`);
  }
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npm test`
Expected: FAIL on the first skill, which has no body yet.

- [ ] **Step 3: Write the skills**

Each skill: numbered steps; the first reads `design/status.md` and stops when the stage before is not `approved`; the last sets its stage to `awaiting approval` and asks a person. Contents per the spec, section "The method":
- `design-references` (stage 1): write the brief with the person; capture web pages with `npx playwright screenshot --viewport-size=<w>,<h> --full-page <url> <file>` (`npx playwright install chromium` once, or `--channel msedge|chrome`); app references from store screenshots or the team's phone screenshots; one README row per image; open every image; ask when a name is ambiguous; at least five annotated images.
- `design-mockup` (stage 2): two or three directions on a stated axis, the same two or three representative screens with real content, clickable HTML in `design/mockup/<direction>/`; screenshots next to the references; sets look and primitives, not the screen list; the choice is an ADR (`new-adr` skill); Figma frames become images in `design/mockup/`. Use the `frontend-design` skill as taste guidance when it is available.
- `design-system` (stage 3): read `docs/design/adapter.md`. If the page is a stub, set the tooling up in the repository, prove it runs, then fill the page from what worked (tools, versions, commands, display part, images, token lint) and give the person the filled page to copy back to agent-kit. Then: `design/tokens.json` in DTCG; Style Dictionary output; primitives as components grouped by role, catalog entries for each state the spec lists; the token lint inside the repository's normal check, scoped to converted screens in its own configuration; fill `## Commands`; static catalog build.
- `design-ux` (stage 4): one journey at a time: discover, wireframe as display parts with sample data and a flow story, accept, then wire. Update the journey file in the same change: state, screens, and a log entry for each real decision. Add a converted screen to the token lint's scope. An unconverted screen with a visual change goes through this first.
- `design-review` (stage 5): runs once at the end of stage 2, stage 3 and each accepted journey, not on every change. Render what the stage produced at the brief's viewports; give images, target, brief, tokens and journey to a different model (Claude Code: a subagent on another model; Codex: `codex exec` with the images; one model only: a fresh session labeled "same-model review", not blocking); the rubric from the spec plus `tells.md`; findings in `REVIEW.md` priorities, each naming an image and a region.

`tells.md`: pick one established catalog of generated-design tells (candidates: `unslop-ui`, samber's `frontend-design-deslop`, `no-slop-ui`; find their repositories). Check the license with `gh api repos/<owner>/<repo> --jq .license.spdx_id`. If it is MIT, Apache-2.0 or BSD, vendor the list with its source URL and license line at the top. Otherwise write the URL and tell the reviewer to read it. Report which one and why.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test`
Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add kit/modules/design/skills tools/agent-kit.test.mjs
git commit -m "feat(design): the five design skills, one per stage, each gated by design/status.md"
```

### Task 3: Stub adapter pages

**Files:**
- Modify: `kit/modules/design/adapters/react-native.md`
- Create: `kit/modules/design/adapters/{react,vue,android-compose,ios-swiftui,web-components}.md`
- Test: `tools/agent-kit.test.mjs`

- [ ] **Step 1: Write the failing test**

```js
test('every adapter page has the sections the design-system skill fills', () => {
  const sections = ['## Tools', '## Tokens', '## Components and display parts', '## Catalog', '## Images for review', '## Token lint'];
  assert.deepEqual(designStacks(), ['android-compose', 'ios-swiftui', 'react', 'react-native', 'vue', 'web-components']);
  for (const stack of designStacks()) {
    const text = fs.readFileSync(path.join(KIT, `kit/modules/design/adapters/${stack}.md`), 'utf8');
    for (const s of sections) assert.ok(text.includes(`${s}\n`), `${stack}: ${s}`);
  }
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npm test`
Expected: FAIL: five stacks are missing.

- [ ] **Step 3: Write the stubs**

Each page: a title, the line `Status: stub. The design-system skill fills this page from the first setup that works.`, then the six headings, each with the matching cell of the spec's adapter table and nothing more. No versions, no commands.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test`
Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add kit/modules/design/adapters tools/agent-kit.test.mjs
git commit -m "docs(design): stub adapter pages for six stacks, filled by the first real setup"
```

### Task 4: The reference check

**Files:**
- Create: `kit/modules/design/files/scripts/design-check`
- Modify: `kit/files/scripts/kit-check` (call `design-check` when it exists), `kit/files/scripts/.gitattributes` (`design-check text eol=lf`)
- Test: `tools/agent-kit.test.mjs`

**Interfaces:**
- Produces: `sh scripts/design-check`, exit 1 on a failure, messages prefixed `design-check: `:
  - `design/references/<file> has no row in design/references/README.md`
  - `design/references/README.md names <file>, which does not exist`
  - `design/references/README.md row <file> has no take`
- Produces: `kit-check` runs `sh scripts/design-check` when the file exists, and fails when it fails.

- [ ] **Step 1: Write the failing tests**

```js
const row = (...cells) => `| ${cells.join(' | ')} |\n`;
const designRepo = () => { const r = tempRepo(); init(r, { check: 'true', options: { design: 'react-native' } }); return r; };

test('design-check matches reference images and README rows, with CRLF and odd names', { skip: !hasSh && 'no sh' }, () => {
  const repo = designRepo();
  const refs = path.join(repo, 'design/references');
  fs.writeFileSync(path.join(refs, 'Home screen.PNG'), 'x');
  fs.writeFileSync(path.join(refs, 'b.jpg'), 'x');
  fs.writeFileSync(path.join(refs, 'a.webp'), 'x');
  const readme = path.join(refs, 'README.md');
  fs.writeFileSync(readme, (fs.readFileSync(readme, 'utf8')
    + row('`Home screen.PNG`', 'bear.inc', '2026-12-13', 'Large serif headings', 'Stock photos')
    + row('gone.png', 'x', '2026-12-13', 'Card rhythm', '-')
    + row('b.jpg', 'x', '2026-12-13', ' ', '-')).replace(/\n/g, '\r\n'));
  const out = kitCheck(repo);
  assert.equal(out.status, 1);
  assert.match(out.stdout, /README.md names gone.png, which does not exist/);
  assert.match(out.stdout, /row b.jpg has no take/);
  assert.match(out.stdout, /design\/references\/a.webp has no row/);
  assert.doesNotMatch(out.stdout, /Home screen.PNG has no row/);
});

test('without the module, a design folder adds no rule to kit-check', { skip: !hasSh && 'no sh' }, () => {
  const repo = designRepo();
  update(repo, { options: { design: false } });
  fs.writeFileSync(path.join(repo, 'design/references/a.webp'), 'x');
  const out = kitCheck(repo);
  assert.equal(out.status, 0, out.stdout);
});
```

Add `scripts/design-check` to the shell files of the CRLF-clone test when the repository has the module.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test`
Expected: the first test FAILS (no `design-check`); all others PASS.

- [ ] **Step 3: Implement**

- `design-check`: `#!/bin/sh`, `set -u`, `cd` to the top level as `kit-check` does. Exit 0 when `design/references` does not exist. Images: `find design/references -type f` minus `README.md`, extensions `png jpg jpeg webp gif avif` in any case, read line by line so spaces work, paths relative to `design/references/`. Rows: `tr -d '\r' < README.md | awk -F'|'`, a row has `NF >= 7`; skip the header row (`File`) and the `---` separator; trim spaces and backticks from cells; column 2 is the file, column 5 the take.
- `kit-check`: before the final status line, `[ -f scripts/design-check ] && { sh scripts/design-check || status=1; }`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test`
Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add kit/modules/design/files kit/files/scripts tools/agent-kit.test.mjs
git commit -m "feat(design): design-check matches reference images with their README rows; kit-check runs it when the module is installed"
```

### Task 5: Docs, version and a clean install

**Files:**
- Modify: `README.md`, `package.json`

- [ ] **Step 1: Update the README**

Add `kit/modules/` to the layout table; a short section "Design module": the install command, what it adds, the stacks and that their pages start as stubs, and that it adds no step to a change with no visual or UX part. Add `--with design --stack <stack>` and `--without design` to the `init` and `update` lines.

- [ ] **Step 2: Bump the version**

`package.json` `version` to `0.4.0`.

- [ ] **Step 3: Install into a scratch repository and walk it**

In a new temporary directory outside the kit: `git init`, then `node <kit>/tools/agent-kit.mjs init . --name Demo --check true --with design --stack react-native`, then `sh scripts/kit-check`, then `node <kit>/tools/agent-kit.mjs check .`.
Expected: `kit-check: ok` (TODO warnings allowed) and `up to date`. Read `DESIGN.md`, `design-system/SKILL.md` and the adapter page as a new agent would, and fix what is unclear.

Run: `npm test`
Expected: all tests PASS.

- [ ] **Step 4: Commit**

```bash
git add README.md package.json
git commit -m "docs(design): README for the design module chore(kit): version 0.4.0"
```

After Task 5: an adversarial review of the whole branch diff by another model, against the spec and this plan, before the owner decides on push and merge.
