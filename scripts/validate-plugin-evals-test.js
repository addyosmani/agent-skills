#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const VALIDATOR = path.join(__dirname, 'validate-plugin-evals.js');

const VALID_PROMPT = [
  '---',
  'description: An alpha request that should fire the alpha skill.',
  'expected_outcome: The alpha skill is invoked and the reply names the result.',
  'max_turns: 12',
  'allowed_tools: [Read, Glob, Grep, Skill]',
  '---',
  '',
  'Please handle alpha.',
  '',
].join('\n');

const VALID_SKILL_FIRED = [
  '---',
  'type: tool_used',
  'tool: Skill',
  'input_match: \'"skill"\\s*:\\s*"(?:[\\w-]+:)?alpha"\'',
  '---',
  '',
].join('\n');

function write(root, rel, content) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function makeSandbox(t, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-plugin-evals-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'scripts', 'lib'), { recursive: true });
  fs.copyFileSync(VALIDATOR, path.join(root, 'scripts', 'validate-plugin-evals.js'));
  fs.copyFileSync(
    path.join(__dirname, 'lib', 'skill-lint.js'),
    path.join(root, 'scripts', 'lib', 'skill-lint.js'),
  );
  write(root, 'skills/alpha/SKILL.md', '# Alpha\n');
  write(root, 'skills/beta/SKILL.md', '# Beta\n');
  for (const [rel, content] of Object.entries(files)) write(root, rel, content);
  return root;
}

function addCase(root, name, { prompt = VALID_PROMPT, graders, files = {} } = {}) {
  const base = `evals/plugin/${name}`;
  if (prompt !== null) write(root, `${base}/prompt.md`, prompt);
  const graderMap = graders ?? { 'skill-fired.md': VALID_SKILL_FIRED };
  for (const [file, content] of Object.entries(graderMap)) {
    write(root, `${base}/graders/${file}`, content);
  }
  for (const [rel, content] of Object.entries(files)) write(root, rel, content);
}

function run(root) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'validate-plugin-evals.js')], {
    cwd: root,
    encoding: 'utf8',
  });
}

function assertPasses(result) {
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /0 error\(s\) — PASSED/);
}

function assertFails(result, patterns) {
  assert.equal(result.status, 1, result.stdout + result.stderr);
  for (const pattern of patterns) assert.match(result.stdout, pattern);
  assert.match(result.stdout, /FAILED/);
}

test('the CLI validates the repository plugin evals', () => {
  const result = spawnSync(process.execPath, [VALIDATOR], {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const summary = result.stdout.match(/(\d+) plugin eval cases checked — 0 error\(s\) — PASSED/);
  assert.ok(summary, result.stdout);
  assert.ok(Number(summary[1]) > 0, 'expected at least one plugin eval case');
});

test('accepts a valid case and reports its grader count', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'alpha-fires');
  const result = run(root);
  assertPasses(result);
  assert.match(result.stdout, /✓ {2}alpha-fires \(1 grader\)/);
  assert.match(result.stdout, /1 plugin eval case checked — 0 error\(s\) — PASSED/);
});

test('accepts valid regex, tool_used, tool_order, llm, and baseline graders', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'all-grader-types', {
    graders: {
      'regex.md': '---\ntype: regex\npattern: \'(^|\\n)Result:\'\nflags: i\nmatch: count:2\nweight: 2.5\narm: with-only\n---\n',
      'contains.md': '---\ntype: regex\npattern: ok\nmatch: contains\n---\n',
      'leading-zero.md': '---\ntype: regex\npattern: ""\nmatch: count:01\n---\n',
      'absence.md': '---\ntype: regex\npattern: TODO\nmatch: not_contains\ntarget: trace\n---\n',
      'file-count.md': '---\ntype: regex\npattern: "\\\\bPASS\\\\b"\ntarget: { source: file, path: report.md }\n---\n',
      'order.md': '---\ntype: tool_order\nbefore: Read\nafter: { tool: Bash, input_match: \'"command"\\s*:\\s*"npm test"\' }\n---\n',
      'judge.md': '---\ntype: llm\nfocus: { source: file, path: result.txt }\n---\n\nPASS if result.txt exists.\n',
      'compare.md': '---\ntype: baseline\nbaseline_file: reference.jsonl\n---\n\nPASS if as good as the baseline.\n',
    },
    files: {
      'evals/plugin/all-grader-types/reference.jsonl': '{"type":"result"}\n',
      'evals/plugin/all-grader-types/graders/not-fired.md': '---\ntype: tool_used\ntool: Skill\ninput_match: \'"skill"\\s*:\\s*"(?:[\\w-]+:)?alpha"\'\nmin: 0\nmax: 0\n---\n',
    },
  });
  const result = run(root);
  assertPasses(result);
  assert.match(result.stdout, /\(9 graders\)/);
});

test('leaves the rest of the case schema to the Claude Code CLI', (t) => {
  const root = makeSandbox(t);
  // The CLI decides all of these: a prompt without frontmatter, an unknown
  // prompt key and out-of-range max_turns, a block list for allowed_tools, a
  // case with no prompt or no graders, an unknown grader type, valid or
  // incomplete focus block mappings, a grader without frontmatter, and
  // non-kebab-case names.
  addCase(root, 'no-graders', { graders: {} });
  addCase(root, 'no-prompt', { prompt: null });
  addCase(root, 'cli-schema', {
    prompt: [
      '---',
      'description: A prompt the CLI checks.',
      'max_turns: 201',
      'mystery: value',
      'allowed_tools:',
      '  - Read',
      '  - Skill',
      '---',
      '',
      'Prompt body.',
      '',
    ].join('\n'),
    graders: {
      'llm-focus.md': '---\ntype: llm\nfocus:\n  source: file\n  path: result.txt\n---\n\nPASS if good.\n',
      'llm-focus-incomplete.md': '---\ntype: llm\nfocus:\n  source: file\n---\n\nPASS if good.\n',
      'unknown.md': '---\ntype: magic\nweight: 0\narm: without-only\nmystery: 1\n---\n',
    },
  });
  addCase(root, 'no-frontmatter-prompt', {
    prompt: '# No frontmatter\n\nPrompt body.\n',
    graders: { 'plain.md': '# Just markdown\n' },
  });
  addCase(root, 'Bad_Case', { graders: { 'Bad_Grader.md': VALID_SKILL_FIRED } });
  const result = run(root);
  assertPasses(result);
  assert.match(result.stdout, /5 plugin eval cases checked — 0 error\(s\) — PASSED/);
});

test('fails when no plugin eval cases are discovered', (t) => {
  const empty = makeSandbox(t);
  assertFails(run(empty), [
    /no plugin eval cases found under evals\/plugin/,
    /0 plugin eval cases checked — 1 error\(s\) — FAILED/,
  ]);

  // A typo in experimental.evals must not silently turn the check off.
  const typo = makeSandbox(t, {
    '.claude-plugin/plugin.json': JSON.stringify({ name: 'test', experimental: { evals: 'evals/plugn' } }),
  });
  addCase(typo, 'alpha-fires');
  const result = run(typo);
  assertFails(result, [
    /no plugin eval cases found under evals\/plugn/,
    /0 plugin eval cases checked — 1 error\(s\) — FAILED/,
  ]);
  assert.doesNotMatch(result.stdout, /alpha-fires/);

  const emptyDir = makeSandbox(t);
  fs.mkdirSync(path.join(emptyDir, 'evals', 'plugin'), { recursive: true });
  assertFails(run(emptyDir), [/no plugin eval cases found under evals\/plugin/]);
});

test('rejects invalid regexes in regex, tool_used, and tool_order graders', (t) => {
  const bad = makeSandbox(t);
  addCase(bad, 'bad-regex', {
    graders: {
      'bad-pattern.md': '---\ntype: regex\npattern: "("\n---\n',
      'bad-flags.md': '---\ntype: regex\npattern: ok\nflags: z\n---\n',
      'bad-input.md': '---\ntype: tool_used\ntool: Skill\ninput_match: "("\n---\n',
      'bad-order.md': '---\ntype: tool_order\nbefore: "Bad Tool"\nafter: { tool: Bash, input_match: "(" }\n---\n',
    },
  });
  assertFails(run(bad), [
    /bad-pattern\.md: pattern is not a valid JavaScript regular expression/,
    /bad-flags\.md: pattern is not a valid JavaScript regular expression/,
    /bad-input\.md: input_match is not a valid JavaScript regular expression/,
    /bad-order\.md: after\.input_match is not a valid JavaScript regular expression/,
    /4 error\(s\) — FAILED/,
  ]);
});

test('rejects invalid regex match options', (t) => {
  const bad = makeSandbox(t);
  addCase(bad, 'bad-match', {
    graders: {
      'count.md': '---\ntype: regex\npattern: ok\nmatch: count:zero\n---\n',
      'other.md': '---\ntype: regex\npattern: ok\nmatch: every\n---\n',
    },
  });
  assertFails(run(bad), [
    /count\.md: match must be "contains", "not_contains", or "count:<non-negative integer>", got "count:zero"/,
    /other\.md: match must be "contains", "not_contains", or "count:<non-negative integer>", got "every"/,
    /2 error\(s\) — FAILED/,
  ]);
});

test('rejects tool_used min above max, including the implicit min of 1', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'bad-tool-used', {
    graders: {
      'range.md': '---\ntype: tool_used\ntool: Bash\nmin: 3\nmax: 1\n---\n',
      'implicit-min.md': '---\ntype: tool_used\ntool: Bash\nmax: 0\n---\n',
      'never.md': '---\ntype: tool_used\ntool: Bash\nmin: 0\nmax: 0\narm: both\n---\n',
      'any-bash.md': '---\ntype: tool_used\ntool: Bash\n---\n',
    },
  });
  const result = run(root);
  assertFails(result, [
    /range\.md: min 3 exceeds max 1/,
    /implicit-min\.md: min 1 exceeds max 0 .*min: 0 and max: 0/,
    /2 error\(s\) — FAILED/,
  ]);
  assert.doesNotMatch(result.stdout, /never\.md|any-bash\.md/);
});

test('rejects a tool_used Skill matcher that names no real skill', (t) => {
  const bad = makeSandbox(t);
  addCase(bad, 'stale-skill', {
    graders: {
      'stale.md': '---\ntype: tool_used\ntool: Skill\ninput_match: \'"skill"\\s*:\\s*"(?:[\\w-]+:)?renamed-skill"\'\n---\n',
      'prefixed.md': '---\ntype: tool_used\ntool: Skill\ninput_match: \'"skill"\\s*:\\s*"agent-skills:alpha"\'\n---\n',
    },
  });
  const result = run(bad);
  assertFails(result, [
    /stale\.md: tool_used Skill input_match does not match any of the 2 skills in skills\//,
    /1 error\(s\) — FAILED/,
  ]);
  assert.doesNotMatch(result.stdout, /prefixed\.md/);

  const good = makeSandbox(t);
  addCase(good, 'other-tools', {
    graders: {
      'bash.md': '---\ntype: tool_used\ntool: Bash\ninput_match: "npm test"\n---\n',
    },
  });
  assertPasses(run(good));
});

test('follows experimental.evals in .claude-plugin/plugin.json and ignores results/mocks', (t) => {
  const root = makeSandbox(t, {
    '.claude-plugin/plugin.json': JSON.stringify({ name: 'test', experimental: { evals: 'quality/evals' } }),
  });
  const customBase = 'quality/evals/grouped/custom-case';
  write(root, `${customBase}/prompt.md`, VALID_PROMPT);
  write(root, `${customBase}/graders/skill-fired.md`, VALID_SKILL_FIRED);
  write(root, 'quality/evals/results/broken/prompt.md', '# not a case\n');
  write(root, 'quality/evals/mocks/tracker/create_issue.md', '# mock, not a case\n');
  const result = run(root);
  assertPasses(result);
  assert.match(result.stdout, /✓ {2}custom-case \(1 grader\)/);

  const bad = makeSandbox(t, {
    '.claude-plugin/plugin.json': JSON.stringify({ name: 'test', experimental: { evals: '../outside' } }),
  });
  assertFails(run(bad), [/experimental\.evals must be a relative path without "\.\."/]);

  const malformed = makeSandbox(t, { '.claude-plugin/plugin.json': '{"experimental":' });
  assertFails(run(malformed), [/\.claude-plugin\/plugin\.json: cannot read experimental\.evals/]);
});
