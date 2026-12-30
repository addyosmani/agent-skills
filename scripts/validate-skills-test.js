#!/usr/bin/env node
'use strict';

// The rules are unit-tested in lib/skill-lint-test.js. This exercises the CLI
// wrapper around them: which entries it walks, what it prints, and the exit
// code CI depends on.

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const SCRIPTS = __dirname;

function skill(name, extra = '') {
  return [
    '---', `name: ${name}`, `description: Handles ${name} work. Use when doing ${name} work.`, '---', '',
    `# ${name}`, '', '## Overview', 'x', '## When to Use', 'x', '## Process', 'x',
    '## Common Rationalizations', 'x', '## Red Flags', 'x', '## Verification', 'x', extra, '',
  ].join('\n');
}

function persona(name) {
  return ['---', `name: ${name}`, 'description: Reviews things.', '---', '', `# ${name}`, '', '## Composition', 'x', ''].join('\n');
}

// A throwaway repo holding a copy of the validator and the files given.
function sandbox(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-skills-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'scripts', 'lib'), { recursive: true });
  fs.copyFileSync(path.join(SCRIPTS, 'validate-skills.js'), path.join(root, 'scripts', 'validate-skills.js'));
  fs.copyFileSync(path.join(SCRIPTS, 'lib', 'skill-lint.js'), path.join(root, 'scripts', 'lib', 'skill-lint.js'));
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content);
  }
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'validate-skills.js')], { cwd: root, encoding: 'utf8' });
}

test('valid skills and personas pass with exit 0', (t) => {
  const result = sandbox(t, {
    'skills/alpha-skill/SKILL.md': skill('alpha-skill'),
    'skills/beta-skill/SKILL.md': skill('beta-skill'),
    'agents/code-reviewer.md': persona('code-reviewer'),
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /✓ {2}alpha-skill\n/);
  assert.match(result.stdout, /✓ {2}agents\/code-reviewer\.md/);
  assert.match(result.stdout, /2 skills and 1 personas checked — 0 error\(s\), 0 warning\(s\) — PASSED\n/);
});

test('a skill error fails the run and names the skill', (t) => {
  const result = sandbox(t, {
    'skills/alpha-skill/SKILL.md': skill('alpha-skill'),
    'skills/beta-skill/SKILL.md': skill('beta-skill').replace('## Verification\nx', ''),
  });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /✗ {2}beta-skill\n {7}ERROR: Missing required section: ## Verification/);
  assert.match(result.stdout, /1 error\(s\), 0 warning\(s\) — FAILED/);
});

test('a directory without SKILL.md is an error, a stray file is ignored', (t) => {
  const result = sandbox(t, {
    'skills/alpha-skill/SKILL.md': skill('alpha-skill'),
    'skills/empty-skill/notes.txt': 'x',
    'skills/README.md': 'not a skill',
  });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /✗ {2}empty-skill\n {7}ERROR: Missing SKILL\.md/);
  assert.match(result.stdout, /2 skills and 0 personas checked/);
});

test('a warning alone does not fail the run', (t) => {
  const result = sandbox(t, {
    'skills/alpha-skill/SKILL.md': skill('alpha-skill', 'Use the `made-up-skill` skill next.'),
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /⚠ {2}alpha-skill\n {7}WARN: {2}Dead cross-reference: `made-up-skill`/);
  assert.match(result.stdout, /0 error\(s\), 1 warning\(s\) — PASSED WITH WARNINGS/);
});

test('a persona error fails the run, and agents/README.md is not a persona', (t) => {
  const result = sandbox(t, {
    'skills/alpha-skill/SKILL.md': skill('alpha-skill'),
    'agents/README.md': '# Index\n',
    'agents/test-engineer.md': persona('someone-else'),
  });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /✗ {2}agents\/test-engineer\.md\n {7}ERROR: Frontmatter name 'someone-else' does not match file name 'test-engineer'/);
  assert.doesNotMatch(result.stdout, /README/);
  assert.match(result.stdout, /1 skills and 1 personas checked/);
});

test('a missing skills directory is reported, not thrown', (t) => {
  const result = sandbox(t, { 'agents/code-reviewer.md': persona('code-reviewer') });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /^ERROR: skills directory not found at /);
  assert.doesNotMatch(result.stderr, /\n\s+at /);
});
