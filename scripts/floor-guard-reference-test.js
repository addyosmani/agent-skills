#!/usr/bin/env node

'use strict';

// Contract test for skills/constraint-driven-development/references/floor-guard.md.
// The fenced `js` block is extracted unchanged and run, with real git, against small
// fixtures: each is a fresh repository with one source file, one test file and a
// CONSTRAINTS.md carrying a floor bullet, a coverage minimum, a bundle maximum and an
// Exceptions table. Loosening moves must exit 1, tightening and no-op moves must exit 0.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { after, before, test } = require('node:test');

const REFERENCE = path.join(
  __dirname, '..', 'skills', 'constraint-driven-development', 'references', 'floor-guard.md',
);
const CONSTRAINTS = [
  '# Constraints',
  '',
  'Last reviewed: 2026-08-08 by @owner',
  '',
  '## Floor',
  '- No skipped tests.',
  '- Latency: p95 under 200 ms and p99 under 900 ms.',
  '',
  '| Dimension | Rule |',
  '|---|---|',
  '| Coverage | >= 80% |',
  '| Bundle | <= 200 KB |',
  '',
  '## Exceptions',
  '',
  '| ID | Rule | Owner | Expires |',
  '|---|---|---|---|',
  '| W1 | no-explicit-any | @owner | 2026-11-01 |',
  '',
].join('\n');

let scratch;
let guard;
const sandboxes = [];

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-floor-guard-test-'));
  const source = fs.readFileSync(REFERENCE, 'utf8');
  const match = source.match(/```js\n([\s\S]*?)\n```/);
  assert.ok(match, 'floor-guard.md must contain one fenced js block');
  guard = path.join(scratch, 'floor-guard.mjs');
  fs.writeFileSync(guard, match[1] + '\n');
});

after(() => {
  for (const dir of sandboxes) fs.rmSync(dir, { recursive: true, force: true });
  if (scratch) fs.rmSync(scratch, { recursive: true, force: true });
});

function git(cwd, ...args) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Floor Guard Test',
      GIT_AUTHOR_EMAIL: 'floor-guard@example.invalid',
      GIT_COMMITTER_NAME: 'Floor Guard Test',
      GIT_COMMITTER_EMAIL: 'floor-guard@example.invalid',
      GIT_CONFIG_GLOBAL: '/dev/null',
    },
  });
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout;
}

function makeRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-floor-guard-fixture-'));
  sandboxes.push(root);
  git(root, 'init', '-q');
  fs.writeFileSync(path.join(root, 'app.js'), 'module.exports = 1;\n');
  fs.writeFileSync(
    path.join(root, 'app.test.js'),
    "const assert = require('assert');\nassert.equal(require('./app'), 1);\n",
  );
  fs.writeFileSync(path.join(root, 'CONSTRAINTS.md'), CONSTRAINTS);
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'baseline');
  return root;
}

function editConstraints(root, from, to) {
  const file = path.join(root, 'CONSTRAINTS.md');
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(text.includes(from), `fixture CONSTRAINTS.md must contain ${JSON.stringify(from)}`);
  fs.writeFileSync(file, text.replace(from, to));
}

function commitFile(root, name, text) {
  fs.writeFileSync(path.join(root, name), text);
  git(root, 'add', name);
  git(root, 'commit', '-qm', `add ${name}`);
}

function runGuard(root, cwd = root) {
  return spawnSync(process.execPath, [guard, '--base', 'HEAD'], { cwd, encoding: 'utf8' });
}

const cases = [
  ['unchanged repository is clean', 0, () => {}],
  ['a suppression added to a tracked file is a violation', 1, (root) => {
    fs.writeFileSync(path.join(root, 'app.js'), '// @ts-ignore\nmodule.exports = 1;\n');
  }],
  ['a suppression in a new untracked file is a violation', 1, (root) => {
    fs.writeFileSync(path.join(root, 'new.js'), '// @ts-ignore\nmodule.exports = 1;\n');
  }],
  ['a skipped test in a new untracked file is a violation', 1, (root) => {
    fs.writeFileSync(path.join(root, 'new.test.js'), "test.skip('regression', () => {});\n");
  }],
  ['a suppression in a staged new file is a violation', 1, (root) => {
    fs.writeFileSync(path.join(root, 'new.js'), '// @ts-ignore\nmodule.exports = 1;\n');
    git(root, 'add', '-A');
  }],
  ['a deleted test file is a violation', 1, (root) => {
    fs.unlinkSync(path.join(root, 'app.test.js'));
  }],
  ['a staged deleted test file is a violation', 1, (root) => {
    fs.unlinkSync(path.join(root, 'app.test.js'));
    git(root, 'add', '-A');
  }],
  ['an assertion removed from a surviving test file is a violation', 1, (root) => {
    fs.writeFileSync(path.join(root, 'app.test.js'), "const assert = require('assert');\n");
  }],
  ['lowering a minimum is a violation', 1, (root) => {
    editConstraints(root, '| Coverage | >= 80% |', '| Coverage | >= 60% |');
  }],
  ['raising a minimum is silent', 0, (root) => {
    editConstraints(root, '| Coverage | >= 80% |', '| Coverage | >= 90% |');
  }],
  ['raising a maximum is a violation', 1, (root) => {
    editConstraints(root, '| Bundle | <= 200 KB |', '| Bundle | <= 300 KB |');
  }],
  ['lowering a maximum is silent', 0, (root) => {
    editConstraints(root, '| Bundle | <= 200 KB |', '| Bundle | <= 150 KB |');
  }],
  ['deleting one threshold from a rule is a violation', 1, (root) => {
    editConstraints(root, 'p95 under 200 ms and p99 under 900 ms.', 'p95 under 200 ms.');
  }],
  ['a number inserted before a threshold is silent', 0, (root) => {
    editConstraints(root, '| Coverage | >= 80% |', '| Coverage | per ADR 7, >= 80% |');
  }],
  ['adding a threshold to a rule is silent', 0, (root) => {
    editConstraints(root, '| Bundle | <= 200 KB |', '| Bundle | <= 200 KB, <= 60 KB gzipped |');
  }],
  ['a deleted floor rule is a violation', 1, (root) => {
    editConstraints(root, '- No skipped tests.\n', '');
  }],
  ['a new exception row is a violation', 1, (root) => {
    const file = path.join(root, 'CONSTRAINTS.md');
    fs.appendFileSync(file, '| W2 | temporary waiver | @owner | 2026-10-01 |\n');
  }],
];

for (const [name, expectedExit, mutate] of cases) {
  test(`floor guard: ${name}`, () => {
    const root = makeRepo();
    mutate(root);
    const result = runGuard(root);
    assert.equal(
      result.status, expectedExit,
      `expected exit ${expectedExit}, got ${result.status}\nstdout: ${result.stdout}\nstderr: ${result.stderr}`,
    );
  });
}

test('floor guard: a removed exception row is silent', () => {
  const root = makeRepo();
  editConstraints(root, '| W1 | no-explicit-any | @owner | 2026-11-01 |\n', '');
  const result = runGuard(root);
  assert.equal(result.status, 0, result.stderr);
});

test('floor guard: a missing merge base exits 2, never 0', () => {
  const root = makeRepo();
  const result = spawnSync(process.execPath, [guard, '--base', 'no-such-ref'], {
    cwd: root, encoding: 'utf8',
  });
  assert.equal(result.status, 2, result.stderr);
});

// A test file is known by its name or by its folder, and projects use many of both.
const TEST_FILES = [
  ['src/__tests__/api.js', 'expect(api()).toBe(1);'],
  ['tests/api.ts', 'expect(api()).toBe(1);'],
  ['scripts/api-test.js', 'assert.equal(api(), 1);'],
  ['internal/api_test.go', 'assert.Equal(t, 1, Api())'],
  ['tests/test_api.py', 'self.assertEqual(api(), 1)'],
  ['spec/models/api_spec.rb', 'expect(api).to eq(1)'],
  ['src/test/java/ApiTest.java', 'assertEquals(1, api());'],
  ['tests/api.rs', 'assert_eq!(api(), 1);'],
  ['lib/api_test.dart', 'expect(api(), 1);'],
  ['src/test_api.cpp', 'assert(api() == 1);'],
  ['src/api-spec.js', 'expect(api()).toBe(1);'],
  ['lib/api_spec.rb', 'expect(api).to eq(1)'],
  ['src/ApiSpec.scala', 'assert(api == 1)'],
  ['src/ApiTests.cs', 'Assert.Equal(1, Api()); // assert'],
];

for (const [name, assertion] of TEST_FILES) {
  test(`floor guard: ${name} is a test file`, () => {
    const root = makeRepo();
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    commitFile(root, name, `setup();\n${assertion}\n`);

    fs.writeFileSync(path.join(root, name), 'setup();\n');
    const weakened = runGuard(root);
    assert.equal(weakened.status, 1, weakened.stderr);
    assert.ok(weakened.stderr.includes(`[assertion-removed] ${name}:2`), weakened.stderr);

    fs.unlinkSync(path.join(root, name));
    const deleted = runGuard(root);
    assert.equal(deleted.status, 1, deleted.stderr);
    assert.ok(deleted.stderr.includes(`[test-deleted] ${name}`), deleted.stderr);
  });
}

for (const name of [
  'src/latest_release.js', // "test_" in the middle of a word
  'src/Contest.java',
  'docs/openapi-spec.yaml',
  'tests/README.md',
  'tests/fixtures/order.json',
]) {
  test(`floor guard: ${name} is not a test file`, () => {
    const root = makeRepo();
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    commitFile(root, name, 'setup();\nassert(input);\n');

    fs.writeFileSync(path.join(root, name), 'setup();\n');
    const edited = runGuard(root);
    assert.equal(edited.status, 0, edited.stderr);

    fs.unlinkSync(path.join(root, name));
    const deleted = runGuard(root);
    assert.equal(deleted.status, 0, deleted.stderr);
  });
}

test('floor guard: a threshold with no readable direction is reported when it changes', () => {
  const root = makeRepo();
  editConstraints(root, '| W1 | no-explicit-any | @owner | 2026-11-01 |', '| W1 | no-explicit-any | @owner | 2027-11-01 |');
  const result = runGuard(root);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /threshold-changed/);
});

test('floor guard: a renamed rule is reported as removed, with a note that its label may have changed', () => {
  const root = makeRepo();
  editConstraints(root, '| Coverage | >= 80% |', '| Code coverage | >= 80% |');
  const result = runGuard(root);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /\[rule-removed\]/);
  assert.match(result.stderr, /label changed/);
});

test('floor guard: a threshold that loses its direction words is reported as removed, with a note saying so', () => {
  const root = makeRepo();
  editConstraints(root, '| Coverage | >= 80% |', '| Coverage | 80% |');
  const result = runGuard(root);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /\[threshold-removed\]/);
  assert.match(result.stderr, /direction words/);
});

// Inside a hunk every line is content. An added line that starts with `++` shows in the diff
// as `+++...`, and a removed line that starts with `--` as `---...`: neither is a file header.
test('floor guard: an added line that starts with ++ is still checked', () => {
  const root = makeRepo();
  fs.writeFileSync(
    path.join(root, 'app.js'),
    'let n = 0;\n++n; // eslint-disable-line no-plusplus\nmodule.exports = n;\n',
  );
  const result = runGuard(root);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /\[silenced-checker\] app\.js:/);
});

test('floor guard: an added line that starts with "++ " does not rename the file for later hunks', () => {
  const root = makeRepo();
  commitFile(root, 'counter.test.js', [
    "const assert = require('assert');",
    'let n = 0;',
    'n += 1;',
    'const m = 2;',
    'assert.equal(n, 1);',
    'assert.equal(m, 2);',
    '',
  ].join('\n'));
  const file = path.join(root, 'counter.test.js');
  const text = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, text.replace('n += 1;', '++ n;').replace('assert.equal(m, 2);\n', ''));
  const result = runGuard(root);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /\[assertion-removed\] counter\.test\.js:/);
});

test('floor guard: a removed line that starts with -- is still checked', () => {
  const root = makeRepo();
  commitFile(root, 'countdown.test.js', [
    "const assert = require('assert');",
    'let n = 1;',
    '--n; assert.equal(n, 0);',
    '',
  ].join('\n'));
  const file = path.join(root, 'countdown.test.js');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('--n; assert.equal(n, 0);\n', ''));
  const result = runGuard(root);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /\[assertion-removed\] countdown\.test\.js:/);
});

// `git ls-files` lists only the current directory's subtree, relative to it, while `git diff`
// covers the whole tree with paths from the top. Run from a subfolder, the guard has to see the
// same files, under the same names, as it does from the top.
test('floor guard: run from a subfolder, an untracked file outside it is still checked', () => {
  const root = makeRepo();
  fs.mkdirSync(path.join(root, 'sub'));
  fs.writeFileSync(path.join(root, 'new.js'), '// @ts-ignore\nmodule.exports = 1;\n');
  const result = runGuard(root, path.join(root, 'sub'));
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /\[silenced-checker\] new\.js:/);
});

test('floor guard: run from a subfolder, an untracked file inside it is named from the top', () => {
  const root = makeRepo();
  fs.mkdirSync(path.join(root, 'sub'));
  fs.writeFileSync(path.join(root, 'sub', 'new.js'), '// @ts-ignore\nmodule.exports = 1;\n');
  const result = runGuard(root, path.join(root, 'sub'));
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /\[silenced-checker\] sub\/new\.js:/);
});

// `.skip` and `.todo` are also ordinary names: a query's offset, an iterator, a to-do item, a CSS class.
// `e2e/app.js`, `conftest.py` and `Smoke.cs` are not known as test files, so only a clear skip counts there.
for (const [name, file, line, expectedExit] of [
  ['it.skip.each', 'e2e/app.js', "it.skip.each([1, 2])('adds %i', () => {});", 1],
  ['test.skip with a condition', 'e2e/app.js', "test.skip(browserName === 'firefox', 'flaky');", 1],
  ['test.todo', 'e2e/app.js', "test.todo('adds');", 1],
  ['describe.skip without a call', 'e2e/app.js', 'const describeOnCi = process.env.CI ? describe : describe.skip;', 1],
  ['context.skip without a call', 'e2e/app.js', 'const contextOnCi = process.env.CI ? context : context.skip;', 1],
  ['suite.skip', 'e2e/app.js', 'suite.skip(name, () => {});', 1],
  ['a skip on a custom runner', 'e2e/app.js', "itOnLinux.skip('adds', () => {});", 1],
  ['this.skip in Mocha', 'e2e/app.js', 'this.skip();', 1],
  ['t.skip in node:test', 'e2e/app.js', 't.skip(reason);', 1],
  ['xit', 'e2e/app.js', 'xit(name, () => {});', 1],
  ['xdescribe', 'e2e/app.js', 'xdescribe(name, () => {});', 1],
  ['pytest.mark.skip without a call', 'conftest.py', 'slow = pytest.mark.skip', 1],
  ['@pytest.mark.skipif', 'conftest.py', '@pytest.mark.skipif(sys.platform == "win32", reason="posix")', 1],
  ['unittest.skip', 'conftest.py', '@unittest.skip(REASON)', 1],
  ['a skip whose reason is an f-string', 'conftest.py', 'self.skip(f"needs {tool}")', 1],
  ['Assert.Skip in xUnit', 'Smoke.cs', 'Assert.Skip(reason);', 1],
  ['t.Skip in Go', 'app_test.go', 't.Skip(reason)', 1],
  ['mt.Skip in Go', 'app_test.go', 'mt.Skip(reason)', 1],
  ['test.Skip in Go', 'app_test.go', 'test.Skip(reason)', 1],
  ['a condition on a custom runner in a test file', 'app.test.js', "browserTest.skip(isMac, 'flaky');", 1],
  ['a skip attribute in a test file', 'test_app.py', "f.skip = 'needs a network'", 1],
  ['mark.skip in a test file', 'test_app.py', '@mark.skip(reason="flaky")', 1],
  ['a todo on a custom runner in a test file', 'app.test.js', 'itOnLinux.todo(name);', 1],
  ['a skip in a query', 'app.js', 'const users = await User.find().skip((page - 1) * 20).limit(20);', 0],
  ['a skip in an iterator', 'main.rs', 'for arg in std::env::args().skip(n) {', 0],
  ['a Skip in LINQ', 'App.cs', 'return list.Skip(offset).Take(20);', 0],
  ['a skip option', 'app.js', 'const users = await load({ skip: args.skip });', 0],
  ['a to-do item', 'app.js', 'return <li>{props.todo.title}</li>;', 0],
  ['a skip in a query in a test file', 'app.test.js', 'const users = await User.find().skip(20);', 0],
  ['a skip link in a test file', 'app.test.js', "await page.click('.skip-link');", 0],
  ['a to-do model in a test file', 'app.test.js', 'await prisma.todo.deleteMany();', 0],
]) {
  test(`floor guard: ${name} is ${expectedExit ? 'a violation' : 'not a skipped test'}`, () => {
    const root = makeRepo();
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.appendFileSync(path.join(root, file), `${line}\n`);
    const result = runGuard(root);
    assert.equal(result.status, expectedExit, result.stderr);
    if (expectedExit) assert.ok(result.stderr.includes(`[test-made-easier] ${file}:`), result.stderr);
  });
}

// `.only` is a skip for every other test in the file, and the run stays green.
for (const [name, line, expectedExit] of [
  ['it.only', "it.only('adds', () => {});", 1],
  ['describe.only', "describe.only('cart', () => {});", 1],
  ['test.describe.only', "test.describe.only('cart', () => {});", 1],
  ['it.only.each', "it.only.each([1, 2])('adds %i', () => {});", 1],
  ['test.concurrent.only', "test.concurrent.only('adds', () => {});", 1],
  ['fit', "fit('adds', () => {});", 1],
  ['fdescribe in RSpec', "fdescribe 'cart' do", 1],
  ['a model that is fitted', 'model.fit(X, y)', 0],
  ['a method named fit', "image.fit('cover');", 0],
  ['a function named fit', 'fit(canvas, 100);', 0],
  ['a query for one column', "db.users.only('id');", 0],
]) {
  test(`floor guard: ${name} is ${expectedExit ? 'a violation' : 'not a focused test'}`, () => {
    const root = makeRepo();
    fs.appendFileSync(path.join(root, 'app.test.js'), `${line}\n`);
    const result = runGuard(root);
    assert.equal(result.status, expectedExit, result.stderr);
    if (expectedExit) assert.match(result.stderr, /\[test-made-easier\] app\.test\.js:3/);
  });
}

test('floor guard: taking .only away again is silent', () => {
  const root = makeRepo();
  commitFile(root, 'cart.test.js', "it.only('adds', () => {});\n");
  fs.writeFileSync(path.join(root, 'cart.test.js'), "it('adds', () => {});\n");
  const result = runGuard(root);
  assert.equal(result.status, 0, result.stderr);
});

test('floor guard: outside a git work tree exits 2, never 0', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-floor-guard-no-repo-'));
  sandboxes.push(dir);
  const result = runGuard(dir);
  assert.equal(result.status, 2, result.stderr);
});

// The skill's CONSTRAINTS.md template keeps a ratchet's direction in its own column:
// `| Project coverage | 62.4% | must not fall |`. The direction words sit after a `|`.
const MEASURED = [
  '',
  '## Measured, not yet enforced',
  '',
  '| Metric | Today | Direction |',
  '|--------|-------|-----------|',
  '| Project coverage | 62.4% | must not fall |',
  '| Bundle size (main) | 184 kB | must not grow |',
  '',
].join('\n');

for (const [name, expectedExit, from, to] of [
  ['raising a must-not-fall ratchet in its own column is silent', 0, '| 62.4% |', '| 65.0% |'],
  ['lowering a must-not-fall ratchet in its own column is a violation', 1, '| 62.4% |', '| 55.0% |'],
  ['lowering a must-not-grow ratchet in its own column is silent', 0, '| 184 kB |', '| 170 kB |'],
  ['raising a must-not-grow ratchet in its own column is a violation', 1, '| 184 kB |', '| 250 kB |'],
]) {
  test(`floor guard: ${name}`, () => {
    const root = makeRepo();
    commitFile(root, 'CONSTRAINTS.md', CONSTRAINTS + MEASURED);
    editConstraints(root, from, to);
    const result = runGuard(root);
    assert.equal(
      result.status, expectedExit,
      `expected exit ${expectedExit}, got ${result.status}\nstdout: ${result.stdout}\nstderr: ${result.stderr}`,
    );
    if (expectedExit === 1) assert.match(result.stderr, /\[threshold-loosened\]/);
  });
}
