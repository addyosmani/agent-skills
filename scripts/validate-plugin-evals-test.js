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

test('accepts all documented prompt fields and grader types', (t) => {
  const root = makeSandbox(t);
  const prompt = [
    '---',
    'schema_version: "1.1"',
    'name: My Alpha Case',
    'description: A complete prompt.',
    'tags: [smoke, alpha]',
    'plugins: ["../.."]',
    'runs: 5',
    'expected_outcome: Everything passes.',
    'model: claude-sonnet-5',
    'max_turns: 200',
    'timeout_seconds: 3600',
    'allowed_tools: [Read, Glob, Grep, Skill]',
    'disallowed_tools: [Agent, TaskStop]',
    'append_system_prompt: Be concise.',
    'env: { EVAL_MODE: "fast", EVAL_TAGS: "a,b" }',
    '---',
    '',
    'Handle alpha and write result.txt.',
    '',
  ].join('\n');
  addCase(root, 'all-grader-types', {
    prompt,
    graders: {
      'regex.md': '---\ntype: regex\npattern: \'(^|\\n)Result:\'\nflags: i\nmatch: count:2\ntarget: last_message\nweight: 2.5\narm: with-only\n---\n',
      'file.md': '---\ntype: file_exists\npath: "result.txt"\nexists: true\n---\n',
      'order.md': '---\ntype: tool_order\nbefore: Read\nafter: { tool: Bash, input_match: \'"command"\\s*:\\s*"npm test"\' }\n---\n',
      'judge.md': '---\ntype: llm\nfocus: { source: file, path: result.txt }\n---\n\nPASS if result.txt exists.\n',
      'compare.md': '---\ntype: baseline\nbaseline_file: reference.jsonl\n---\n\nPASS if as good as the baseline.\n',
    },
    files: {
      'evals/plugin/all-grader-types/reference.jsonl': '{"type":"result"}\n',
      'evals/plugin/all-grader-types/graders/not-fired.md': '---\ntype: tool_used\ntool: Skill\ninput_match: \'"skill"\\s*:\\s*"(?:[\\w-]+:)?alpha"\'\nmin: 0\nmax: 0\narm: both\n---\n',
    },
  });
  const result = run(root);
  assertPasses(result);
  assert.match(result.stdout, /\(6 graders\)/);
});

test('discovers a case with graders but no prompt and reports it', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'missing-prompt', { prompt: null });
  assertFails(run(root), [/missing-prompt/, /prompt\.md: missing prompt\.md/]);
});

test('rejects missing or empty graders and malformed prompt frontmatter', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'no-graders', { graders: {} });
  addCase(root, 'bad-prompt', {
    prompt: '# No frontmatter\n\nPrompt body.\n',
    graders: { 'one.md': VALID_SKILL_FIRED },
  });
  addCase(root, 'empty-body', {
    prompt: '---\nmax_turns: 12\n---\n\n',
    graders: { 'one.md': VALID_SKILL_FIRED },
  });
  assertFails(run(root), [
    /graders\/: at least one grader Markdown file is required/,
    /prompt\.md: missing or malformed YAML frontmatter block/,
    /prompt\.md: prompt body is empty/,
  ]);
});

test('rejects unknown prompt keys and invalid prompt values', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'bad-prompt-fields', {
    prompt: [
      '---',
      'description: ""',
      'max_turns: 201',
      'runs: 51',
      'timeout_seconds: 0',
      'allowed_tools: Read, Glob',
      'schema_version: "1.0"',
      'name: ""',
      'mystery: value',
      'env: { MODE: fast }',
      '---',
      '',
      'Prompt body.',
    ].join('\n'),
  });
  assertFails(run(root), [
    /unknown frontmatter key 'mystery'/,
    /'description' must not be empty/,
    /'max_turns' must be an integer from 1 to 200/,
    /'runs' must be an integer from 1 to 50/,
    /'timeout_seconds' must be an integer from 1 to 3600/,
    /'allowed_tools' must be a flow list/,
    /schema_version must be "1\.1"/,
    /case name must be a non-empty string/,
    /env key "MODE" must match EVAL_\[A-Z0-9_\]\*/,
  ]);
});

test('rejects unknown grader types and keys, invalid weights and arms', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'bad-grader-fields', {
    graders: {
      'unknown-type.md': '---\ntype: magic\n---\n',
      'typo-key.md': '---\ntype: regex\npattern: ok\nimput_match: x\n---\n',
      'bad-weight.md': '---\ntype: file_exists\npath: x\nweight: 0\narm: without-only\n---\n',
    },
  });
  assertFails(run(root), [
    /graders\/unknown-type\.md: unknown grader type "magic"/,
    /graders\/typo-key\.md: unknown key 'imput_match' for grader type 'regex'/,
    /graders\/bad-weight\.md: weight must be a positive number/,
    /graders\/bad-weight\.md: arm must be "both" or "with-only"/,
  ]);
});

test('rejects invalid regex options and accepts absence-match options', (t) => {
  const bad = makeSandbox(t);
  addCase(bad, 'bad-regex', {
    graders: {
      'bad-pattern.md': '---\ntype: regex\npattern: "("\n---\n',
      'bad-flags.md': '---\ntype: regex\npattern: ok\nflags: z\n---\n',
      'bad-match.md': '---\ntype: regex\npattern: ok\nmatch: count:zero\n---\n',
      'bad-target.md': '---\ntype: regex\npattern: ok\ntarget: everything\n---\n',
    },
  });
  assertFails(run(bad), [
    /bad-pattern\.md: pattern is not a valid JavaScript regular expression/,
    /bad-flags\.md: flags must contain only JavaScript regex flags/,
    /bad-match\.md: match must be "not_contains" or "count:<non-negative integer>"/,
    /bad-target\.md: target must be last_message, trace, files, mock_calls/,
  ]);

  const good = makeSandbox(t);
  addCase(good, 'good-regex', {
    graders: {
      'absence.md': '---\ntype: regex\npattern: TODO\nmatch: not_contains\ntarget: trace\n---\n',
      'file-count.md': '---\ntype: regex\npattern: "\\\\bPASS\\\\b"\ntarget: { source: file, path: report.md }\n---\n',
    },
  });
  assertPasses(run(good));
});

test('rejects a tool_used Skill matcher that names no real skill', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'stale-skill', {
    graders: {
      'stale.md': '---\ntype: tool_used\ntool: Skill\ninput_match: \'"skill"\\s*:\\s*"(?:[\\w-]+:)?renamed-skill"\'\n---\n',
      'invalid.md': '---\ntype: tool_used\ntool: Skill\ninput_match: "("\n---\n',
    },
  });
  assertFails(run(root), [
    /stale\.md: tool_used Skill input_match does not match any of the 2 skills in skills\//,
    /invalid\.md: input_match is not a valid JavaScript regular expression/,
  ]);
});

test('validates tool_used min/max ranges and non-Skill tool matchers', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'bad-tool-used', {
    graders: {
      'range.md': '---\ntype: tool_used\ntool: Bash\nmin: 3\nmax: 1\n---\n',
      'implicit-min.md': '---\ntype: tool_used\ntool: Bash\nmax: 0\n---\n',
      'bad-min.md': '---\ntype: tool_used\ntool: Bash\nmin: -1\n---\n',
      'bad-tool.md': '---\ntype: tool_used\ntool: "Bash("\n---\n',
    },
  });
  assertFails(run(root), [
    /range\.md: min 3 exceeds max 1/,
    /implicit-min\.md: min 1 exceeds max 0 .*min: 0 and max: 0/,
    /bad-min\.md: min must be a non-negative integer/,
    /bad-tool\.md: tool has invalid tool name "Bash\("/,
  ]);

  const good = makeSandbox(t);
  addCase(good, 'good-tool-used', {
    graders: {
      'never.md': '---\ntype: tool_used\ntool: Bash\nmin: 0\nmax: 0\narm: both\n---\n',
      'any-bash.md': '---\ntype: tool_used\ntool: Bash\n---\n',
    },
  });
  assertPasses(run(good));
});

test('validates tool_order and file_exists options', (t) => {
  const bad = makeSandbox(t);
  addCase(bad, 'bad-grader-options', {
    graders: {
      'order.md': '---\ntype: tool_order\nbefore: "Bad Tool"\nafter: { tool: Bash, input_match: "(" }\n---\n',
      'file.md': '---\ntype: file_exists\npath: ""\nexists: yes\n---\n',
    },
  });
  assertFails(run(bad), [
    /order\.md: before has invalid tool name "Bad Tool"/,
    /order\.md: after\.input_match is not a valid JavaScript regular expression/,
    /file\.md: file_exists requires a non-empty path glob/,
    /file\.md: exists must be true or false/,
  ]);

  const good = makeSandbox(t);
  addCase(good, 'good-other-graders', {
    graders: {
      'order.md': '---\ntype: tool_order\nbefore: Read\nafter: { tool: Bash, input_match: \'"command"\\s*:\\s*"npm test"\' }\n---\n',
      'file.md': '---\ntype: file_exists\npath: "dist/**/*.js"\nexists: false\n---\n',
    },
  });
  assertPasses(run(good));
});

test('requires rubric text for llm and baseline graders and checks focus', (t) => {
  const bad = makeSandbox(t);
  addCase(bad, 'bad-judges', {
    graders: {
      'empty-llm.md': '---\ntype: llm\nfocus: summary\n---\n',
      'bad-baseline.md': '---\ntype: baseline\nbaseline_file: ../outside.jsonl\n---\n\nPASS if good.\n',
      'missing-baseline.md': '---\ntype: baseline\nbaseline_file: nope.jsonl\n---\n\nPASS if good.\n',
      'absolute-baseline.md': '---\ntype: baseline\nbaseline_file: /tmp/ref.jsonl\n---\n\nPASS if good.\n',
    },
  });
  assertFails(run(bad), [
    /empty-llm\.md: llm grader needs a rubric in its body or criteria/,
    /empty-llm\.md: focus must be last_message, trace, files, mock_calls/,
    /bad-baseline\.md: baseline_file escapes the case directory: \.\.\/outside\.jsonl/,
    /missing-baseline\.md: baseline_file does not exist: nope\.jsonl/,
    /absolute-baseline\.md: baseline_file must be relative to the case directory/,
  ]);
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

test('rejects non-kebab-case case and grader names', (t) => {
  const root = makeSandbox(t);
  addCase(root, 'Bad_Case', {
    graders: {
      'Bad_Grader.md': VALID_SKILL_FIRED,
    },
  });
  assertFails(run(root), [
    /Bad_Case: case directory name is not lowercase-hyphen-separated/,
    /graders\/Bad_Grader\.md: grader filename is not lowercase-hyphen-separated/,
  ]);
});
