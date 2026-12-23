#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const VALIDATOR = path.join(__dirname, 'validate-markdown-links.js');

function write(root, rel, content) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function makeSandbox(t, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-markdown-links-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'scripts', 'lib'), { recursive: true });
  fs.copyFileSync(VALIDATOR, path.join(root, 'scripts', 'validate-markdown-links.js'));
  fs.copyFileSync(
    path.join(__dirname, 'lib', 'skill-lint.js'),
    path.join(root, 'scripts', 'lib', 'skill-lint.js'),
  );
  for (const [rel, content] of Object.entries(files)) write(root, rel, content);
  return root;
}

function run(root) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'validate-markdown-links.js')], {
    cwd: root,
    encoding: 'utf8',
  });
}

function assertFails(result, patterns) {
  assert.equal(result.status, 1, result.stdout + result.stderr);
  for (const pattern of patterns) assert.match(result.stdout, pattern);
  assert.match(result.stdout, /FAILED/);
}

test('the CLI validates the repository Markdown', () => {
  const result = spawnSync(process.execPath, [VALIDATOR], {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Markdown files checked .* 0 error\(s\) — PASSED/);
});

test('passes valid relative links, anchors, inline code, and fenced examples', (t) => {
  const root = makeSandbox(t, {
    'README.md': [
      '# Project',
      '',
      'See [setup](docs/guide.md#setup-steps), [the `foo` guide](docs/guide.md#the-foo-guide), and [again](docs/guide.md#setup-steps-1).',
      'Use [the docs](docs) or jump to [overview](#project).',
      'External links are ignored: [example](https://example.invalid/missing.md) and [mail](mailto:dev@example.invalid).',
      '`` `[inline](missing-inline.md)` `` and ``[double](missing-double.md)`` are examples.',
      '',
      '```md',
      '[fenced](missing-fenced.md)',
      '```',
      '',
      '~~~~',
      '[tilde fenced](missing-tilde.md)',
      '~~~~',
    ].join('\n'),
    'docs/guide.md': [
      '# Guide',
      '',
      '## Setup Steps',
      '',
      '## Setup Steps',
      '',
      '## The `foo` Guide',
    ].join('\n'),
  });
  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /2 Markdown files checked — \d+ local link\(s\) checked — 0 error\(s\) — PASSED/);
});

test('reports a missing file with its source line and normalized target', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\nRead [the missing guide](docs/missing.md).\n',
  });
  assertFails(run(root), [
    /README\.md\n/,
    /L3: link \(docs\/missing\.md\) points to docs\/missing\.md, which does not exist/,
  ]);
});

test('reports a broken anchor on a linked Markdown file', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n[Bad anchor](docs/guide.md#no-such-heading)\n',
    'docs/guide.md': '# Guide\n\n## Real Heading\n',
  });
  assertFails(run(root), [
    /L3: link \(docs\/guide\.md#no-such-heading\) points to #no-such-heading, but no heading in docs\/guide\.md produces that anchor/,
  ]);
});

test('reports a broken same-file anchor', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n[Jump](#missing-section)\n',
  });
  assertFails(run(root), [
    /L3: link \(#missing-section\) points to #missing-section, but no heading in README\.md produces that anchor/,
  ]);
});

test('resolves repeated heading suffixes and literal heading collisions', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n[a](docs/guide.md#setup-1) [b](docs/guide.md#setup-1-1) [c](docs/guide.md#setup-3)\n',
    'docs/guide.md': '# Guide\n\n## Setup\n\n## Setup\n\n## Setup 1\n',
  });
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /docs\/guide\.md#setup-3/);
  assert.doesNotMatch(result.stdout, /docs\/guide\.md#setup-1\)/);
  assert.doesNotMatch(result.stdout, /docs\/guide\.md#setup-1-1\)/);
});

test('supports angle destinations, titles, nested parentheses, images, escapes, and percent-encoding', (t) => {
  const root = makeSandbox(t, {
    'README.md': [
      '# Project',
      '',
      '[space](<docs/my guide.md> "A title")',
      '[encoded](docs/my%20guide.md)',
      "[single title](docs/my guide.md 'Title')",
      '[escaped parens](docs/fig\\(1\\).md)',
      '![diagram](docs/fig(1).md)',
      '[![badge](docs/fig(1).md)](docs/my%20guide.md#overview)',
      '[query](docs/my%20guide.md?plain=1#overview)',
    ].join('\n'),
    'docs/my guide.md': '# My Guide\n\n## Overview\n',
    'docs/fig(1).md': '# Figure\n',
  });
  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('checks reference-style definitions and ignores ones inside code', (t) => {
  const okRoot = makeSandbox(t, {
    'README.md': [
      '# Project',
      '',
      '[guide]: docs/guide.md#overview "Guide title"',
      '',
      '`[example]: missing.md`',
      '',
      '```md',
      '[fenced]: also-missing.md',
      '```',
    ].join('\n'),
    'docs/guide.md': '# Guide\n\n## Overview\n',
  });
  const ok = run(okRoot);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);

  const badRoot = makeSandbox(t, {
    'README.md': '# Project\n\n[guide]: docs/missing.md\n',
  });
  assertFails(run(badRoot), [
    /L3: reference definition \(docs\/missing\.md\) points to docs\/missing\.md, which does not exist/,
  ]);
});

test('ignores fragments on non-Markdown targets and accepts slash-relative repository links', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n[source](src/app.js#L12) and [guide](/docs/guide.md#overview)\n',
    'docs/guide.md': '# Guide\n\n## Overview\n',
    'src/app.js': 'export const value = 1;\n',
  });
  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('rejects links that escape the repository', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n[outside](../elsewhere.md)\n',
  });
  assertFails(run(root), [/L3: link \(\.\.\/elsewhere\.md\) resolves outside the repository/]);
});

test('rejects a skill link that leaves its own directory even when the target exists', (t) => {
  const root = makeSandbox(t, {
    'docs/guide.md': '# Guide\n',
    'skills/alpha/SKILL.md': [
      '---',
      'name: alpha',
      'description: Alpha skill.',
      '---',
      '',
      '# Alpha',
      '',
      '[local](references/notes.md#notes)',
      '[outside](../../docs/guide.md)',
      '[sibling](../beta/SKILL.md)',
    ].join('\n'),
    'skills/alpha/references/notes.md': '# Notes\n\n## Notes\n\n[back](../SKILL.md#alpha)\n',
    'skills/beta/SKILL.md': '# Beta\n',
  });
  const result = run(root);
  assertFails(result, [
    /L9: link \(\.\.\/\.\.\/docs\/guide\.md\) resolves outside skills\/alpha\/, which a per-skill install does not include/,
    /L10: link \(\.\.\/beta\/SKILL\.md\) resolves outside skills\/alpha\/, which a per-skill install does not include/,
  ]);
  assert.doesNotMatch(result.stdout, /L8: link \(references\/notes\.md#notes\)/);
});

test('rejects filename casing that only resolves on case-insensitive filesystems', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n[guide](docs/Guide.md)\n',
    'docs/guide.md': '# Guide\n',
  });
  assertFails(run(root), [/L3: link \(docs\/Guide\.md\) points to docs\/Guide\.md, which does not exist/]);
});

test('does not scan eval fixtures or plugin prompts, but does scan evals docs and .claude commands', (t) => {
  const cleanRoot = makeSandbox(t, {
    'evals/README.md': '# Evals\n\n[case](../README.md)\n',
    'README.md': '# Root\n',
    'evals/fixtures/demo/README.md': '[fixture-only](missing-fixture.md)\n',
    'evals/plugin/demo/prompt.md': '[prompt-example](missing-prompt.md)\n',
    '.claude/commands/demo.md': '# Demo\n\n[ok](../../README.md#root)\n',
  });
  const clean = run(cleanRoot);
  assert.equal(clean.status, 0, clean.stdout + clean.stderr);

  const badRoot = makeSandbox(t, {
    'README.md': '# Root\n',
    'evals/README.md': '# Evals\n\n[broken](missing.md)\n',
    '.claude/commands/demo.md': '# Demo\n\n[broken](../../docs/nope.md)\n',
  });
  assertFails(run(badRoot), [
    /evals\/README\.md/,
    /L3: link \(missing\.md\) points to evals\/missing\.md, which does not exist/,
    /\.claude\/commands\/demo\.md/,
    /L3: link \(\.\.\/\.\.\/docs\/nope\.md\) points to docs\/nope\.md, which does not exist/,
  ]);
});

test('reports invalid percent-encoding instead of throwing', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n[bad path](docs/%ZZ.md) and [bad anchor](docs/guide.md#%ZZ)\n',
    'docs/guide.md': '# Guide\n',
  });
  assertFails(run(root), [
    /L3: link \(docs\/%ZZ\.md\) has invalid percent-encoding in its path/,
    /L3: link \(docs\/guide\.md#%ZZ\) has invalid percent-encoding in its anchor/,
  ]);
});

test('does not let a non-BMP character before inline code shift the masked offsets', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n😀\n\n`[example](missing.md)` and [real](docs/missing.md)\n',
  });
  assertFails(run(root), [
    /L5: link \(docs\/missing\.md\) points to docs\/missing\.md, which does not exist/,
  ]);
  assert.doesNotMatch(run(root).stdout, /missing\.md\) points to README\.md/);
});
