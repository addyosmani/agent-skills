#!/usr/bin/env node
/**
 * check.js — one local command for the repository verification suite.
 *
 * The CI workflow runs validators, tests, and hook suites through explicit
 * commands that differ per job and OS, and contributors currently have to copy
 * them out of `.github/workflows/test-plugin-install.yml`. This runner
 * discovers the same checks from the checkout and runs them in one command:
 *
 *   - every scripts/validate-*.js validator (excluding *-test.js)
 *   - sync-shared-references.js --check and run-evals.js --min-rank1 95
 *   - every `*-test.js` file under scripts/ through `node --test` (one batched step)
 *   - hooks/*-test.sh through bash, when a runnable bash is available
 *
 * It is a local convenience runner, not a replacement for CI: the workflow
 * keeps its explicit steps so check names and OS matrices stay stable.
 *
 * Usage:
 *   node scripts/check.js [--list] [--filter <text>] [--no-hooks]
 *                         [--fail-fast] [--timeout <seconds>]
 *
 * Exit codes: 0 = all selected checks passed, 1 = a check failed or timed out,
 * 2 = invalid invocation or nothing matched.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SCRIPTS_DIR = path.join(ROOT, 'scripts');
const HOOKS_DIR = path.join(ROOT, 'hooks');
const BASH_PROBE_TIMEOUT_MS = 3000;
const BUILTIN_CHECKS = [
  { name: 'shared-references', script: 'sync-shared-references.js', args: ['--check'] },
  { name: 'skill-evals', script: 'run-evals.js', args: ['--min-rank1', '95'] },
];

// ─── Discovery ───────────────────────────────────────────────────────────────

function relative(root, file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function walkFiles(dir, files = []) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, files);
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

function discoverEntries() {
  const entries = [];

  if (fs.existsSync(SCRIPTS_DIR)) {
    const rootScripts = fs.readdirSync(SCRIPTS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();

    for (const name of rootScripts.filter((n) => /^validate-.*\.js$/.test(n) && !/-test\.js$/.test(n))) {
      entries.push({
        kind: 'validator',
        label: `validator:${name}`,
        display: `node scripts/${name}`,
        matchText: `validator validate ${name}`,
        command: process.execPath,
        args: [path.join(SCRIPTS_DIR, name)],
      });
    }

    for (const builtin of BUILTIN_CHECKS) {
      const file = path.join(SCRIPTS_DIR, builtin.script);
      if (!fs.existsSync(file)) continue;
      entries.push({
        kind: 'check',
        label: `check:${builtin.name}`,
        display: `node scripts/${builtin.script} ${builtin.args.join(' ')}`,
        matchText: `check ${builtin.name} ${builtin.script} ${builtin.args.join(' ')}`,
        command: process.execPath,
        args: [file, ...builtin.args],
      });
    }

    for (const file of walkFiles(SCRIPTS_DIR).filter((f) => /-test\.js$/.test(path.basename(f)))) {
      const rel = relative(ROOT, file);
      entries.push({
        kind: 'test',
        label: `test:${rel}`,
        display: `node --test ${rel}`,
        matchText: `tests test ${rel}`,
        command: process.execPath,
        args: ['--test', file],
        file,
        rel,
      });
    }
  }

  for (const file of walkFiles(HOOKS_DIR).filter((f) => /-test\.sh$/.test(path.basename(f)))) {
    const rel = relative(ROOT, file);
    entries.push({
      kind: 'hook',
      label: `hook:${rel}`,
      display: `bash ${rel}`,
      matchText: `hooks hook ${rel}`,
      command: 'bash',
      args: [file],
      file,
    });
  }

  return entries;
}

function planChecks(entries, { filter = null } = {}) {
  const needle = filter === null ? null : filter.toLowerCase();
  const selected = needle === null
    ? entries
    : entries.filter((entry) => entry.matchText.toLowerCase().includes(needle));

  const steps = [];
  let testGroup = null;
  for (const entry of selected) {
    if (entry.kind === 'test') {
      if (!testGroup) {
        testGroup = {
          kind: 'tests',
          label: 'tests',
          files: [],
          command: process.execPath,
          args: ['--test'],
          display: '',
          matchText: 'tests',
        };
        steps.push(testGroup);
      }
      testGroup.files.push(entry.file);
      testGroup.args.push(entry.file);
      continue;
    }
    steps.push({ ...entry });
  }

  for (const step of steps) {
    if (step.kind !== 'tests') continue;
    const count = step.files.length;
    step.label = `tests (${count} file${count === 1 ? '' : 's'})`;
    step.display = `node --test ${step.files.map((file) => relative(ROOT, file)).join(' ')}`;
  }

  return steps;
}

// ─── Argument parsing ────────────────────────────────────────────────────────

function usage() {
  return [
    'Usage: node scripts/check.js [options]',
    '',
    'Runs the repository validators, routing checks, Node tests, and hook tests.',
    '',
    'Options:',
    '  --list             List the selected checks without running them',
    '  --filter <text>    Run only checks whose name, script, or path contains <text>',
    '  --no-hooks         Skip hooks/*-test.sh (useful on hosts without bash)',
    '  --fail-fast        Stop after the first failing check',
    '  --timeout <secs>   Per-step timeout in seconds',
    '  -h, --help         Show this help',
    '',
    'Exit codes: 0 = passed, 1 = failed/timed out, 2 = invalid invocation or no matches.',
  ].join('\n');
}

function parseArgs(args) {
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    return { help: true };
  }

  const options = {
    list: false,
    noHooks: false,
    failFast: false,
    timeoutMs: null,
    filter: null,
  };
  const seen = new Set();

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--list' || arg === '--no-hooks' || arg === '--fail-fast') {
      if (seen.has(arg)) throw new Error(`Duplicate option: ${arg}`);
      seen.add(arg);
      if (arg === '--list') options.list = true;
      if (arg === '--no-hooks') options.noHooks = true;
      if (arg === '--fail-fast') options.failFast = true;
      continue;
    }
    if (arg === '--filter' || arg === '--timeout') {
      if (seen.has(arg)) throw new Error(`Duplicate option: ${arg}`);
      seen.add(arg);
      const raw = args[++i];
      if (arg === '--filter') {
        if (raw === undefined || !raw.trim() || raw.startsWith('--')) {
          throw new Error('--filter requires a non-empty value');
        }
        options.filter = raw;
      } else {
        if (raw === undefined || !/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
          throw new Error('--timeout must be a positive integer number of seconds');
        }
        options.timeoutMs = Number(raw) * 1000;
      }
      continue;
    }
    if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
    throw new Error(`Unexpected argument: ${arg}`);
  }

  return options;
}

// ─── Execution ───────────────────────────────────────────────────────────────

function probeBash(command = 'bash') {
  const result = spawnSync(command, ['-c', 'exit 0'], {
    stdio: 'ignore',
    timeout: BASH_PROBE_TIMEOUT_MS,
    windowsHide: true,
  });
  return !result.error && result.status === 0;
}

function formatList(steps, bashAvailable, hooksExcluded) {
  if (steps.length === 0) return 'No checks selected.';
  const lines = [`Planned checks (${steps.length} step${steps.length === 1 ? '' : 's'}):`];
  for (const step of steps) {
    const prefix = step.kind === 'validator' ? 'validator'
      : step.kind === 'check' ? 'check'
        : step.kind === 'tests' ? 'tests' : 'hook';
    if (step.kind === 'hook') {
      const note = hooksExcluded
        ? 'skipped (--no-hooks)'
        : bashAvailable ? 'bash' : 'skipped (bash not available)';
      lines.push(`  ${prefix.padEnd(9)} ${relative(ROOT, step.file)}  [${note}]`);
    } else if (step.kind === 'tests') {
      lines.push(`  ${prefix.padEnd(9)} ${step.files.length} file${step.files.length === 1 ? '' : 's'}`);
      for (const file of step.files) lines.push(`            ${relative(ROOT, file)}`);
    } else {
      lines.push(`  ${prefix.padEnd(9)} ${step.display}`);
    }
  }
  return lines.join('\n');
}

function elapsedSeconds(startMs) {
  return ((Date.now() - startMs) / 1000).toFixed(1);
}

function main(args = process.argv.slice(2)) {
  let options;
  try {
    options = parseArgs(args);
  } catch (error) {
    console.error(`check: ${error.message}\nRun "node scripts/check.js --help" for usage.`);
    return 2;
  }
  if (options.help) {
    console.log(usage());
    return 0;
  }

  const allEntries = discoverEntries();
  const hookCount = allEntries.filter((entry) => entry.kind === 'hook').length;
  const entries = options.noHooks ? allEntries.filter((entry) => entry.kind !== 'hook') : allEntries;
  const steps = planChecks(entries, { filter: options.filter });

  if (steps.length === 0) {
    console.error(
      options.filter
        ? `check: no checks matched --filter ${JSON.stringify(options.filter)}`
        : 'check: no validators, scripts, tests, or hooks were found',
    );
    return 2;
  }

  const hasHooks = steps.some((step) => step.kind === 'hook');
  const bashAvailable = hasHooks ? probeBash() : false;
  if (hasHooks && !bashAvailable) {
    for (const step of steps) {
      if (step.kind === 'hook') step.skipReason = 'bash not available';
    }
  }

  if (options.list) {
    console.log(formatList(steps, bashAvailable, options.noHooks && hookCount > 0));
    if (options.noHooks && hookCount > 0) console.log(`\n${hookCount} hook test(s) excluded by --no-hooks.`);
    return 0;
  }

  console.log(`Running checks from ${ROOT}`);
  if (options.noHooks && hookCount > 0) console.log(`Skipping ${hookCount} hook test(s) (--no-hooks).`);
  if (options.filter) console.log(`Filter: ${options.filter}`);

  const runStart = Date.now();
  let passed = 0;
  let failed = 0;
  let skipped = 0;
  let executed = 0;
  // When check.js is invoked from inside `node --test`, Node marks the child
  // with NODE_TEST_CONTEXT; a nested `node --test` then skips its files. Strip
  // it so the runner behaves the same from a shell and from a test harness.
  const childEnv = { ...process.env };
  delete childEnv.NODE_TEST_CONTEXT;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (step.skipReason) {
      skipped++;
      console.log(`\n[skip] ${step.label} — skipped (${step.skipReason})`);
      continue;
    }

    executed++;
    console.log(`\n[run] ${step.label}`);
    console.log(`  $ ${step.display}`);
    const stepStart = Date.now();
    const result = spawnSync(step.command, step.args, {
      cwd: ROOT,
      env: childEnv,
      stdio: 'inherit',
      timeout: options.timeoutMs ?? undefined,
      windowsHide: true,
    });
    const seconds = elapsedSeconds(stepStart);

    if (result.error) {
      failed++;
      const reason = result.error.code === 'ETIMEDOUT'
        ? `timed out after ${options.timeoutMs / 1000}s`
        : `could not start: ${result.error.message}`;
      console.log(`[FAIL] ${step.label} — ${reason} (${seconds}s)`);
    } else if (result.status === 0) {
      passed++;
      console.log(`[ok] ${step.label} (${seconds}s)`);
    } else {
      failed++;
      const how = result.status !== null ? `exit ${result.status}` : `signal ${result.signal ?? 'unknown'}`;
      console.log(`[FAIL] ${step.label} — ${how} (${seconds}s)`);
    }

    if (failed > 0 && options.failFast) {
      const notRun = steps.length - i - 1;
      console.log(`\nStopping after first failure (--fail-fast); ${notRun} step(s) not run.`);
      break;
    }
  }

  const totalSeconds = elapsedSeconds(runStart);
  const notRun = steps.length - passed - failed - skipped;
  console.log(
    `\nSummary: ${passed} passed, ${failed} failed, ${skipped} skipped, ${notRun} not run — ${totalSeconds}s`,
  );
  if (skipped > 0) console.log(`${skipped} hook test(s) skipped because bash is not available.`);
  return failed > 0 ? 1 : 0;
}

if (require.main === module) {
  process.exitCode = main();
}

module.exports = {
  parseArgs,
  discoverEntries,
  planChecks,
  probeBash,
  formatList,
  main,
};
