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
  for (const lib of ['skill-lint.js', 'markdown-anchors.js']) {
    fs.copyFileSync(path.join(__dirname, 'lib', lib), path.join(root, 'scripts', 'lib', lib));
  }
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
  assert.match(result.stdout, /Markdown files checked — .* 0 error\(s\) — PASSED/);
});

test('passes valid links, anchors, external URLs, and fenced or inline code examples', (t) => {
  const root = makeSandbox(t, {
    'README.md': [
      '# Project',
      '',
      'See [setup](docs/guide.md#setup-steps), [the `foo` guide](docs/guide.md#the-foo-guide), and [again](docs/guide.md#setup-steps-1).',
      'Use [the docs](docs), [overview](#project), [external](https://example.invalid/x.md), [mail](mailto:dev@example.invalid), [proto](//example.invalid/x.md), and [query](?plain=1).',
      '`` `[inline](missing-inline.md)` `` and ``[double](missing-double.md)`` are examples, [real](docs/guide.md) is not.',
      '',
      '```md',
      '[fenced](missing-fenced.md)',
      '```',
      '',
      '~~~~',
      '[tilde fenced](missing-tilde.md)',
      '~~~~',
    ].join('\n'),
    'docs/guide.md': '# Guide\n\n## Setup Steps\n\n## Setup Steps\n\n## The `foo` Guide\n',
  });
  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /2 Markdown files checked — \d+ local link\(s\) checked — 0 error\(s\) — PASSED/);
});

test('reports missing files, broken anchors, wrong casing, images, and bad encoding', (t) => {
  const root = makeSandbox(t, {
    'README.md': [
      '# Project',
      '',
      '[missing](docs/missing.md)',
      '[bad anchor](docs/guide.md#nope)',
      '[same file](#nope)',
      '[wrong case](docs/Guide.md)',
      '![diagram](docs/missing.png)',
      '[bad path](docs/%ZZ.md) and [bad anchor](docs/guide.md#%ZZ)',
      '',
    ].join('\n'),
    'docs/guide.md': '# Guide\n',
  });
  assertFails(run(root), [
    /L3: link \(docs\/missing\.md\) points to docs\/missing\.md, which does not exist/,
    /L4: link \(docs\/guide\.md#nope\) points to #nope, but no heading in docs\/guide\.md produces that anchor/,
    /L5: link \(#nope\) points to #nope, but no heading in README\.md produces that anchor/,
    /L6: link \(docs\/Guide\.md\) points to docs\/Guide\.md, which does not exist/,
    /L7: image \(docs\/missing\.png\) points to docs\/missing\.png, which does not exist/,
    /L8: link \(docs\/%ZZ\.md\) has invalid percent-encoding in its path/,
    /L8: link \(docs\/guide\.md#%ZZ\) has invalid percent-encoding in its anchor/,
    /7 error\(s\) — FAILED/,
  ]);
});

test('checks reference definitions and ignores examples in code', (t) => {
  const okRoot = makeSandbox(t, {
    'README.md': [
      '# Project',
      '',
      '[guide]: docs/guide.md#overview "Guide title"',
      '[angle]: <docs/my guide.md>',
      '',
      '`[example]: missing.md`',
      '',
      '```md',
      '[fenced]: also-missing.md',
      '```',
    ].join('\n'),
    'docs/guide.md': '# Guide\n\n## Overview\n',
    'docs/my guide.md': '# My Guide\n',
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

test('rejects links that leave the repository or a skill directory', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Root\n\n[outside](../elsewhere.md)\n',
    'docs/guide.md': '# Guide\n',
    'skills/README.md': '# Skills\n\n[alpha](alpha/SKILL.md#alpha)\n',
    'skills/alpha/SKILL.md': [
      '---\nname: alpha\ndescription: Alpha skill.\n---\n\n# Alpha\n',
      '[local](references/notes.md#notes)',
      '[missing](references/missing.md)',
      '[outside](../../docs/guide.md)',
      '[sibling](../beta/SKILL.md)',
    ].join('\n'),
    'skills/alpha/references/notes.md': '# Notes\n\n## Notes\n\n[back](../SKILL.md#alpha)\n',
    'skills/beta/SKILL.md': '# Beta\n',
  });
  const result = run(root);
  assertFails(result, [
    /L3: link \(\.\.\/elsewhere\.md\) resolves outside the repository/,
    /L9: link \(references\/missing\.md\) points to skills\/alpha\/references\/missing\.md, which does not exist/,
    /L10: link \(\.\.\/\.\.\/docs\/guide\.md\) resolves outside skills\/alpha\/, which a per-skill install does not include/,
    /L11: link \(\.\.\/beta\/SKILL\.md\) resolves outside skills\/alpha\/, which a per-skill install does not include/,
    /4 error\(s\) — FAILED/,
  ]);
  assert.doesNotMatch(result.stdout, /L8:/);
  assert.match(result.stdout, /✓ {2}skills\/README\.md/);
  assert.match(result.stdout, /✓ {2}skills\/alpha\/references\/notes\.md/);
});

test('resolves repeated heading suffixes and literal heading collisions', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n[a](docs/guide.md#setup-1) [b](docs/guide.md#setup-1-1) [c](docs/guide.md#setup-3)\n',
    'docs/guide.md': '# Guide\n\n## Setup\n\n## Setup\n\n## Setup 1\n',
  });
  const result = run(root);
  assertFails(result, [/L3: link \(docs\/guide\.md#setup-3\) points to #setup-3/]);
  assert.doesNotMatch(result.stdout, /docs\/guide\.md#setup-1\)/);
  assert.doesNotMatch(result.stdout, /docs\/guide\.md#setup-1-1\)/);
  assert.match(result.stdout, /1 error\(s\) — FAILED/);
});

test('slugs come from rendered heading text and explicit HTML anchors', (t) => {
  const root = makeSandbox(t, {
    'README.md': [
      '# Project',
      '',
      '[a](docs/patterns.md#why-this-is-not-a-ship-job)',
      '[b](docs/patterns.md#owasp-top-10)',
      '[c](docs/patterns.md#snake_case-names-stay)',
      '[d](docs/patterns.md#closing-hashes)',
      '[e](docs/patterns.md#use-dialog-for-modals)',
      '[f](docs/patterns.md#the-docsurl-link-form)',
      '[g](docs/patterns.md#custom-anchor)',
      '[h](docs/patterns.md#named-anchor)',
      '[i](docs/patterns.md#chrome-devtools)',
      '',
    ].join('\n'),
    'docs/patterns.md': [
      '### Why this is *not* a `/ship` job',
      '## [OWASP](https://owasp.org/Top10/) Top 10',
      '## snake_case names stay',
      '## Closing hashes ##',
      '## Use `<dialog>` for modals',
      '## The `[docs](url)` link form',
      '<a id="custom-anchor"></a>',
      "<a name='named-anchor'></a>",
      '',
      '```bash',
      '# Chrome DevTools',
      '```',
      '',
    ].join('\n'),
  });
  const result = run(root);
  assertFails(result, [
    /L11: link \(docs\/patterns\.md#chrome-devtools\) points to #chrome-devtools, but no heading in docs\/patterns\.md produces that anchor/,
    /1 error\(s\) — FAILED/,
  ]);
  assert.doesNotMatch(result.stdout, /L(?:[3-9]|10):/);
});

test('supports angle destinations, titles, escapes, percent-encoding, and query strings', (t) => {
  const root = makeSandbox(t, {
    'README.md': [
      '# Project',
      '',
      '[space](<docs/my guide.md> "A title")',
      "[single title](<docs/my guide.md> 'Title')",
      '[encoded](docs/my%20guide.md)',
      '[escaped parens](docs/fig\\(1\\).md)',
      '![diagram](docs/fig.png)',
      '[query](docs/my%20guide.md?plain=1#overview)',
      '[source](src/app.js#L12)',
      '[guide](/docs/my%20guide.md#overview)',
      '',
    ].join('\n'),
    'docs/my guide.md': '# My Guide\n\n## Overview\n',
    'docs/fig(1).md': '# Figure\n',
    'docs/fig.png': 'png\n',
    'src/app.js': 'export const value = 1;\n',
  });
  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /0 error\(s\) — PASSED/);
});

test('scans evals docs and .claude commands, but skips eval fixtures and plugin prompts', (t) => {
  const cleanRoot = makeSandbox(t, {
    'README.md': '# Root\n',
    'evals/README.md': '# Evals\n\n[case](../README.md)\n',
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
    /2 error\(s\) — FAILED/,
  ]);
});

test('inline code masking keeps line numbers accurate after non-BMP characters', (t) => {
  const root = makeSandbox(t, {
    'README.md': '# Project\n\n😀\n\n`[example](missing.md)` and [real](docs/missing.md)\n',
  });
  const result = run(root);
  assertFails(result, [
    /L5: link \(docs\/missing\.md\) points to docs\/missing\.md, which does not exist/,
    /1 error\(s\) — FAILED/,
  ]);
  assert.doesNotMatch(result.stdout, /missing\.md\) points to README\.md/);
});
