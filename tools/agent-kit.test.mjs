import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { check, composeGlobal, designStacks, init, install, KIT, readBlock, update } from './agent-kit.mjs';

const hasSh = spawnSync('sh', ['-c', 'exit 0']).status === 0;

function tempRepo(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-kit-repo-'));
  execFileSync('git', ['init', '-q', dir]);
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}

function tempKit() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-kit-kit-'));
  for (const sub of ['policies', 'kit', 'skills', 'personal', 'package.json']) {
    fs.cpSync(path.join(KIT, sub), path.join(dir, sub), { recursive: true });
  }
  return dir;
}

const readText = (repo, rel) => fs.readFileSync(path.join(repo, rel), 'utf8');

function kitCheck(repo, env = {}) {
  return spawnSync('sh', ['scripts/kit-check'], { cwd: repo, encoding: 'utf8', env: { ...process.env, ...env } });
}

// A person who runs kit-check: their user name and their home folder as sh sees it.
function person(user) {
  const env = { USER: user, USERNAME: user, HOME: fs.mkdtempSync(path.join(os.tmpdir(), `agent-kit-home-${user}-`)) };
  const home = spawnSync('sh', ['-c', 'printf %s "$HOME"'], { encoding: 'utf8', env: { ...process.env, ...env } }).stdout;
  return { env, home };
}

function commitMsg(repo, message) {
  const file = path.join(repo, 'MSG');
  fs.writeFileSync(file, message);
  return spawnSync('sh', ['.githooks/commit-msg', file], { cwd: repo, encoding: 'utf8' }).status;
}

test('init gives an empty repository every kit file, and kit-check passes', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  const report = init(repo, { name: 'Demo', autonomy: 'A1' });
  assert.deepEqual(report.conflicts, []);
  const agents = readText(repo, 'AGENTS.md');
  assert.match(agents, /^# Demo\n/);
  assert.match(agents, /## Autonomy: A1/);
  assert.notEqual(readBlock(agents, 'quality-bar'), null);
  assert.equal(readText(repo, 'CLAUDE.md'), '@AGENTS.md\n');
  for (const rel of ['REVIEW.md', 'docs/GLOSSARY.md', 'docs/adr/README.md', 'docs/adr/0000-template.md',
    '.agents/skills/done-check/SKILL.md', '.claude/skills/done-check/SKILL.md', '.agent-kit.json']) {
    assert.ok(fs.existsSync(path.join(repo, rel)), rel);
  }
  assert.deepEqual(check(repo), { problems: [], updates: [] });
  const result = kitCheck(repo);
  assert.equal(result.status, 0, result.stdout);
});

test('init moves the rules of an existing CLAUDE.md into AGENTS.md', () => {
  const repo = tempRepo({ 'CLAUDE.md': '# Legacy\n\nNever touch the billing table.\n' });
  init(repo);
  const agents = readText(repo, 'AGENTS.md');
  assert.match(agents, /Never touch the billing table\./);
  assert.notEqual(readBlock(agents, 'header'), null);
  assert.ok(agents.indexOf('agent-kit:begin header') > agents.indexOf('# Legacy'));
  assert.equal(readText(repo, 'CLAUDE.md'), '@AGENTS.md\n');
});

test('init does not take over a file the project already owns', () => {
  const repo = tempRepo({ '.githooks/commit-msg': '#!/bin/sh\nexit 0\n' });
  const report = init(repo);
  assert.ok(report.conflicts.some((c) => c.startsWith('.githooks/commit-msg')));
  assert.equal(readText(repo, '.githooks/commit-msg'), '#!/bin/sh\nexit 0\n');
});

test('a block edited by hand is reported by check and by kit-check', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo);
  const file = path.join(repo, 'AGENTS.md');
  fs.writeFileSync(file, readText(repo, 'AGENTS.md').replace('Do not overfit.', 'Overfit when in a hurry.'));
  assert.deepEqual(check(repo).problems, ['AGENTS.md#quality-bar: edited in this repository']);
  const result = kitCheck(repo);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /AGENTS.md#quality-bar was edited/);
});

test('update replaces untouched blocks, keeps edited ones, and never touches project text', () => {
  const kit = tempKit();
  const repo = tempRepo();
  init(repo, {}, kit);
  const agentsFile = path.join(repo, 'AGENTS.md');
  const projectLine = 'Refunds go through the support desk only.';
  fs.writeFileSync(agentsFile, readText(repo, 'AGENTS.md')
    .replace('TODO: what a capable newcomer would get wrong here.', projectLine)
    .replace('No praise, no softening.', 'Be kind.'));

  for (const name of ['quality-bar', 'challenge']) {
    const p = path.join(kit, 'policies', `${name}.md`);
    fs.writeFileSync(p, `${fs.readFileSync(p, 'utf8')}- A new rule for ${name}.\n`);
  }
  assert.ok(check(repo, kit).updates.includes('AGENTS.md#quality-bar: changed in the kit'));

  const report = update(repo, {}, kit);
  const agents = readText(repo, 'AGENTS.md');
  assert.match(readBlock(agents, 'quality-bar'), /A new rule for quality-bar/);
  assert.match(readBlock(agents, 'challenge'), /Be kind\./);
  assert.doesNotMatch(readBlock(agents, 'challenge'), /A new rule for challenge/);
  assert.ok(report.conflicts.some((c) => c.startsWith('AGENTS.md#challenge')));
  assert.match(agents, new RegExp(projectLine));
  assert.deepEqual(check(repo, kit).problems, ['AGENTS.md#challenge: edited in this repository']);
});

test('turning an option off removes its block on update', () => {
  const repo = tempRepo();
  init(repo);
  assert.notEqual(readBlock(readText(repo, 'AGENTS.md'), 'commit-attribution'), null);
  update(repo, { options: { humanOnlyCommits: false } });
  assert.equal(readBlock(readText(repo, 'AGENTS.md'), 'commit-attribution'), null);
  assert.deepEqual(check(repo), { problems: [], updates: [] });
});

test('kit-check accepts a CRLF checkout of the managed text', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo);
  for (const rel of ['AGENTS.md', 'REVIEW.md', 'docs/adr/0000-template.md']) {
    const file = path.join(repo, rel);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/\n/g, '\r\n'));
  }
  const result = kitCheck(repo);
  assert.equal(result.status, 0, result.stdout);
});

test('kit-check refuses personal paths and a CLAUDE.md with rules', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo);
  const agents = path.join(repo, 'AGENTS.md');
  fs.writeFileSync(agents, readText(repo, 'AGENTS.md').replace('TODO: one line per top-level folder that an agent must know.',
    'Run C:\\Users\\someone\\tools\\x.ps1 first.'));
  fs.writeFileSync(path.join(repo, 'CLAUDE.md'), '@AGENTS.md\nAlso be careful.\n');
  const result = kitCheck(repo, person('someone').env);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /AGENTS.md holds a personal or temporary path/);
  assert.match(result.stdout, /CLAUDE.md must hold only the line @AGENTS.md/);
});

test('commit-msg enforces the format and the attribution rule only when enabled', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo);
  assert.equal(commitMsg(repo, 'feat(auth): refuse an expired invite\n'), 0);
  assert.equal(commitMsg(repo, 'update stuff\n'), 1);
  assert.equal(commitMsg(repo, 'fix: no scope\n'), 1);
  assert.equal(commitMsg(repo, 'fix(api): ok\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n'), 1);
  assert.equal(commitMsg(repo, 'fix(api): ok\n\nCo-Authored-By: Jane Doe <jane@example.com>\n'), 0);
  assert.equal(commitMsg(repo, 'Merge branch main\n'), 0);
  update(repo, { options: { semanticCommits: false, humanOnlyCommits: false } });
  assert.equal(commitMsg(repo, 'update stuff\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n'), 0);
});

test('install only compares until asked to write, then backs up what it replaces', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-kit-home-'));
  fs.mkdirSync(path.join(home, '.claude'));
  fs.writeFileSync(path.join(home, '.claude', 'CLAUDE.md'), 'old rules\n');
  const rows = install({ home, platform: 'linux' });
  assert.equal(rows.find((r) => r.path === '~/.claude/CLAUDE.md').state, 'differs');
  assert.equal(fs.readFileSync(path.join(home, '.claude', 'CLAUDE.md'), 'utf8'), 'old rules\n');
  assert.ok(!fs.existsSync(path.join(home, '.codex')));

  install({ home, platform: 'linux', write: true });
  assert.equal(fs.readFileSync(path.join(home, '.claude', 'CLAUDE.md'), 'utf8'), composeGlobal(KIT, 'linux'));
  assert.ok(fs.readdirSync(path.join(home, '.claude')).some((f) => f.startsWith('CLAUDE.md.bak-')));
  assert.ok(install({ home, platform: 'linux' }).every((r) => r.state === 'same'));
});

test('the global file holds the Windows notes only on Windows', () => {
  assert.match(composeGlobal(KIT, 'win32'), /## Windows machine notes/);
  assert.doesNotMatch(composeGlobal(KIT, 'linux'), /## Windows machine notes/);
});

test('the kit itself holds no personal or temporary paths', () => {
  const personal = /\/Users\/[A-Za-z0-9._-]+\/|[A-Za-z]:[\\/]Users[\\/][A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+\/|\/private\/tmp\/|[\\/]scratchpad[\\/]/;
  const skip = new Set(['kit/files/scripts/kit-check', 'tools/agent-kit.test.mjs']);
  const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: KIT, encoding: 'utf8' })
    .split('\n').filter((f) => f && !skip.has(f));
  assert.ok(tracked.length > 10, 'the kit must be a git repository');
  const hits = tracked.filter((f) => personal.test(fs.readFileSync(path.join(KIT, f), 'utf8')));
  assert.deepEqual(hits, []);
});

function signoffRepo({ check, e2e } = {}) {
  const origin = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-kit-origin-'));
  execFileSync('git', ['init', '-q', '--bare', origin]);
  const repo = tempRepo();
  init(repo, { check, e2e });
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
  git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'chore(kit): init');
  git('remote', 'add', 'origin', origin);
  git('push', '-q', 'origin', 'HEAD:refs/heads/main');
  git('branch', '-M', 'main');

  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-kit-bin-'));
  const log = path.join(bin, 'gh.log');
  fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/sh\ncase "$1" in\n  repo) echo owner/demo ;;\n  api) echo "$@" >> '${log.replace(/\\/g, '/')}' ;;\nesac\n`, { mode: 0o755 });
  const run = () => spawnSync('sh', ['scripts/signoff'], {
    cwd: repo, encoding: 'utf8', env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
  });
  const posted = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '');
  return { repo, git, run, posted, sha: git('rev-parse', 'HEAD').trim() };
}

test('the kit workflow ships only with ci "light"', () => {
  const none = tempRepo();
  init(none);
  assert.ok(!fs.existsSync(path.join(none, '.github/workflows/agent-kit.yml')));
  const light = tempRepo();
  init(light, { options: { ci: 'light' } });
  assert.ok(fs.existsSync(path.join(light, '.github/workflows/agent-kit.yml')));
  update(light, { options: { ci: 'none' } });
  assert.ok(!fs.existsSync(path.join(light, '.github/workflows/agent-kit.yml')));
  assert.deepEqual(check(light), { problems: [], updates: [] });
});

test('init writes the check command into AGENTS.md and signoff.conf, quoted for sh', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo, { check: `echo "it's ok"` });
  assert.match(readText(repo, 'AGENTS.md'), /`echo "it's ok"` must pass before a change is done/);
  const out = spawnSync('sh', ['-c', '. ./scripts/signoff.conf && printf %s "$SIGNOFF_CHECK"'], { cwd: repo, encoding: 'utf8' });
  assert.equal(out.stdout, `echo "it's ok"`);
});

test('signoff posts both statuses on the head commit only when every command passes', { skip: !hasSh && 'no sh' }, () => {
  const s = signoffRepo({ check: 'true', e2e: 'true' });
  const result = s.run();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const posted = s.posted();
  assert.match(posted, new RegExp(`repos/owner/demo/statuses/${s.sha} .*context=signoff `));
  assert.match(posted, /context=signoff\/e2e/);

  const failing = signoffRepo({ check: 'true', e2e: 'false' });
  assert.equal(failing.run().status, 1);
  assert.equal(failing.posted(), '');
});

test('signoff without an e2e command posts only "signoff"', { skip: !hasSh && 'no sh' }, () => {
  const s = signoffRepo({ check: 'true' });
  assert.equal(s.run().status, 0);
  assert.doesNotMatch(s.posted(), /signoff\/e2e/);
  assert.match(s.posted(), /context=signoff /);
});

test('signoff refuses a dirty tree, an unpushed HEAD, and a check that changes tracked files', { skip: !hasSh && 'no sh' }, () => {
  const dirty = signoffRepo({ check: 'true' });
  fs.writeFileSync(path.join(dirty.repo, 'new.txt'), 'x');
  assert.equal(dirty.run().status, 2);

  const unpushed = signoffRepo({ check: 'true' });
  unpushed.git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '--allow-empty', '-m', 'chore(x): local');
  assert.equal(unpushed.run().status, 2);

  const mutating = signoffRepo({ check: 'echo changed >> AGENTS.md' });
  const result = mutating.run();
  assert.equal(result.status, 1);
  assert.match(result.stdout, /tracked files changed/);
  for (const s of [dirty, unpushed, mutating]) assert.equal(s.posted(), '');
});

test('a second install on the same day keeps the first backup', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-kit-home-'));
  const target = path.join(home, '.claude', 'CLAUDE.md');
  fs.mkdirSync(path.dirname(target));
  fs.writeFileSync(target, 'original rules\n');
  install({ home, platform: 'linux', write: true });
  fs.writeFileSync(target, 'edited by hand\n');
  install({ home, platform: 'linux', write: true });
  const backups = fs.readdirSync(path.dirname(target)).filter((f) => f.startsWith('CLAUDE.md.bak-'))
    .map((f) => fs.readFileSync(path.join(path.dirname(target), f), 'utf8')).sort();
  assert.deepEqual(backups, ['edited by hand\n', 'original rules\n']);
});

test('kit-check warns about open TODO sections without failing', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo, { check: 'npm test' });
  const fresh = kitCheck(repo);
  assert.equal(fresh.status, 0, fresh.stdout);
  assert.match(fresh.stdout, /warning: AGENTS.md has open TODOs under: ## What this is, ## Owner, ## Layout, ## Invariants, ## Traps\n/);
  assert.match(fresh.stdout, /warning: docs\/GLOSSARY.md has open TODOs under: # Glossary/);

  for (const rel of ['AGENTS.md', 'REVIEW.md', 'docs/GLOSSARY.md']) {
    const file = path.join(repo, rel);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/TODO:?/g, 'Done'));
  }
  const filled = kitCheck(repo);
  assert.equal(filled.status, 0, filled.stdout);
  assert.doesNotMatch(filled.stdout, /TODO/);
});

test('a CRLF client still checks out every shell file the kit ships with LF', () => {
  const repo = tempRepo();
  init(repo, { check: 'true', options: { design: 'react-native' } });
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' });
  git(repo, 'add', '-A');
  git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'chore(kit): init');
  const clone = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-kit-clone-'));
  execFileSync('git', ['-c', 'core.autocrlf=true', 'clone', '-q', repo, clone]);
  const shellFiles = ['.githooks/commit-msg', 'scripts/kit-check', 'scripts/signoff', 'scripts/signoff.conf', 'scripts/design-check'];
  for (const rel of shellFiles) {
    assert.doesNotMatch(fs.readFileSync(path.join(clone, rel), 'utf8'), /\r/, `${rel} was checked out with CRLF`);
  }
});

test('kit-check finds a skill that differs between the two folders, but not one that differs only in CRLF', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo);
  const claudeCopy = path.join(repo, '.claude/skills/done-check/SKILL.md');
  fs.writeFileSync(claudeCopy, fs.readFileSync(claudeCopy, 'utf8').replace(/\n/g, '\r\n'));
  assert.equal(kitCheck(repo).status, 0, 'CRLF alone is not a difference');
  fs.appendFileSync(claudeCopy, 'One more step.\r\n');
  const result = kitCheck(repo);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /skill done-check differs between \.agents\/skills and \.claude\/skills/);
});

const ownLine = 'An own rule of this repository, written to fill the size budget.\n';
const withOwnText = (agents, bytes) =>
  agents.replace('## Traps\n', `## Traps\n\n${ownLine.repeat(Math.ceil(bytes / ownLine.length))}`);

test('kit-check sizes only the text AGENTS.md owns, and ignores carriage returns', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo, { check: 'true' });
  const file = path.join(repo, 'AGENTS.md');
  const fresh = fs.readFileSync(file, 'utf8');
  const own = (text) => Buffer.byteLength(text.replace(/<!-- agent-kit:begin [a-z0-9-]+ -->[\s\S]*?<!-- agent-kit:end [a-z0-9-]+ -->\n?/g, ''));

  // Under the budget with LF, so a CRLF checkout of the same file must pass too.
  let text = withOwnText(fresh, 6000 - own(fresh));
  assert.ok(own(text) <= 6144 && Buffer.byteLength(text) > 16384);
  fs.writeFileSync(file, text.replace(/\n/g, '\r\n'));
  let result = kitCheck(repo);
  assert.equal(result.status, 0, result.stdout);
  assert.doesNotMatch(result.stdout, /bytes/);

  // Under the cap is silent: a warning on every run of a passing repository trains people to skip the output.
  text = withOwnText(fresh, 12000 - own(fresh));
  fs.writeFileSync(file, text);
  result = kitCheck(repo);
  assert.equal(result.status, 0, result.stdout);
  assert.doesNotMatch(result.stdout, /bytes/);

  fs.writeFileSync(file, withOwnText(fresh, 12400 - own(fresh)));
  result = kitCheck(repo);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /AGENTS.md holds \d+ bytes of its own text; the limit is 12288/);
});

test('the kit text in a new AGENTS.md stays within its budget of 12288 bytes', () => {
  const repo = tempRepo();
  init(repo, { check: 'true' });
  const agents = readText(repo, 'AGENTS.md');
  const kitText = agents.match(/<!-- agent-kit:begin [a-z0-9-]+ -->[\s\S]*?<!-- agent-kit:end [a-z0-9-]+ -->\n?/g).join('');
  assert.ok(Buffer.byteLength(kitText) <= 12288,
    `kit blocks are ${Buffer.byteLength(kitText)} bytes: shorten a policy before you add one`);

  const withDesign = tempRepo();
  init(withDesign, { check: 'true', options: { design: 'react-native' } });
  const designText = readText(withDesign, 'AGENTS.md').match(/<!-- agent-kit:begin [a-z0-9-]+ -->[\s\S]*?<!-- agent-kit:end [a-z0-9-]+ -->\n?/g).join('');
  assert.ok(Buffer.byteLength(designText) <= 12288, `kit blocks with the design module are ${Buffer.byteLength(designText)} bytes`);
});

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
  assert.ok(fs.existsSync(path.join(repo, 'docs/design/adapter.md')));
  assert.ok(fs.existsSync(path.join(repo, 'design/status.md')));
  assert.deepEqual(check(repo), { problems: [], updates: [] });
});

test('the adapter page belongs to the repository: filling it breaks no check, and update keeps it', { skip: !hasSh && 'no sh' }, () => {
  const kit = tempKit();
  const repo = tempRepo(); init(repo, { check: 'true', options: { design: 'react-native' } }, kit);
  const filled = '# React Native\n\nStatus: filled from the setup that worked.\n';
  fs.writeFileSync(path.join(repo, 'docs/design/adapter.md'), filled);
  fs.appendFileSync(path.join(kit, 'kit/modules/design/adapters/react-native.md'), 'A kit change.\n');
  assert.deepEqual(check(repo, kit).problems, []);
  update(repo, {}, kit);
  assert.equal(readText(repo, 'docs/design/adapter.md'), filled);
  const out = kitCheck(repo);
  assert.equal(out.status, 0, out.stdout);
});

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

test('every adapter page has the sections the design-system skill fills', () => {
  const sections = ['## Tools', '## Tokens\n\nSource: `design/tokens.json`', '## Tokens', '## Components and display parts', '## Catalog', '## Images for review', '## Token lint'];
  assert.deepEqual(designStacks(), ['android-compose', 'ios-swiftui', 'react', 'react-native', 'vue', 'web-components']);
  for (const stack of designStacks()) {
    const text = fs.readFileSync(path.join(KIT, `kit/modules/design/adapters/${stack}.md`), 'utf8');
    for (const s of sections) assert.ok(text.includes(`${s}\n`), `${stack}: ${s}`);
  }
});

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

test('kit-check flags the paths of the person who runs it, not every user path', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo, { check: 'true' });
  const { env, home } = person('kitter');
  const adr = path.join(repo, 'docs/adr/0001-runner-folders.md');
  fs.writeFileSync(adr, '# 0001. Runner folders\n\nThe runner works in /home/cybuild/r2. It reads `GET /users/me/checks`.\n');
  const other = kitCheck(repo, env);
  assert.equal(other.status, 0, other.stdout);

  for (const own of [`${home}/x`, '/home/kitter/x', 'C:\\Users\\kitter\\x', 'C:/Users/Kitter/x', 'C:\\Users\\cybuild\\r2', '/Users/cybuild/r2']) {
    fs.writeFileSync(adr, `# 0001. Runner folders\n\nRun ${own} first.\n`);
    const result = kitCheck(repo, env);
    assert.equal(result.status, 1, own);
    assert.match(result.stdout, /docs\/adr\/0001-runner-folders.md holds a personal or temporary path/, own);
  }
});

test('kit-check scans design/ for personal paths only with the design module', { skip: !hasSh && 'no sh' }, () => {
  const { env, home } = person('kitter');
  const repo = designRepo();
  fs.mkdirSync(path.join(repo, 'design/research'));
  fs.writeFileSync(path.join(repo, 'design/research/notes.md'), `Screenshots are in ${home}/shots.\n`);
  const result = kitCheck(repo, env);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /design\/research\/notes.md holds a personal or temporary path/);

  update(repo, { options: { design: false } });
  const without = kitCheck(repo, env);
  assert.equal(without.status, 0, without.stdout);
});

test('kit-check warns when the commit checks are off in a clone, but not in CI', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo, { check: 'true' });
  const warning = /warning: commit checks are off in this clone/;
  const off = kitCheck(repo, { CI: '' });
  assert.equal(off.status, 0, off.stdout);
  assert.match(off.stdout, warning);
  assert.doesNotMatch(kitCheck(repo, { CI: 'true' }).stdout, warning);
  execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: repo });
  assert.doesNotMatch(kitCheck(repo, { CI: '' }).stdout, warning);
});

test('kit-check counts a TODO placeholder, not the word inside a rule', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo, { check: 'true' });
  const file = path.join(repo, 'AGENTS.md');
  const text = readText(repo, 'AGENTS.md').replace(/^TODO:.*$/gm, 'Filled.');
  fs.writeFileSync(file, text.replace('## Traps\n', '## Traps\n\n- No `TODO` without a plan task.\n'));
  assert.doesNotMatch(kitCheck(repo).stdout, /AGENTS.md has open TODOs/);
  for (const placeholder of ['TODO: fill this.', '- TODO(owner): fill this.', '| TODO | x |']) {
    fs.writeFileSync(file, text.replace('## Traps\n', `## Traps\n\n${placeholder}\n`));
    assert.match(kitCheck(repo).stdout, /AGENTS.md has open TODOs under: ## Traps\n/, placeholder);
  }
});

test('--signoff names the repository\'s own command and ships none of the kit\'s signoff files', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo, { check: 'make test', options: { signoff: 'make signoff' } });
  for (const rel of ['scripts/signoff', 'scripts/signoff.conf']) assert.ok(!fs.existsSync(path.join(repo, rel)), rel);
  assert.doesNotMatch(readText(repo, 'scripts/.gitattributes'), /^signoff/m);
  assert.match(readText(repo, 'scripts/.gitattributes'), /^kit-check text eol=lf$/m);
  const agents = readText(repo, 'AGENTS.md');
  assert.match(readBlock(agents, 'signoff'), /`make signoff` is this repository's signoff/);
  assert.doesNotMatch(agents, /scripts\/signoff/);
  assert.match(readText(repo, 'docs/WORKING-WITH-AGENTS.md'), /```sh\nmake signoff\n```/);
  assert.equal(JSON.parse(readText(repo, '.agent-kit.json')).options.signoff, 'make signoff');
  assert.deepEqual(check(repo), { problems: [], updates: [] });
  const out = kitCheck(repo);
  assert.equal(out.status, 0, out.stdout);
});

test('update switches between the kit\'s signoff and the repository\'s own', { skip: !hasSh && 'no sh' }, () => {
  const repo = tempRepo();
  init(repo, { check: 'true' });
  const own = update(repo, { options: { signoff: 'make signoff' } });
  assert.ok(!fs.existsSync(path.join(repo, 'scripts/signoff')));
  assert.ok(own.notes.some((n) => n.startsWith('scripts/signoff.conf belongs to this repository')));
  assert.match(readText(repo, 'docs/WORKING-WITH-AGENTS.md'), /```sh\nmake signoff\n```/);
  assert.deepEqual(check(repo), { problems: [], updates: [] });
  assert.equal(kitCheck(repo).status, 0);

  fs.rmSync(path.join(repo, 'scripts/signoff.conf'));
  update(repo, { options: { signoff: null } });
  for (const rel of ['scripts/signoff', 'scripts/signoff.conf']) assert.ok(fs.existsSync(path.join(repo, rel)), rel);
  assert.match(readText(repo, 'scripts/.gitattributes'), /^signoff text eol=lf$/m);
  assert.match(readBlock(readText(repo, 'AGENTS.md'), 'signoff'), /`scripts\/signoff` runs the commands/);
  assert.deepEqual(check(repo), { problems: [], updates: [] });
  assert.equal(kitCheck(repo).status, 0);
});

test('new-adr takes the number format and the fate of a replaced ADR from the index', () => {
  const skill = fs.readFileSync(path.join(KIT, 'skills/new-adr/SKILL.md'), 'utf8');
  assert.match(skill, /Read the index, `docs\/adr\/README.md`\. It gives the digit count of a number and what happens to a replaced ADR\./);
  assert.doesNotMatch(skill, /plus one, four digits/);
  const index = fs.readFileSync(path.join(KIT, 'kit/scaffold/docs/adr/README.md'), 'utf8');
  assert.match(index, /Numbers have four digits\./);
  assert.match(index, /A replaced ADR keeps its file\./);
});

test('the design skills read the tokens source from the adapter page', () => {
  const dir = path.join(KIT, 'kit/modules/design/skills');
  for (const name of ['design-system', 'design-review']) {
    const text = fs.readFileSync(path.join(dir, name, 'SKILL.md'), 'utf8');
    assert.match(text, /the `Source:` line under `## Tokens` in `docs\/design\/adapter.md`/, name);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'design-review/SKILL.md'), 'utf8'), /design\/tokens\.json/);
});
