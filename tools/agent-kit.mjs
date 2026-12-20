#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = '.agent-kit.json';
const DEFAULT_OPTIONS = { semanticCommits: true, humanOnlyCommits: true, ci: 'none', design: false, signoff: null };
const EXECUTABLE = ['.githooks/commit-msg', 'scripts/kit-check', 'scripts/signoff', 'scripts/design-check'];
const CORE = { templates: 'kit/templates', policies: 'policies' };
const DESIGN_DIR = 'kit/modules/design';
const DESIGN = { templates: `${DESIGN_DIR}/templates`, policies: `${DESIGN_DIR}/policies` };
const WORKFLOW = '.github/workflows/agent-kit.yml';
const KIT_SIGNOFF = ['scripts/signoff', 'scripts/signoff.conf'];
export const CI_MODES = ['none', 'light', 'full'];

const read = (p) => fs.readFileSync(p, 'utf8');
const lf = (text) => text.replace(/\r/g, '');

// Must equal kit-check's hash: carriage returns removed, then SHA-256 of the bytes.
export const sha = (text) => crypto.createHash('sha256').update(lf(text)).digest('hex');

const beginMarker = (name) => `<!-- agent-kit:begin ${name} -->`;
const endMarker = (name) => `<!-- agent-kit:end ${name} -->`;

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function listFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });
}

export function kitVersion(kit = KIT) {
  return JSON.parse(read(path.join(kit, 'package.json'))).version;
}

function policy(kit, name, src = CORE) {
  return `${lf(read(path.join(kit, src.policies, `${name}.md`))).replace(/\n+$/, '')}\n`;
}

// Lines strictly between the markers, each ending in "\n"; null when the block is absent.
export function readBlock(text, name) {
  const lines = lf(text).split('\n');
  const b = lines.indexOf(beginMarker(name));
  const e = lines.indexOf(endMarker(name), b + 1);
  if (b < 0 || e < 0) return null;
  const inner = lines.slice(b + 1, e);
  return inner.length ? `${inner.join('\n')}\n` : '';
}

const eolOf = (text) => (text.includes('\r\n') ? '\r\n' : '\n');
const blockLines = (name, body) => [beginMarker(name), ...body.replace(/\n$/, '').split('\n'), endMarker(name)];

export function replaceBlock(text, name, body) {
  const eol = eolOf(text);
  const lines = lf(text).split('\n');
  const b = lines.indexOf(beginMarker(name));
  const e = lines.indexOf(endMarker(name), b + 1);
  lines.splice(b, e - b + 1, ...blockLines(name, body));
  return lines.join(eol);
}

export function insertBlock(text, name, body) {
  const eol = eolOf(text);
  const lines = lf(text).replace(/\n+$/, '').split('\n');
  const block = blockLines(name, body);
  const h1 = lines.findIndex((l) => l.startsWith('# '));
  if (name === 'header' && h1 >= 0) lines.splice(h1 + 1, 0, '', ...block);
  else lines.push('', ...block);
  return `${lines.join(eol)}${eol}`;
}

export function removeBlock(text, name) {
  const eol = eolOf(text);
  const lines = lf(text).split('\n');
  const b = lines.indexOf(beginMarker(name));
  const e = lines.indexOf(endMarker(name), b + 1);
  const blankAfter = lines[e + 1] === '' ? 1 : 0;
  lines.splice(b, e - b + 1 + blankAfter);
  return lines.join(eol);
}

function enabled(name, options) {
  if (name === 'commits') return options.semanticCommits;
  if (name === 'commit-attribution') return options.humanOnlyCommits;
  return true;
}

// A repository with its own signoff command gets none of the kit's signoff files.
const declined = (options) => (options.signoff ? KIT_SIGNOFF : []);

// Only "light" ships the kit's workflow: "none" spends no CI minutes, "full" leaves CI to the project.
const fileEnabled = (rel, options) => (rel !== WORKFLOW || options.ci === 'light') && !declined(options).includes(rel);

// A .gitattributes the kit ships loses the lines for the files of its folder that the repository declined.
function withoutDeclined(rel, text, options) {
  if (path.posix.basename(rel) !== '.gitattributes') return text;
  const names = declined(options).filter((f) => path.posix.dirname(f) === path.posix.dirname(rel)).map((f) => path.posix.basename(f));
  return text.split('\n').filter((line) => !names.includes(line.split(/\s+/)[0])).join('\n');
}

function blockBody(kit, name, options, src = CORE) {
  if (src === CORE && name === 'signoff' && options.signoff) return fill(policy(kit, 'signoff-own'), { signoffCommand: options.signoff });
  return policy(kit, name, src);
}

const shQuote = (value) => `'${String(value ?? '').replace(/'/g, "'\\''")}'`;
const fill = (text, vars) => text.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);

export function designStacks(kit = KIT) {
  return listFiles(path.join(kit, DESIGN_DIR, 'adapters')).map((f) => f.replace(/\.md$/, '')).sort();
}

function requireStack(kit, options) {
  if (options.design && !designStacks(kit).includes(options.design)) throw new Error(`stack takes ${designStacks(kit).join(', ')}`);
}

function checkLine(check, options) {
  const ci = `Hosted CI: ${options.ci}.`;
  if (options.signoff) {
    const signoff = `\`${options.signoff}\` is the signoff before a merge.`;
    return check ? `\`${check}\` must pass before a change is done. ${signoff} ${ci}` : `TODO: the one command that must pass before a change is done. ${signoff} ${ci}`;
  }
  return check
    ? `\`${check}\` must pass before a change is done. \`scripts/signoff\` runs it on the head commit before a merge. ${ci}`
    : `TODO: the one command that must pass before a change is done. Set it in \`scripts/signoff.conf\` too. ${ci}`;
}

function templateVars(repo, { name, autonomy, check, e2e }, options) {
  return {
    name: name ?? path.basename(path.resolve(repo)),
    autonomy,
    checkLine: checkLine(check, options),
    checkConf: shQuote(check),
    e2eConf: shQuote(e2e),
    stack: options.design || '',
  };
}

function templateBlocks(kit, file, src = CORE) {
  const text = read(path.join(kit, src.templates, file));
  return [...text.matchAll(/^\{\{block:([a-z0-9-]+)\}\}$/gm)].map((m) => m[1]);
}

export function renderTemplate(kit, file, vars, options, src = CORE) {
  const out = [];
  for (const line of lf(read(path.join(kit, src.templates, file))).split('\n')) {
    const m = line.match(/^\{\{block:([a-z0-9-]+)\}\}$/);
    if (!m) out.push(fill(line, vars));
    else if (enabled(m[1], options)) out.push(...blockLines(m[1], blockBody(kit, m[1], options, src)));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

// Everything the kit owns in a repository: blocks keyed "file#name", whole files keyed by path.
export function desired(kit, options) {
  const items = new Map();
  for (const file of ['AGENTS.md', 'REVIEW.md']) {
    for (const name of templateBlocks(kit, file)) {
      if (enabled(name, options)) items.set(`${file}#${name}`, { file, name, body: blockBody(kit, name, options) });
    }
  }
  const files = path.join(kit, 'kit', 'files');
  const vars = { signoffCommand: options.signoff ?? 'sh scripts/signoff' };
  for (const rel of listFiles(files)) {
    if (rel === 'CLAUDE.md' || !fileEnabled(rel, options)) continue;
    items.set(rel, { file: rel, body: withoutDeclined(rel, fill(read(path.join(files, rel)), vars), options) });
  }
  const skills = path.join(kit, 'skills');
  for (const rel of listFiles(skills)) {
    const body = read(path.join(skills, rel));
    items.set(`.agents/skills/${rel}`, { file: `.agents/skills/${rel}`, body });
    items.set(`.claude/skills/${rel}`, { file: `.claude/skills/${rel}`, body });
  }
  if (options.design) addDesignItems(kit, options, items);
  return items;
}

function addDesignItems(kit, options, items) {
  items.set('AGENTS.md#design', { file: 'AGENTS.md', name: 'design', body: policy(kit, 'design', DESIGN) });
  for (const name of templateBlocks(kit, 'DESIGN.md', DESIGN)) {
    items.set(`DESIGN.md#${name}`, { file: 'DESIGN.md', name, body: policy(kit, name, DESIGN) });
  }
  const files = path.join(kit, DESIGN_DIR, 'files');
  for (const rel of listFiles(files)) items.set(rel, { file: rel, body: read(path.join(files, rel)) });
  const skills = path.join(kit, DESIGN_DIR, 'skills');
  for (const rel of listFiles(skills)) {
    const body = read(path.join(skills, rel));
    items.set(`.agents/skills/${rel}`, { file: `.agents/skills/${rel}`, body });
    items.set(`.claude/skills/${rel}`, { file: `.claude/skills/${rel}`, body });
  }
}

// Writes what the repository owns after the first install: DESIGN.md, the adapter page and the design/ scaffold. Never overwrites.
// The adapter page is the repository's because the design-system skill fills it from the setup that worked.
function addDesignFiles(kit, repo, options, vars, report) {
  if (!options.design) return;
  const target = path.join(repo, 'DESIGN.md');
  if (!fs.existsSync(target)) {
    write(target, renderTemplate(kit, 'DESIGN.md', vars, options, DESIGN));
    report.changed.push('DESIGN.md');
  } else {
    let text = read(target);
    for (const name of templateBlocks(kit, 'DESIGN.md', DESIGN)) {
      if (readBlock(text, name) === null) text = insertBlock(text, name, policy(kit, name, DESIGN));
    }
    write(target, text);
  }
  const adapter = path.join(repo, 'docs', 'design', 'adapter.md');
  if (!fs.existsSync(adapter)) {
    write(adapter, read(path.join(kit, DESIGN_DIR, 'adapters', `${options.design}.md`)));
    report.changed.push('docs/design/adapter.md');
  }
  const scaffold = path.join(kit, DESIGN_DIR, 'scaffold');
  for (const rel of listFiles(scaffold)) {
    const file = path.join(repo, rel);
    if (fs.existsSync(file)) continue;
    write(file, fill(read(path.join(scaffold, rel)), vars));
    report.changed.push(rel);
  }
}

// Writes the core scaffold files that are missing; the repository owns them from then on.
function addScaffold(kit, repo, options, vars, report) {
  const scaffold = path.join(kit, 'kit', 'scaffold');
  for (const rel of listFiles(scaffold)) {
    const target = path.join(repo, rel);
    const exists = fs.existsSync(target);
    if (declined(options).includes(rel)) {
      if (exists) report.notes.push(`${rel} belongs to this repository and nothing reads it now: delete it`);
    } else if (!exists) {
      write(target, fill(read(path.join(scaffold, rel)), vars));
      report.changed.push(rel);
    }
  }
}

function removeEmptyParents(repo, file) {
  for (let dir = path.dirname(file); dir !== path.resolve(repo) && fs.readdirSync(dir).length === 0; dir = path.dirname(dir)) fs.rmdirSync(dir);
}

function readManifest(repo) {
  const file = path.join(repo, MANIFEST);
  return fs.existsSync(file) ? JSON.parse(read(file)) : null;
}

function writeManifest(repo, version, options, managed) {
  const sorted = Object.fromEntries(Object.entries(managed).sort(([a], [b]) => a.localeCompare(b)));
  write(path.join(repo, MANIFEST), `${JSON.stringify({ kit: 'agent-kit', version, options, managed: sorted }, null, 2)}\n`);
}

function current(repo, key, item) {
  const file = path.join(repo, item.file);
  if (!fs.existsSync(file)) return null;
  return item.name ? readBlock(read(file), item.name) : read(file);
}

function addPrepareScript(repo, report) {
  const file = path.join(repo, 'package.json');
  if (!fs.existsSync(file)) {
    report.notes.push('Each clone runs once: git config core.hooksPath .githooks');
    return;
  }
  const pkg = JSON.parse(read(file));
  const hook = 'git config core.hooksPath .githooks';
  if (pkg.scripts?.prepare?.includes(hook)) return;
  if (pkg.scripts?.prepare) {
    report.notes.push(`package.json already has a prepare script: add "${hook}" to it by hand`);
    return;
  }
  pkg.scripts = { ...pkg.scripts, prepare: hook };
  write(file, `${JSON.stringify(pkg, null, 2)}\n`);
  report.changed.push('package.json (prepare script sets the hooks path)');
}

function setExecutable(repo) {
  for (const rel of EXECUTABLE) {
    const file = path.join(repo, rel);
    if (fs.existsSync(file)) fs.chmodSync(file, 0o755);
  }
}

function adoptExisting(kit, repo, report) {
  const agents = path.join(repo, 'AGENTS.md');
  const claude = path.join(repo, 'CLAUDE.md');
  const claudeText = fs.existsSync(claude) ? lf(read(claude)).trim() : '';
  const claudeHasRules = claudeText !== '' && claudeText !== '@AGENTS.md';
  if (fs.existsSync(agents)) {
    if (claudeHasRules) report.conflicts.push('CLAUDE.md holds rules and AGENTS.md exists: merge CLAUDE.md into AGENTS.md by hand, then leave only @AGENTS.md');
    return read(agents);
  }
  if (claudeHasRules) {
    report.changed.push('AGENTS.md (moved from CLAUDE.md)');
    return read(claude);
  }
  return null;
}

export function init(repo, { name, autonomy = 'A0', check: checkCommand, e2e, options: given = {} } = {}, kit = KIT) {
  if (readManifest(repo)) throw new Error(`${MANIFEST} exists: use "update"`);
  const options = { ...DEFAULT_OPTIONS, ...given };
  const report = { changed: [], conflicts: [], notes: [] };
  if (!CI_MODES.includes(options.ci)) throw new Error(`ci takes ${CI_MODES.join(', ')}`);
  requireStack(kit, options);
  const vars = templateVars(repo, { name, autonomy, check: checkCommand, e2e }, options);

  const existing = adoptExisting(kit, repo, report);
  let agents = existing ?? renderTemplate(kit, 'AGENTS.md', vars, options);
  for (const item of desired(kit, options).values()) {
    if (item.file === 'AGENTS.md' && readBlock(agents, item.name) === null) agents = insertBlock(agents, item.name, item.body);
  }
  if (existing !== null) {
    report.notes.push('AGENTS.md kept its own text: compare it with the kit template sections (What this is, Owner, Autonomy, Check, Layout, Invariants, Traps)');
  } else {
    report.changed.push('AGENTS.md');
  }
  write(path.join(repo, 'AGENTS.md'), agents);

  const claude = path.join(repo, 'CLAUDE.md');
  if (!report.conflicts.some((c) => c.startsWith('CLAUDE.md'))) {
    if (!fs.existsSync(claude) || lf(read(claude)).trim() !== '@AGENTS.md') report.changed.push('CLAUDE.md');
    write(claude, '@AGENTS.md\n');
  }

  const review = path.join(repo, 'REVIEW.md');
  if (fs.existsSync(review)) {
    let text = read(review);
    for (const blockName of templateBlocks(kit, 'REVIEW.md')) {
      if (readBlock(text, blockName) === null) text = insertBlock(text, blockName, blockBody(kit, blockName, options));
    }
    write(review, text);
  } else {
    write(review, renderTemplate(kit, 'REVIEW.md', vars, options));
    report.changed.push('REVIEW.md');
  }

  addScaffold(kit, repo, options, vars, report);
  addDesignFiles(kit, repo, options, vars, report);

  const managed = {};
  for (const [key, item] of desired(kit, options)) {
    const have = current(repo, key, item);
    if (item.name) {
      managed[key] = sha(have ?? '');
    } else if (have === null || sha(have) === sha(item.body)) {
      if (have === null) report.changed.push(key);
      write(path.join(repo, item.file), item.body);
      managed[key] = sha(item.body);
    } else {
      report.conflicts.push(`${key} exists with other content: kept it; agent-kit does not manage it`);
    }
  }
  setExecutable(repo);
  addPrepareScript(repo, report);
  writeManifest(repo, kitVersion(kit), options, managed);
  report.changed.push(MANIFEST);
  const scripts = EXECUTABLE.filter((rel) => fs.existsSync(path.join(repo, rel)));
  report.notes.push(`Mark the scripts executable in git: git add --chmod=+x ${scripts.join(' ')}`);
  return report;
}

export function check(repo, kit = KIT) {
  const manifest = readManifest(repo);
  if (!manifest) return { problems: [`${MANIFEST} is missing: run "init"`], updates: [] };
  const problems = [];
  const updates = [];
  const want = desired(kit, manifest.options);
  if (manifest.version !== kitVersion(kit)) updates.push(`kit ${manifest.version} → ${kitVersion(kit)}`);
  for (const [key, hash] of Object.entries(manifest.managed)) {
    const item = want.get(key) ?? (key.includes('#') ? { file: key.split('#')[0], name: key.split('#')[1] } : { file: key });
    const have = current(repo, key, item);
    if (have === null) problems.push(`${key}: missing`);
    else if (sha(have) !== hash) problems.push(`${key}: edited in this repository`);
    if (!want.has(key)) updates.push(`${key}: no longer in the kit`);
    else if (sha(want.get(key).body) !== hash) updates.push(`${key}: changed in the kit`);
  }
  for (const key of want.keys()) if (!(key in manifest.managed)) updates.push(`${key}: new in the kit`);
  return { problems, updates };
}

export function update(repo, { force = false, options: given = {} } = {}, kit = KIT) {
  const manifest = readManifest(repo);
  if (!manifest) throw new Error(`${MANIFEST} is missing: use "init"`);
  const options = { ...DEFAULT_OPTIONS, ...manifest.options, ...given };
  requireStack(kit, options);
  const want = desired(kit, options);
  const managed = {};
  const report = { changed: [], conflicts: [], notes: [] };
  const vars = templateVars(repo, {}, options);
  if (options.signoff !== (manifest.options.signoff ?? null)) report.notes.push('The signoff command changed: name it in the Check section of AGENTS.md');
  addScaffold(kit, repo, options, vars, report);
  addDesignFiles(kit, repo, options, vars, report);
  const keys = new Set([...Object.keys(manifest.managed), ...want.keys()]);

  for (const key of keys) {
    const recorded = manifest.managed[key];
    const item = want.get(key) ?? (key.includes('#') ? { file: key.split('#')[0], name: key.split('#')[1] } : { file: key });
    const file = path.join(repo, item.file);
    const have = current(repo, key, item);
    const untouched = force || have === null || (recorded !== undefined && sha(have) === recorded);
    const wanted = want.get(key);

    if (wanted && have !== null && sha(have) === sha(wanted.body)) {
      managed[key] = sha(wanted.body);
    } else if (!untouched) {
      report.conflicts.push(`${key}: edited in this repository; kept it (use --force to overwrite)`);
      managed[key] = recorded;
    } else if (!wanted) {
      if (have !== null) {
        if (item.name) write(file, removeBlock(read(file), item.name));
        else {
          fs.rmSync(file);
          removeEmptyParents(repo, file);
        }
        report.changed.push(`${key} (removed)`);
      }
    } else {
      if (!item.name) write(file, wanted.body);
      else if (have === null) write(file, insertBlock(fs.existsSync(file) ? read(file) : '', item.name, wanted.body));
      else write(file, replaceBlock(read(file), item.name, wanted.body));
      report.changed.push(key);
      managed[key] = sha(wanted.body);
    }
  }
  setExecutable(repo);
  const version = report.conflicts.length ? manifest.version : kitVersion(kit);
  writeManifest(repo, version, options, managed);
  return report;
}

const expandHome = (p, home) => (p.startsWith('~/') ? path.join(home, p.slice(2)) : p);

// A backup never replaces an earlier one: the first backup may be the only copy of hand-written rules.
function backup(file, stamp) {
  let target = `${file}.bak-${stamp}`;
  for (let n = 2; fs.existsSync(target); n++) target = `${file}.bak-${stamp}-${n}`;
  fs.copyFileSync(file, target);
}

export function composeGlobal(kit = KIT, platform = process.platform) {
  const config = JSON.parse(read(path.join(kit, 'personal', 'install.json')));
  const parts = [lf(read(path.join(kit, 'personal', 'AGENTS.md'))).replace(/\n+$/, '')];
  for (const name of config.policies) parts.push(policy(kit, name).replace(/\n$/, ''));
  if (platform === 'win32') parts.push(lf(read(path.join(kit, 'personal', config.windows))).replace(/\n+$/, ''));
  const stamp = `<!-- Generated by agent-kit ${kitVersion(kit)} install. Edit agent-kit, not this file. -->`;
  return `${stamp}\n\n${parts.join('\n\n')}\n`;
}

export function install({ write: doWrite = false, home = os.homedir(), platform = process.platform } = {}, kit = KIT) {
  const config = JSON.parse(read(path.join(kit, 'personal', 'install.json')));
  const text = composeGlobal(kit, platform);
  const rows = [];
  const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  for (const target of config.instructions) {
    const file = expandHome(target.path, home);
    const have = fs.existsSync(file) ? read(file) : null;
    const state = have === null ? 'missing' : sha(have) === sha(text) ? 'same' : 'differs';
    rows.push({ tool: target.tool, path: target.path, state });
    if (doWrite && state !== 'same') {
      if (have !== null) backup(file, stamp);
      write(file, text);
    }
  }
  const skillSources = [path.join(kit, 'skills'), path.join(kit, 'personal', 'skills')];
  for (const target of config.skills) {
    const dir = expandHome(target.path, home);
    for (const source of skillSources) {
      for (const rel of listFiles(source)) {
        const file = path.join(dir, rel);
        const body = read(path.join(source, rel));
        const have = fs.existsSync(file) ? read(file) : null;
        const state = have === null ? 'missing' : sha(have) === sha(body) ? 'same' : 'differs';
        rows.push({ tool: target.tool, path: `${target.path}/${rel}`, state });
        if (doWrite && state !== 'same') write(file, body);
      }
    }
  }
  return rows;
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force' || a === '--write' || a === '--kit-signoff') args[a.slice(2)] = true;
    else if (a === '--no-semantic-commits') args.semanticCommits = false;
    else if (a === '--semantic-commits') args.semanticCommits = true;
    else if (a === '--no-human-only-commits') args.humanOnlyCommits = false;
    else if (a === '--human-only-commits') args.humanOnlyCommits = true;
    else if (['--name', '--autonomy', '--ci', '--check', '--e2e', '--with', '--without', '--stack', '--signoff'].includes(a)) args[a.slice(2)] = argv[++i];
    else args._.push(a);
  }
  return args;
}

function printReport(report) {
  for (const c of report.changed) console.log(`  changed   ${c}`);
  for (const c of report.conflicts) console.log(`  conflict  ${c}`);
  for (const n of report.notes) console.log(`  note      ${n}`);
  return report.conflicts.length ? 1 : 0;
}

const USAGE = `agent-kit ${kitVersion()}
  init <repo> [--name N] [--autonomy A0|A1|A2|A3] [--check CMD] [--e2e CMD] [--ci none|light|full]
              [--no-semantic-commits] [--no-human-only-commits]
              [--with design --stack STACK] [--signoff CMD]
  check <repo>
  update <repo> [--force] [--ci none|light|full] [--[no-]semantic-commits] [--[no-]human-only-commits]
                [--with design --stack STACK | --without design] [--signoff CMD | --kit-signoff]
  install [--write]      compare (or write) your global instruction files and skills`;

function main(argv) {
  const args = parseArgs(argv);
  const [command, repo] = args._;
  const options = {};
  if ('semanticCommits' in args) options.semanticCommits = args.semanticCommits;
  if ('humanOnlyCommits' in args) options.humanOnlyCommits = args.humanOnlyCommits;
  if (args.ci) options.ci = args.ci;
  if (args.ci && !CI_MODES.includes(args.ci)) throw new Error(`--ci takes ${CI_MODES.join(', ')}`);
  if (args.with && args.with !== 'design') throw new Error('--with takes design');
  if (args.without && args.without !== 'design') throw new Error('--without takes design');
  if (args.with && args.without) throw new Error('--with and --without exclude each other');
  if (args.with && !args.stack) throw new Error('--with design needs --stack <stack>');
  if (args.stack && !args.with) throw new Error('--stack needs --with design');
  if (args.with) options.design = args.stack;
  if (args.without) options.design = false;
  if (args.signoff && args['kit-signoff']) throw new Error('--signoff and --kit-signoff exclude each other');
  if (args.signoff) options.signoff = args.signoff;
  if (args['kit-signoff']) options.signoff = null;
  if (args.autonomy && !/^A[0-3]$/.test(args.autonomy)) throw new Error('--autonomy takes A0, A1, A2 or A3');

  if (command === 'init' && repo) {
    return printReport(init(repo, { name: args.name, autonomy: args.autonomy, check: args.check, e2e: args.e2e, options }));
  }
  if (command === 'update' && repo) return printReport(update(repo, { force: args.force, options }));
  if (command === 'check' && repo) {
    const { problems, updates } = check(repo);
    for (const p of problems) console.log(`  problem   ${p}`);
    for (const u of updates) console.log(`  update    ${u}`);
    if (!problems.length && !updates.length) console.log('  up to date');
    return problems.length || updates.length ? 1 : 0;
  }
  if (command === 'install') {
    const rows = install({ write: args.write });
    for (const r of rows) console.log(`  ${r.state.padEnd(8)} ${r.tool.padEnd(12)} ${r.path}`);
    if (!args.write) console.log('  (check only: run with --write to apply; existing instruction files are backed up)');
    return 0;
  }
  console.log(USAGE);
  return command ? 2 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(`agent-kit: ${err.message}`);
    process.exitCode = 2;
  }
}
