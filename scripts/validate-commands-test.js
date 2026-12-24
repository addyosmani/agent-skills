#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { afterEach, test } = require('node:test');

const VALIDATOR = path.join(__dirname, 'validate-commands.js');
// The validator shares the frontmatter-validity rules with validate-skills, so
// the sandbox needs the lib alongside it, not just the script.
const SKILL_LINT = path.join(__dirname, 'lib', 'skill-lint.js');
const sandboxes = [];

function makeSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-validate-commands-test-'));
  const scriptsDir = path.join(root, 'scripts');
  fs.mkdirSync(scriptsDir, { recursive: true });
  fs.copyFileSync(VALIDATOR, path.join(scriptsDir, 'validate-commands.js'));
  fs.mkdirSync(path.join(scriptsDir, 'lib'), { recursive: true });
  fs.copyFileSync(SKILL_LINT, path.join(scriptsDir, 'lib', 'skill-lint.js'));
  sandboxes.push(root);
  return root;
}

function writeFile(root, relativePath, content) {
  const file = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function writeClaudeCommand(root, stem, descriptionLine) {
  writeFile(
    root,
    path.join('.claude', 'commands', `${stem}.md`),
    `---\n${descriptionLine}\n---\n\n# Command\n`,
  );
}

function writeTomlCommand(root, directory, stem, descriptionLine) {
  writeFile(root, path.join(directory, `${stem}.toml`), `${descriptionLine}\nprompt = "Run command"\n`);
}

function writeMatchingCommands(root, stem, description) {
  writeClaudeCommand(root, stem, `description: ${description}`);
  writeTomlCommand(root, path.join('.gemini', 'commands'), stem, `description = "${description}"`);
  writeTomlCommand(root, 'commands', stem, `description = "${description}"`);
}

function run(root) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'validate-commands.js')], {
    cwd: root,
    encoding: 'utf8',
  });
}

afterEach(() => {
  for (const root of sandboxes.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('passes matching command twins and maps plan to planning', () => {
  const root = makeSandbox();
  const description = 'Break work into ordered tasks';
  writeClaudeCommand(root, 'plan', `description: ${description}`);
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'planning', `description = '${description}'`);
  writeTomlCommand(root, 'commands', 'planning', `description = '${description}'`);

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /✓  plan \(planning in toml dirs\)/);
  assert.match(result.stdout, /1 commands checked — 0 error\(s\) — PASSED/);
});

test('fails when a Claude command is missing a TOML twin', () => {
  const root = makeSandbox();
  const description = 'Review a change';
  writeClaudeCommand(root, 'review', `description: ${description}`);
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'review', `description = "${description}"`);

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /review — missing in: commands/);
  assert.match(result.stdout, /1 commands checked — 1 error\(s\) — FAILED/);
});

test('fails when a TOML command has no Claude twin', () => {
  const root = makeSandbox();
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'deploy', 'description = "Deploy a change"');
  writeTomlCommand(root, 'commands', 'deploy', 'description = "Deploy a change"');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /deploy — present in toml dirs but missing in \.claude\/commands/);
  assert.match(result.stdout, /1 commands checked — 1 error\(s\) — FAILED/);
});

test('reports all descriptions when command twins drift', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'review', 'description: Review a change');
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'review', 'description = "Inspect a change"');
  writeTomlCommand(root, 'commands', 'review', 'description = "Audit a change"');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /\.claude:\s+Review a change/);
  assert.match(result.stdout, /\.gemini:\s+Inspect a change/);
  assert.match(result.stdout, /commands\/:\s+Audit a change/);
});

test('fails with an actionable error for a malformed description', () => {
  const root = makeSandbox();
  writeMatchingCommands(root, 'review', 'Review a change');
  writeFile(
    root,
    path.join('.gemini', 'commands', 'review.toml'),
    'prompt = "Missing description"\n',
  );

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /\.gemini\/commands\/review — missing or malformed description/);
  assert.match(result.stdout, /1 commands checked — 1 error\(s\) — FAILED/);
});

test('parses escaped quotes in double-quoted TOML descriptions', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'review', 'description: Review "important" changes');
  writeTomlCommand(
    root,
    path.join('.gemini', 'commands'),
    'review',
    'description = "Review \\"important\\" changes"',
  );
  writeTomlCommand(
    root,
    'commands',
    'review',
    'description = "Review \\"important\\" changes"',
  );

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 commands checked — 0 error\(s\) — PASSED/);
});

// The .md description is YAML and its twins are TOML, so one text can be
// written several ways. Each pair below is the same text in both formats; the
// check compared the text as written instead.
test('descriptions that YAML and TOML read as the same text pass, however they are quoted', () => {
  const root = makeSandbox();
  const twins = [
    ['say', 'description: Ship when the user says "go"', 'description = "Ship when the user says \\"go\\""'],
    ['test', 'description: "Run \\"npm test\\" first"', 'description = "Run \\"npm test\\" first"'],
    ['skip', "description: 'Don''t skip the tests'", 'description = "Don\'t skip the tests"'],
    ['clean', 'description: Clean the C:\\temp folder', 'description = "Clean the C:\\\\temp folder"'],
    ['cafe', 'description: Run the café check', 'description = "Run the caf\\u00e9 check"'],
  ];
  for (const [stem, yaml, toml] of twins) {
    writeClaudeCommand(root, stem, yaml);
    writeTomlCommand(root, path.join('.gemini', 'commands'), stem, toml);
    writeTomlCommand(root, 'commands', stem, toml);
  }

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /5 commands checked — 0 error\(s\) — PASSED/);
});

test('a YAML comment after a description is not part of it', () => {
  // ` #` starts a comment in an unquoted YAML value, so Claude Code reads this
  // description as "Triage a bug report like" while the TOML twins keep "#42".
  const root = makeSandbox();
  writeClaudeCommand(root, 'triage', 'description: Triage a bug report like #42');
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'triage', 'description = "Triage a bug report like #42"');
  writeTomlCommand(root, 'commands', 'triage', 'description = "Triage a bug report like #42"');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /\.claude: +Triage a bug report like\n/);

  writeClaudeCommand(root, 'triage', 'description: "Triage a bug report like #42"');
  assert.equal(run(root).status, 0);
});

// Claude parses a command's frontmatter as YAML when the command is loaded, and
// `descriptionFromMd` splits each line on its first colon — so a command whose
// frontmatter is not valid YAML passed every check here. Same class as the
// SKILL.md gap, on the other set of files the #494 thread checked by hand.

test('a command whose frontmatter is valid YAML passes', () => {
  const root = makeSandbox();
  writeMatchingCommands(root, 'build', 'Build the thing');
  const result = run(root);
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /Checking Claude command frontmatter/);
});

test('an unquoted colon in a command description is rejected', () => {
  const root = makeSandbox();
  // Valid to the splitter, rejected by a real YAML parser: it reads a nested
  // mapping. The TOML siblings keep the same text so only the .md is at fault.
  writeClaudeCommand(root, 'build', 'description: Build the thing: quickly');
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'build', 'description = "Build the thing: quickly"');
  writeTomlCommand(root, 'commands', 'build', 'description = "Build the thing: quickly"');

  const result = run(root);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /unquoted value containing/);
});

test('quoting the same description makes it pass', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'build', 'description: "Build the thing: quickly"');
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'build', 'description = "Build the thing: quickly"');
  writeTomlCommand(root, 'commands', 'build', 'description = "Build the thing: quickly"');

  const result = run(root);
  assert.equal(result.status, 0, result.stdout);
});

test('a tab-indented command frontmatter is rejected', () => {
  const root = makeSandbox();
  writeFile(
    root,
    path.join('.claude', 'commands', 'build.md'),
    '---\ndescription: Build the thing\nmeta:\n\tlevel: core\n---\n\n# Command\n',
  );
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'build', 'description = "Build the thing"');
  writeTomlCommand(root, 'commands', 'build', 'description = "Build the thing"');

  const result = run(root);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /indents with a tab/);
});

test('the TOML directories are not put through the YAML rules', () => {
  const root = makeSandbox();
  // A TOML description legitimately carries a colon. Running the YAML rules over
  // these files would fail every command that has one.
  writeMatchingCommands(root, 'build', 'Build the thing quickly');
  const result = run(root);
  assert.equal(result.status, 0, result.stdout);
  assert.doesNotMatch(result.stdout, /\.gemini.*unquoted value/);
});


test('nested metadata descriptions cannot hide command description drift', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'review', 'metadata:\n  description: Review a change\ndescription: Inspect a change');
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'review', 'description = "Review a change"');
  writeTomlCommand(root, 'commands', 'review', 'description = "Review a change"');
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /Inspect a change/);
});

test('matching top-level descriptions pass despite different nested metadata', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'review', 'metadata:\n  description: Internal metadata\ndescription: Review a change');
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'review', 'description = "Review a change"');
  writeTomlCommand(root, 'commands', 'review', 'description = "Review a change"');
  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('a nested description does not supply a missing command description', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'review', 'metadata:\n  description: Review a change');
  writeTomlCommand(root, path.join('.gemini', 'commands'), 'review', 'description = "Review a change"');
  writeTomlCommand(root, 'commands', 'review', 'description = "Review a change"');
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /missing or malformed description/);
});

test('single-quoted TOML description is not overridden by double-quoted description inside multiline prompt', () => {
  const root = makeSandbox();
  const toml = [
    'description = \'Review "quoted" changes\'',
    'prompt = """',
    'Example:',
    'description = "from prompt"',
    '"""',
    '',
  ].join('\n');
  writeClaudeCommand(root, 'review', 'description: Review "quoted" changes');
  writeFile(root, path.join('.gemini', 'commands', 'review.toml'), toml);
  writeFile(root, path.join('commands', 'review.toml'), toml);

  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('description text inside a multiline TOML prompt cannot hide drift or supply a missing description', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'review', 'description: Review a change');
  writeFile(
    root,
    path.join('.gemini', 'commands', 'review.toml'),
    'prompt = """\ndescription = "Review a change"\n"""\ndescription = "Inspect a change"\n',
  );
  writeFile(
    root,
    path.join('commands', 'review.toml'),
    "prompt = '''\ndescription = \"Review a change\"\n'''\n",
  );

  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /^\s*commands\/+review — missing or malformed description/m);

  // Fix missing description in commands/ so the drift check runs on .gemini/commands/review.toml
  writeTomlCommand(root, 'commands', 'review', 'description = "Review a change"');
  const drift = run(root);
  assert.equal(drift.status, 1, drift.stdout + drift.stderr);
  assert.match(drift.stdout, /\.gemini:\s+Inspect a change/);
});

test('TOML table-scoped description cannot supply a missing top-level description or hide top-level drift', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'review', 'description: Review a change');
  writeFile(
    root,
    path.join('.gemini', 'commands', 'review.toml'),
    'prompt = "Run"\n\n[metadata]\ndescription = "Review a change"\n',
  );
  writeTomlCommand(root, 'commands', 'review', 'description = "Review a change"');

  const missing = run(root);
  assert.equal(missing.status, 1, missing.stdout + missing.stderr);
  assert.match(missing.stdout, /\.gemini\/commands\/review — missing or malformed description/);

  // Matching top-level description passes even when a dotted key, multiline array with comments, or later table defines description
  writeFile(
    root,
    path.join('.gemini', 'commands', 'review.toml'),
    'items = [\n  1, # ] ignored\n  2\n]\nmetadata.description = "Nested"\ndescription = "Review a change"\nprompt = "Run"\n\n[other]\ndescription = "Internal metadata"\n',
  );
  assert.equal(run(root).status, 0);
});

test('reads multiline basic and literal TOML descriptions with TOML trimming and escapes', () => {
  const root = makeSandbox();
  const cases = [
    ['basic', 'description: Review "quoted" changes', 'description = """\nReview "quoted" changes"""'],
    ['trim', 'description: Review "quoted" changes', 'description = """\nReview \\\n  "quoted" changes"""'],
    ['endquote', 'description: Say "hi"', 'description = """Say "hi""""'],
    ['literal', 'description: Keep C:\\temp and "quotes"', "description = '''\nKeep C:\\temp and \"quotes\"'''"],
    ['quoted-key', 'description: Review a change', '"description" = "Review a change"'],
    ['comment', 'description: Review a change', 'description = "Review a change" # inline note'],
  ];
  for (const [stem, yaml, toml] of cases) {
    writeClaudeCommand(root, stem, yaml);
    writeTomlCommand(root, path.join('.gemini', 'commands'), stem, toml);
    writeTomlCommand(root, 'commands', stem, toml);
  }

  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /6 commands checked — 0 error\(s\) — PASSED/);
});

test('rejects malformed TOML description values with trailing tokens, embedded newlines, invalid escapes, or duplicates', () => {
  const root = makeSandbox();
  writeClaudeCommand(root, 'review', 'description: Review a change');
  writeFile(
    root,
    path.join('.gemini', 'commands', 'review.toml'),
    'description = "Review a change" trailing\nprompt = "Run"\n',
  );
  writeFile(
    root,
    path.join('commands', 'review.toml'),
    "description = 'Review\na change'\nprompt = \"Run\"\n",
  );

  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /^\s*\.gemini\/commands\/review — missing or malformed description/m);
  assert.match(result.stdout, /^\s*commands\/+review — missing or malformed description/m);

  for (const invalidToml of [
    'description = "Review a change"\ndescription = "Review a change"\nprompt = "Run"\n',
    'description = "C:\\work"\nprompt = "Run"\n',
    'description = """\\uD800"""\nprompt = "Run"\n',
    'description = "Review a change"\rjunk\nprompt = "Run"\n',
    'description = "Review\x01a change"\nprompt = "Run"\n',
  ]) {
    writeFile(root, path.join('.gemini', 'commands', 'review.toml'), invalidToml);
    writeTomlCommand(root, 'commands', 'review', 'description = "Review a change"');
    const bad = run(root);
    assert.equal(bad.status, 1, invalidToml);
    assert.match(bad.stdout, /^\s*\.gemini\/commands\/review — missing or malformed description/m, invalidToml);
  }
});
