#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CHECK = path.join(__dirname, 'check.js');

const SCRIPT_THAT_LOGS = (label, extra = '') => `
  const fs = require('node:fs');
  if (process.env.CHECK_MARKER) fs.appendFileSync(process.env.CHECK_MARKER, ${JSON.stringify(label)} + '\\n');
  ${extra}
`;

const PASSING_VALIDATOR = (name) => SCRIPT_THAT_LOGS(`validate-${name}`, `console.log('${name} ok');`);

const PASSING_TEST = (name) => `
  const { test } = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  test('${name} passes', () => {
    if (process.env.CHECK_MARKER) fs.appendFileSync(process.env.CHECK_MARKER, '${name}-test\\n');
    assert.equal(1, 1);
  });
`;

function write(root, rel, content) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function makeSandbox(t, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-check-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  fs.copyFileSync(CHECK, path.join(root, 'scripts', 'check.js'));
  for (const [rel, content] of Object.entries(files)) write(root, rel, content);
  return root;
}

function markerPath(root) {
  return path.join(root, 'marker.txt');
}

function readMarker(root) {
  const file = markerPath(root);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

function run(root, args = [], extraEnv = {}) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'check.js'), ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, CHECK_MARKER: markerPath(root), ...extraEnv },
    timeout: 30000,
  });
}

function defaultFiles() {
  return {
    'scripts/validate-alpha.js': PASSING_VALIDATOR('alpha'),
    'scripts/alpha-test.js': PASSING_TEST('alpha'),
    'scripts/lib/nested-test.js': PASSING_TEST('nested'),
  };
}

function bashIsRunnable() {
  const probe = spawnSync('bash', ['-c', 'exit 0'], { encoding: 'utf8', timeout: 3000 });
  return !probe.error && probe.status === 0;
}

test('lists the repository suite without running it', () => {
  const result = spawnSync(process.execPath, [CHECK, '--list'], {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /validator node scripts\/validate-skills\.js/);
  assert.match(result.stdout, /tests\s+\d+ files/);
  assert.match(result.stdout, /scripts\/lib\/skill-lint-test\.js/);
});

test('--list shows validators, built-in checks, nested tests, and skips execution', (t) => {
  const root = makeSandbox(t, {
    ...defaultFiles(),
    'scripts/sync-shared-references.js': SCRIPT_THAT_LOGS('sync:'),
    'scripts/run-evals.js': SCRIPT_THAT_LOGS('evals:'),
  });
  const result = run(root, ['--list']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Planned checks \(4 steps\):/);
  assert.match(result.stdout, /validator node scripts\/validate-alpha\.js/);
  assert.match(result.stdout, /check\s+node scripts\/sync-shared-references\.js --check/);
  assert.match(result.stdout, /check\s+node scripts\/run-evals\.js --min-rank1 95/);
  assert.match(result.stdout, /tests\s+2 files/);
  assert.match(result.stdout, /scripts\/alpha-test\.js/);
  assert.match(result.stdout, /scripts\/lib\/nested-test\.js/);
  assert.equal(readMarker(root), '');
});

test('runs validators, built-in checks, and tests with the expected arguments', (t) => {
  const root = makeSandbox(t, {
    ...defaultFiles(),
    'scripts/sync-shared-references.js': SCRIPT_THAT_LOGS('sync:', "fs.appendFileSync(process.env.CHECK_MARKER, process.argv.slice(2).join('\\n') + '\\n');"),
    'scripts/run-evals.js': SCRIPT_THAT_LOGS('evals:', "fs.appendFileSync(process.env.CHECK_MARKER, process.argv.slice(2).join('\\n') + '\\n');"),
  });
  const result = run(root, ['--no-hooks']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /\[ok\] validator:validate-alpha\.js/);
  assert.match(result.stdout, /\[ok\] check:shared-references/);
  assert.match(result.stdout, /\[ok\] check:skill-evals/);
  assert.match(result.stdout, /\[ok\] tests \(2 files\)/);
  assert.match(result.stdout, /Summary: 4 passed, 0 failed, 0 skipped, 0 not run/);
  const lines = readMarker(root).split('\n');
  assert.deepEqual(lines.slice(0, 4), ['validate-alpha', 'sync:', '--check', 'evals:']);
  assert.ok(lines.includes('--min-rank1'));
  assert.ok(lines.includes('95'));
  assert.ok(lines.includes('alpha-test'));
  assert.ok(lines.includes('nested-test'));
});

test('--filter selects matching validators and tests, including the tests alias', (t) => {
  const root = makeSandbox(t, {
    'scripts/validate-alpha.js': PASSING_VALIDATOR('alpha'),
    'scripts/validate-beta.js': PASSING_VALIDATOR('beta'),
    'scripts/alpha-test.js': PASSING_TEST('alpha'),
    'scripts/beta-test.js': PASSING_TEST('beta'),
  });

  const beta = run(root, ['--filter', 'beta']);
  assert.equal(beta.status, 0, beta.stdout + beta.stderr);
  assert.match(beta.stdout, /validator:validate-beta\.js/);
  assert.match(beta.stdout, /tests \(1 file\)/);
  assert.doesNotMatch(beta.stdout, /validate-alpha|alpha-test/);
  assert.deepEqual(readMarker(root).trim().split('\n'), ['validate-beta', 'beta-test']);

  fs.rmSync(markerPath(root));
  const testsOnly = run(root, ['--filter', 'tests']);
  assert.equal(testsOnly.status, 0, testsOnly.stdout + testsOnly.stderr);
  assert.match(testsOnly.stdout, /Summary: 1 passed, 0 failed/);
  assert.deepEqual(readMarker(root).trim().split('\n').sort(), ['alpha-test', 'beta-test']);

  const none = run(root, ['--filter', 'does-not-exist']);
  assert.equal(none.status, 2, none.stdout + none.stderr);
  assert.match(none.stderr, /no checks matched --filter "does-not-exist"/);
});

test('a failing validator exits 1 and --fail-fast stops remaining steps', (t) => {
  const files = {
    'scripts/validate-broken.js': SCRIPT_THAT_LOGS('broken', "console.error('broken validator output'); process.exit(1);"),
    'scripts/validate-zgood.js': PASSING_VALIDATOR('zgood'),
    'scripts/alpha-test.js': PASSING_TEST('alpha'),
  };

  const fast = makeSandbox(t, files);
  const fastResult = run(fast, ['--fail-fast']);
  assert.equal(fastResult.status, 1, fastResult.stdout + fastResult.stderr);
  assert.match(fastResult.stdout + fastResult.stderr, /broken validator output/);
  assert.match(fastResult.stdout, /\[FAIL\] validator:validate-broken\.js — exit 1/);
  assert.match(fastResult.stdout, /Stopping after first failure \(--fail-fast\); 2 step\(s\) not run\./);
  assert.match(fastResult.stdout, /Summary: 0 passed, 1 failed, 0 skipped, 2 not run/);
  assert.equal(readMarker(fast), 'broken\n');

  const full = makeSandbox(t, files);
  const fullResult = run(full, []);
  assert.equal(fullResult.status, 1, fullResult.stdout + fullResult.stderr);
  assert.match(fullResult.stdout, /\[ok\] validator:validate-zgood\.js/);
  assert.match(fullResult.stdout, /\[ok\] tests \(1 file\)/);
  assert.match(fullResult.stdout, /Summary: 2 passed, 1 failed, 0 skipped, 0 not run/);
  assert.deepEqual(readMarker(full).trim().split('\n').sort(), ['alpha-test', 'broken', 'validate-zgood']);
});

test('a failing test file fails the batched tests step', (t) => {
  const root = makeSandbox(t, {
    'scripts/failing-test.js': [
      "const { test } = require('node:test');",
      "const assert = require('node:assert/strict');",
      "test('deliberate failure', () => { assert.equal(1, 2); });",
    ].join('\n'),
  });
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const output = result.stdout + result.stderr;
  assert.match(output, /deliberate failure/);
  assert.match(result.stdout, /\[FAIL\] tests \(1 file\) — exit 1/);
  assert.match(result.stdout, /Summary: 0 passed, 1 failed, 0 skipped, 0 not run/);
});

test('--timeout kills a slow step and reports the timeout', (t) => {
  const root = makeSandbox(t, {
    'scripts/validate-slow.js': [
      "console.log('slow validator started');",
      "Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);",
    ].join('\n'),
  });
  const started = Date.now();
  const result = run(root, ['--timeout', '1']);
  const seconds = (Date.now() - started) / 1000;
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /slow validator started/);
  assert.match(result.stdout, /\[FAIL\] validator:validate-slow\.js — timed out after 1s/);
  assert.match(result.stdout, /Summary: 0 passed, 1 failed, 0 skipped, 0 not run/);
  assert.ok(seconds < 4, `timed out too slowly: ${seconds}s`);
});

test('hook tests run only when bash works, and --no-hooks excludes them', (t) => {
  const files = {
    'scripts/validate-alpha.js': PASSING_VALIDATOR('alpha'),
    'hooks/demo-test.sh': '#!/bin/sh\nprintf "hook\\n" >> hook-marker.txt\n',
  };
  const hookMarker = (root) => path.join(root, 'hook-marker.txt');

  const listed = run(makeSandbox(t, files), ['--list']);
  assert.equal(listed.status, 0, listed.stdout + listed.stderr);
  assert.match(listed.stdout, /hook\s+hooks\/demo-test\.sh\s+\[(bash|skipped \(bash not available\))\]/);

  const excludedRoot = makeSandbox(t, files);
  const excluded = run(excludedRoot, ['--no-hooks', '--list']);
  assert.equal(excluded.status, 0, excluded.stdout + excluded.stderr);
  assert.doesNotMatch(excluded.stdout, /hooks\/demo-test\.sh/);
  assert.match(excluded.stdout, /1 hook test\(s\) excluded by --no-hooks\./);

  const excludedRunRoot = makeSandbox(t, files);
  const excludedRun = run(excludedRunRoot, ['--no-hooks']);
  assert.equal(excludedRun.status, 0, excludedRun.stdout + excludedRun.stderr);
  assert.match(excludedRun.stdout, /Skipping 1 hook test\(s\) \(--no-hooks\)\./);
  assert.match(excludedRun.stdout, /Summary: 1 passed, 0 failed, 0 skipped, 0 not run/);
  assert.deepEqual(readMarker(excludedRunRoot).trim().split('\n'), ['validate-alpha']);
  assert.equal(fs.existsSync(hookMarker(excludedRunRoot)), false);

  const root = makeSandbox(t, files);
  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  if (bashIsRunnable()) {
    assert.match(result.stdout, /\[ok\] hook:hooks\/demo-test\.sh/);
    assert.match(result.stdout, /Summary: 2 passed, 0 failed, 0 skipped, 0 not run/);
    assert.deepEqual(readMarker(root).trim().split('\n'), ['validate-alpha']);
    assert.equal(fs.readFileSync(hookMarker(root), 'utf8').trim(), 'hook');
  } else {
    assert.match(result.stdout, /\[skip\] hook:hooks\/demo-test\.sh — skipped \(bash not available\)/);
    assert.match(result.stdout, /Summary: 1 passed, 0 failed, 1 skipped, 0 not run/);
    assert.match(result.stdout, /1 hook test\(s\) skipped because bash is not available\./);
    assert.deepEqual(readMarker(root).trim().split('\n'), ['validate-alpha']);
    assert.equal(fs.existsSync(hookMarker(root)), false);
  }
});

test('rejects invalid options, missing values, and duplicate flags with exit 2', (t) => {
  const root = makeSandbox(t, defaultFiles());
  const cases = [
    [['--bogus'], /Unknown option: --bogus/],
    [['positional'], /Unexpected argument: positional/],
    [['--filter'], /--filter requires a non-empty value/],
    [['--filter', '   '], /--filter requires a non-empty value/],
    [['--filter', '--list'], /--filter requires a non-empty value/],
    [['--filter', 'a', '--filter', 'b'], /Duplicate option: --filter/],
    [['--timeout'], /--timeout must be a positive integer number of seconds/],
    [['--timeout', '0'], /--timeout must be a positive integer number of seconds/],
    [['--timeout', '1.5'], /--timeout must be a positive integer number of seconds/],
    [['--timeout', '1', '--timeout', '2'], /Duplicate option: --timeout/],
    [['--list', '--list'], /Duplicate option: --list/],
    [['--no-hooks', '--no-hooks'], /Duplicate option: --no-hooks/],
    [['--fail-fast', '--fail-fast'], /Duplicate option: --fail-fast/],
    [['--help', '--list'], /Unknown option: --help/],
  ];
  for (const [args, pattern] of cases) {
    const result = run(root, args);
    assert.equal(result.status, 2, `${args.join(' ')}\n${result.stdout}${result.stderr}`);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, pattern);
    assert.match(result.stderr, /Run "node scripts\/check\.js --help" for usage\./);
  }
  assert.equal(readMarker(root), '');
});

test('prints help and errors when nothing is discoverable', (t) => {
  const help = run(makeSandbox(t), ['--help']);
  assert.equal(help.status, 0, help.stdout + help.stderr);
  assert.match(help.stdout, /^Usage: node scripts\/check\.js/);
  assert.match(help.stdout, /--fail-fast/);

  const empty = run(makeSandbox(t));
  assert.equal(empty.status, 2, empty.stdout + empty.stderr);
  assert.match(empty.stderr, /no validators, scripts, tests, or hooks were found/);
});
