#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { afterEach, test } = require('node:test');

const SCRIPT = path.join(__dirname, 'sync-copilot-plugin.js');
const sandboxes = [];

function makeSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-sync-copilot-plugin-test-'));
  fs.mkdirSync(path.join(root, 'scripts'));
  fs.copyFileSync(SCRIPT, path.join(root, 'scripts', 'sync-copilot-plugin.js'));
  sandboxes.push(root);
  return root;
}

function writeFile(root, relativePath, content) {
  const file = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function readFile(root, relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function exists(root, relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function run(root, ...args) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'sync-copilot-plugin.js'), ...args], {
    cwd: root,
    encoding: 'utf8',
  });
}

afterEach(() => {
  for (const root of sandboxes.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('copies each Claude command unchanged with plan.md as planning.md and review.md as code-review.md', () => {
  const root = makeSandbox();
  writeFile(root, '.claude/commands/spec.md', '---\ndescription: Spec\n---\n\nSee [docs](../docs/x.md).\n');
  writeFile(root, '.claude/commands/plan.md', '---\ndescription: Plan\n---\n\nPlan it.\n');
  writeFile(root, '.claude/commands/review.md', '---\ndescription: Review\n---\n\nReview the changes.\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(readFile(root, 'com.github.copilot/commands/spec.md'), '---\ndescription: Spec\n---\n\nSee [docs](../docs/x.md).\n');
  assert.equal(readFile(root, 'com.github.copilot/commands/planning.md'), '---\ndescription: Plan\n---\n\nPlan it.\n');
  assert.equal(exists(root, 'com.github.copilot/commands/plan.md'), false);
  assert.equal(readFile(root, 'com.github.copilot/commands/code-review.md'), '---\ndescription: Review\n---\n\nReview the changes.\n');
  assert.equal(exists(root, 'com.github.copilot/commands/review.md'), false);
});

test('sync removes a command copy that has no source', () => {
  const root = makeSandbox();
  writeFile(root, '.claude/commands/spec.md', 'Spec.\n');
  writeFile(root, 'com.github.copilot/commands/old.md', 'Old.\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(exists(root, 'com.github.copilot/commands/old.md'), false);
});

test('--check passes when the copies match', () => {
  const root = makeSandbox();
  writeFile(root, '.claude/commands/plan.md', 'Plan.\n');
  run(root);

  const result = run(root, '--check');

  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('--check fails on a stale, missing, or unused copy without writing', () => {
  const root = makeSandbox();
  writeFile(root, '.claude/commands/spec.md', 'Spec.\n');
  writeFile(root, '.claude/commands/build.md', 'Build.\n');
  writeFile(root, 'com.github.copilot/commands/spec.md', 'Edited by hand.\n');
  writeFile(root, 'com.github.copilot/commands/plan.md', 'Plan.\n');

  const result = run(root, '--check');

  assert.equal(result.status, 1);
  assert.match(result.stdout, /stale\s+com\.github\.copilot\/commands\/spec\.md/);
  assert.match(result.stdout, /missing\s+com\.github\.copilot\/commands\/build\.md/);
  assert.match(result.stdout, /unused\s+com\.github\.copilot\/commands\/plan\.md/);
  assert.equal(readFile(root, 'com.github.copilot/commands/spec.md'), 'Edited by hand.\n');
  assert.equal(exists(root, 'com.github.copilot/commands/build.md'), false);
});

test('copies each agent as .agent.md with ../ link targets moved one level up', () => {
  const root = makeSandbox();
  writeFile(root, 'agents/code-reviewer.md', 'See [docs/agents.md](../docs/agents.md) and [site](https://example.com/../x).\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(
    readFile(root, 'com.github.copilot/agents/code-reviewer.agent.md'),
    'See [docs/agents.md](../../docs/agents.md) and [site](https://example.com/../x).\n',
  );
  assert.equal(exists(root, 'com.github.copilot/agents/code-reviewer.md'), false);
});

test('--check fails on a stale agent copy', () => {
  const root = makeSandbox();
  writeFile(root, 'agents/test-engineer.md', 'See [docs](../docs/agents.md).\n');
  writeFile(root, 'com.github.copilot/agents/test-engineer.agent.md', 'See [docs](../docs/agents.md).\n');

  const result = run(root, '--check');

  assert.equal(result.status, 1);
  assert.match(result.stdout, /stale\s+com\.github\.copilot\/agents\/test-engineer\.agent\.md/);
});
