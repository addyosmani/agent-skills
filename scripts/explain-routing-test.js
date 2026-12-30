#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

function write(root, rel, content) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function writeSkill(root, name, description) {
  write(root, `skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n`);
}

function makeSandbox(t, { skills = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'explain-routing-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'run-evals.js'), path.join(root, 'scripts', 'run-evals.js'));
  fs.copyFileSync(path.join(__dirname, 'explain-routing.js'), path.join(root, 'scripts', 'explain-routing.js'));
  fs.cpSync(path.join(__dirname, 'lib'), path.join(root, 'scripts', 'lib'), { recursive: true });
  if (skills) {
    writeSkill(root, 'alpha', 'Reviews pull requests for correctness, security, and readability. Use when reviewing a diff before merge.');
    writeSkill(root, 'beta', 'Writes failing tests before code changes and runs the test suite. Use when adding tests or fixing a bug.');
    writeSkill(root, 'gamma', 'Documents architecture decisions and writes changelogs. Use when explaining why a design was chosen.');
  }
  return root;
}

function run(root, args) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'explain-routing.js'), ...args], {
    cwd: root,
    encoding: 'utf8',
  });
}

function assertCliError(result, pattern) {
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^explain-routing: /);
  assert.match(result.stderr, pattern);
}

test('explains the top skills in a text table', (t) => {
  const root = makeSandbox(t);
  const result = run(root, ['Review this pull request test before merge', '--top', '2']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /^Prompt: Review this pull request test before merge/);
  assert.match(result.stdout, /Tokens: review, pull, request, test, merg/);
  assert.match(result.stdout, /Unmatched tokens .*: none/);
  const lines = result.stdout.split('\n');
  const first = lines.find((line) => /^1\s+/.test(line));
  const second = lines.find((line) => /^2\s+/.test(line));
  assert.match(first, /^1\s+alpha\s+\d\.\d{3}\s+review \(/);
  assert.match(second, /^2\s+beta\s+\d\.\d{3}\s+test \(/);
  assert.match(result.stdout, /Showing 2 of 3 skills\. Use --top <n> or --all to see more\./);
});

test('--all lists every skill and --top larger than the catalog does not truncate', (t) => {
  const root = makeSandbox(t);
  const all = run(root, ['Review a pull request', '--all']);
  assert.equal(all.status, 0, all.stdout + all.stderr);
  assert.match(all.stdout, /alpha/);
  assert.match(all.stdout, /beta/);
  assert.match(all.stdout, /gamma/);
  assert.doesNotMatch(all.stdout, /Showing \d+ of/);

  const wide = run(root, ['Review a pull request', '--top', '99']);
  assert.equal(wide.status, 0, wide.stdout + wide.stderr);
  assert.match(wide.stdout, /3\s+gamma/);
  assert.doesNotMatch(wide.stdout, /Showing \d+ of/);
});

test('--json matches rankSkills and term contributions sum to each cosine score', (t) => {
  const root = makeSandbox(t);
  const prompt = 'Write a failing test before fixing this bug';
  const result = run(root, [prompt, '--json']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const doc = JSON.parse(result.stdout);

  assert.equal(doc.prompt, prompt);
  assert.equal(doc.total_skills, 3);
  assert.equal(doc.rankings.length, 3);
  assert.deepEqual(doc.unmatched_tokens, []);
  assert.deepEqual(doc.rankings.map((row) => row.rank), [1, 2, 3]);
  assert.equal(doc.rankings[0].skill, 'beta');

  const runner = require(path.join(root, 'scripts', 'run-evals.js'));
  const expected = runner.rankSkills(prompt, runner.buildCorpus(runner.loadSkills()));
  assert.deepEqual(doc.rankings.map((row) => row.skill), expected.map((entry) => entry.name));
  for (const row of doc.rankings) {
    const match = expected.find((entry) => entry.name === row.skill);
    assert.ok(Math.abs(row.score - match.score) < 1e-12, `${row.skill}: ${row.score} vs ${match.score}`);
    const sum = row.terms.reduce((total, term) => total + term.contribution, 0);
    assert.ok(Math.abs(sum - row.score) < 1e-9, `${row.skill}: contributions ${sum} vs score ${row.score}`);
    for (let i = 1; i < row.terms.length; i++) {
      assert.ok(row.terms[i - 1].contribution >= row.terms[i].contribution);
    }
    for (const term of row.terms) {
      assert.equal(typeof term.term, 'string');
      assert.ok(term.queryWeight > 0 && term.documentWeight > 0 && term.contribution > 0);
    }
  }
});

test('--json respects --top and --all', (t) => {
  const root = makeSandbox(t);
  const top = JSON.parse(run(root, ['Review a pull request', '--top', '1', '--json']).stdout);
  assert.equal(top.rankings.length, 1);
  assert.equal(top.total_skills, 3);
  assert.equal(top.rankings[0].skill, 'alpha');

  const all = JSON.parse(run(root, ['Review a pull request', '--all', '--json']).stdout);
  assert.equal(all.rankings.length, 3);
});

test('reports unmatched tokens without dropping the prompt', (t) => {
  const root = makeSandbox(t);
  const withNoise = run(root, ['zebra review pull request', '--json']);
  assert.equal(withNoise.status, 0, withNoise.stdout + withNoise.stderr);
  const doc = JSON.parse(withNoise.stdout);
  assert.deepEqual(doc.unmatched_tokens, ['zebra']);
  assert.ok(doc.tokens.includes('zebra'));
  assert.ok(doc.tokens.includes('review'));
  assert.ok(doc.rankings[0].score > 0);
  assert.ok(!doc.rankings[0].terms.some((term) => term.term === 'zebra'));

  const none = run(root, ['zzzz']);
  assert.equal(none.status, 0, none.stdout + none.stderr);
  assert.match(none.stdout, /Unmatched tokens .*: zzzz/);
  assert.match(none.stdout, /0\.000\s+\(no shared terms\)/);
});

test('accepts a prompt that starts with a dash after -- and prints help', (t) => {
  const root = makeSandbox(t);
  const dashed = run(root, ['--', '--help']);
  assert.equal(dashed.status, 0, dashed.stdout + dashed.stderr);
  assert.match(dashed.stdout, /^Prompt: --help/);
  assert.doesNotMatch(dashed.stdout, /^Usage:/);

  for (const flag of ['--help', '-h']) {
    const help = run(root, [flag]);
    assert.equal(help.status, 0, help.stdout + help.stderr);
    assert.match(help.stdout, /^Usage: node scripts\/explain-routing\.js/);
    assert.match(help.stdout, /--top <n>/);
  }
});

test('rejects invalid invocations before reading skills', (t) => {
  const root = makeSandbox(t);
  const cases = [
    [[], /A non-empty prompt is required/],
    [['   '], /A non-empty prompt is required/],
    [['review', 'extra'], /Unexpected argument: pass the prompt as one quoted argument/],
    [['review', '--dry-run'], /Unknown option: --dry-run/],
    [['review', '--top'], /--top must be a positive integer/],
    [['review', '--top', '0'], /--top must be a positive integer/],
    [['review', '--top', '1.5'], /--top must be a positive integer/],
    [['review', '--top', 'abc'], /--top must be a positive integer/],
    [['review', '--top', '--json'], /--top must be a positive integer/],
    [['review', '--top', '2', '--top', '3'], /Duplicate option: --top/],
    [['review', '--json', '--json'], /Duplicate option: --json/],
    [['review', '--all', '--all'], /Duplicate option: --all/],
    [['review', '--top', '2', '--all'], /--top cannot be combined with --all/],
    [['review', '--all', '--top', '2'], /--top cannot be combined with --all/],
    [['--help', '--json'], /Unknown option: --help/],
  ];
  for (const [args, pattern] of cases) {
    assertCliError(run(root, args), pattern);
  }
});

test('errors when there are no skills to rank', (t) => {
  const root = makeSandbox(t, { skills: false });
  assertCliError(run(root, ['Review this pull request']), /No skills found under skills\//);
});
