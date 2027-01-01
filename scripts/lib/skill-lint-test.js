#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');

const fs   = require('node:fs');
const os   = require('node:os');
const path = require('node:path');

const { lintSkillContent, lintSkillLayout, topLevelFrontmatterKeys, parseFrontmatter, decodeBackslashEscapes, frontmatterYamlErrors, lintPersonaContent, stripFencedCodeBlocks } = require('./skill-lint.js');

const KNOWN = new Set(['alpha', 'beta']);

/**
 * Build a throwaway skill directory. `dirs` are created empty; `files` maps a
 * path within the skill to its contents, creating parents as needed.
 */
function makeSkillDir({ dirs = [], files = {} } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-layout-'));
  for (const d of dirs) fs.mkdirSync(path.join(root, d), { recursive: true });
  for (const [rel, body] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, body);
  }
  return root;
}

/** A SKILL.md body carrying every required section, so tests can isolate frontmatter. */
function withAllSections(frontmatter) {
  return [
    frontmatter,
    '',
    '## Overview',
    'x',
    '## When to Use',
    'x',
    '## Common Rationalizations',
    'x',
    '## Red Flags',
    'x',
    '## Verification',
    'x',
    '',
  ].join('\n');
}

const VALID_FRONTMATTER = [
  '---',
  'name: alpha',
  'description: Designs alphas. Use when building one.',
  '---',
].join('\n');

// ─── Section exemptions ──────────────────────────────────────────────────────

test('a directory named after an Object.prototype key is not exempt from section checks', () => {
  // `constructor` satisfies KEBAB_CASE, and `dirName in SECTION_EXEMPT_SKILLS`
  // finds it on the prototype chain — silently skipping every section check.
  const content = [
    '---',
    'name: constructor',
    'description: Does a thing. Use when you need it.',
    '---',
    '',
    'no sections here',
    '',
  ].join('\n');

  const { errors, exempt } = lintSkillContent('constructor', content, KNOWN);

  assert.equal(exempt, false, 'exemptions must come from the allowlist, not the prototype chain');
  assert.equal(errors.filter(e => /Missing required section/.test(e)).length, 5);
});

test('a genuinely allowlisted skill is still exempt', () => {
  const content = [
    '---',
    'name: using-agent-skills',
    'description: Routes to other skills. Use when choosing one.',
    '---',
    '',
    'no sections here',
    '',
  ].join('\n');

  const { errors, exempt } = lintSkillContent('using-agent-skills', content, KNOWN);

  assert.equal(exempt, true);
  assert.deepEqual(errors.filter(e => /Missing required section/.test(e)), []);
});

test('a skill claiming its own exemption without being allowlisted fails loud', () => {
  const content = withAllSections(
    ['---', 'name: alpha', 'description: Designs alphas. Use when building one.', 'exempt: sections', '---'].join('\n')
  );
  const { errors } = lintSkillContent('alpha', content, KNOWN);
  // Two errors: 'exempt' is not a spec key, and the exemption itself is refused.
  assert.equal(errors.length, 2);
  assert.equal(errors.filter(e => /not in the validator's SECTION_EXEMPT_SKILLS allowlist/.test(e)).length, 1);
  assert.equal(errors.filter(e => /Frontmatter key 'exempt' is not an Agent Skills spec field/.test(e)).length, 1);
});

// ─── Guardrails on the rules this change sits beside ─────────────────────────
// Deliberately narrow: #428 rewrites frontmatter parsing and the cross-reference
// patterns, so asserting their behaviour here would collide with that work.

test('a fully valid skill produces no errors', () => {
  const { errors } = lintSkillContent('alpha', withAllSections(VALID_FRONTMATTER), KNOWN);
  assert.deepEqual(errors, []);
});

test('reports a description with no trigger clause', () => {
  const content = withAllSections(
    ['---', 'name: alpha', 'description: Designs alpha things and nothing more.', '---'].join('\n')
  );
  const { errors } = lintSkillContent('alpha', content, KNOWN);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /no 'when to use' trigger/);
});

test('a description whose only triggers are negated is rejected regardless of how many there are', () => {
  const content = withAllSections(
    [
      '---',
      'name: alpha',
      'description: Designs alphas. Do not use when building betas. Never use when the input is JSON.',
      '---',
    ].join('\n')
  );
  const { errors } = lintSkillContent('alpha', content, KNOWN);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /no 'when to use' trigger/);
});

test('reports frontmatter name that disagrees with the directory', () => {
  const content = withAllSections(
    ['---', 'name: beta', 'description: Designs alphas. Use when building one.', '---'].join('\n')
  );
  const { errors } = lintSkillContent('alpha', content, KNOWN);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /does not match directory name/);
});

test('reports a workflow step declared without a matching process section', () => {
  const content = withAllSections(VALID_FRONTMATTER).replace(
    '## Common Rationalizations',
    [
      '## The Optimization Workflow',
      '',
      '```',
      '1. MEASURE → Establish a baseline',
      '2. GUARD   → Prevent regression',
      '```',
      '',
      '### Step 1: Measure',
      '',
      'Measure first.',
      '',
      '## Common Rationalizations',
    ].join('\n'),
  );

  const { errors } = lintSkillContent('alpha', content, KNOWN);

  assert.equal(errors.length, 1);
  assert.match(errors[0], /Workflow declares Step 2 but has no matching process section/);
});

test('reports a missing frontmatter block', () => {
  const { errors } = lintSkillContent('alpha', '## Overview\nx\n', KNOWN);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Missing or malformed YAML frontmatter/);
});

// ─── Fenced-block stripping (#437) ───────────────────────────────────────────
//
// Observed through the required-section rule: a `## Overview` heading that
// lives inside a fenced block must NOT satisfy the check, so the presence of
// "Missing required section: ## Overview" proves the block was stripped, and
// its absence proves prose outside the block survived.

const FENCE_KNOWN = new Set(['fenced']);

/** A SKILL.md with every required section except Overview, which the caller supplies. */
function skillWithOverview(overviewBlock) {
  return [
    '---',
    'name: fenced',
    'description: Exercises fence parsing. Use when testing the linter.',
    '---',
    '',
    overviewBlock,
    '',
    '## When to Use',
    'x',
    '## Common Rationalizations',
    'x',
    '## Red Flags',
    'x',
    '## Verification',
    'x',
    '',
  ].join('\n');
}

const OVERVIEW = '## Overview\nx';
const overviewMissing = ({ errors }) => errors.includes('Missing required section: ## Overview');

test('a real Overview heading satisfies the required-section check', () => {
  const result = lintSkillContent('fenced', skillWithOverview(OVERVIEW), FENCE_KNOWN);
  assert.deepEqual(result.errors, []);
});

for (const [form, block] of [
  ['a backtick fence',                 '```markdown\n## Overview\n```'],
  ['an unlabeled fence',               '```\n## Overview\n```'],
  ['a tilde fence',                    '~~~markdown\n## Overview\n~~~'],
  ['a fence indented one space',       ' ```\n## Overview\n ```'],
  ['a fence indented three spaces',    '   ```\n## Overview\n   ```'],
  ['a fence with a longer closer',     '```\n## Overview\n`````'],
  ['a four-backtick fence',            '````\n## Overview\n````'],
]) {
  test(`a heading inside ${form} does not satisfy the check`, () => {
    const result = lintSkillContent('fenced', skillWithOverview(block), FENCE_KNOWN);
    assert.equal(overviewMissing(result), true, `heading inside ${form} leaked into prose`);
  });
}

// The closer must be recognised, or every line after it is swallowed.
for (const [form, block] of [
  ['a same-length closer',       '```\nexample\n```\n\n' + OVERVIEW],
  ['a longer closer',            '```\nexample\n`````\n\n' + OVERVIEW],
  ['an indented closer',         '```\nexample\n   ```\n\n' + OVERVIEW],
  ['a tilde fence closer',       '~~~\nexample\n~~~\n\n' + OVERVIEW],
  ['a closer with trailing spaces', '```\nexample\n```   \n\n' + OVERVIEW],
]) {
  test(`prose after ${form} is still linted`, () => {
    const result = lintSkillContent('fenced', skillWithOverview(block), FENCE_KNOWN);
    assert.equal(overviewMissing(result), false, `prose after ${form} was swallowed`);
  });
}

test('a shorter run of the same marker does not close a longer fence', () => {
  const block = '````\n```\n## Overview\n```\n````';
  const result = lintSkillContent('fenced', skillWithOverview(block), FENCE_KNOWN);
  assert.equal(overviewMissing(result), true);
});

test('a backtick run does not close a tilde fence, and vice versa', () => {
  for (const block of ['~~~\n```\n## Overview\n~~~', '```\n~~~\n## Overview\n```']) {
    const result = lintSkillContent('fenced', skillWithOverview(block), FENCE_KNOWN);
    assert.equal(overviewMissing(result), true);
  }
});

test('a fence indented four spaces is an indented code block, not a fence', () => {
  // Four spaces makes the line indented code in CommonMark; the heading that
  // follows is regular prose and must still satisfy the check.
  const block = '    ```\n' + OVERVIEW;
  const result = lintSkillContent('fenced', skillWithOverview(block), FENCE_KNOWN);
  assert.equal(overviewMissing(result), false);
});

test('a backtick run followed by inline backticks is prose, not an opener', () => {
  // CommonMark forbids backticks in the info string of a backtick fence, so
  // this line is ordinary prose and the heading below it must still count.
  const block = '```js``` is how you write inline code for a fence\n' + OVERVIEW;
  const result = lintSkillContent('fenced', skillWithOverview(block), FENCE_KNOWN);
  assert.equal(overviewMissing(result), false);
});

test('an unterminated fence swallows everything after it and fails loud', () => {
  const block = '```\n' + OVERVIEW;
  const result = lintSkillContent('fenced', skillWithOverview(block), FENCE_KNOWN);
  assert.equal(overviewMissing(result), true);
  assert.equal(result.errors.includes('Missing required section: ## Verification'), true);
});

test('CRLF line endings are handled', () => {
  const content = skillWithOverview('```\n## Overview\n```').replace(/\n/g, '\r\n');
  const result = lintSkillContent('fenced', content, FENCE_KNOWN);
  assert.equal(overviewMissing(result), true);
});

// ── Frontmatter must be valid YAML, not merely splittable ────────────────────
// `parseFrontmatter` splits each line on its first colon, which is forgiving by
// design. The hosts that read these skills are not: Cursor parses the
// frontmatter as YAML when a skill is attached to a message, and a parse
// failure fails the whole request and takes the chat's context with it (#494).
// Each shape below was confirmed rejected by a strict parser (ruby psych) while
// passing every other check in this linter.

/** Frontmatter that is otherwise complete, so only YAML validity varies. */
function fmLines(...lines) {
  return withAllSections(['---', 'name: alpha', ...lines, '---'].join('\n'));
}

const yamlErrors = result => result.errors.filter(e => e.startsWith('Frontmatter line '));

test('a valid frontmatter reports no YAML error', () => {
  const result = lintSkillContent('alpha', fmLines('description: Use when you need alpha'), KNOWN);
  assert.deepEqual(yamlErrors(result), []);
});

test('an unquoted value containing a colon is rejected', () => {
  // YAML reads `Use when: X` as a nested mapping and errors; the split-on-first
  // -colon parser reads it as a plain string and never notices.
  const result = lintSkillContent(
    'alpha',
    fmLines('description: Use when you need alpha: auth, secrets and review'),
    KNOWN,
  );
  assert.equal(yamlErrors(result).length, 1);
  assert.match(yamlErrors(result)[0], /unquoted value containing/);
});

test('quoting the same value makes it valid again', () => {
  const result = lintSkillContent(
    'alpha',
    fmLines('description: "Use when you need alpha: auth, secrets and review"'),
    KNOWN,
  );
  assert.deepEqual(yamlErrors(result), []);
});

test('a colon with no trailing space is left alone', () => {
  // `https://example.com` is a perfectly good YAML scalar. The rule keys on
  // colon-space, not on colons, so ordinary URLs do not trip it.
  const result = lintSkillContent(
    'alpha',
    fmLines('description: Use when you need alpha', 'docs: https://example.com/a:b'),
    KNOWN,
  );
  assert.deepEqual(yamlErrors(result), []);
});

test('a tab used for indentation is rejected', () => {
  const result = lintSkillContent(
    'alpha',
    fmLines('description: Use when you need alpha', 'meta:', '\tlevel: core'),
    KNOWN,
  );
  assert.equal(yamlErrors(result).length, 1);
  assert.match(yamlErrors(result)[0], /indents with a tab/);
});

test('an unterminated quote is rejected', () => {
  const result = lintSkillContent('alpha', fmLines('description: "Use when you need alpha'), KNOWN);
  assert.equal(yamlErrors(result).length, 1);
  assert.match(yamlErrors(result)[0], /never closes/);
});

// The quote has to close at the end of the value, not just somewhere. An
// apostrophe inside single quotes ends the scalar early unless it is doubled,
// and so does a bare `"` inside double quotes. Each case below was checked
// against PyYAML and ruby psych.
for (const [label, value] of [
  ['an apostrophe inside single quotes', "description: 'Use when you don't know what to build'"],
  ['a bare double quote inside double quotes', 'description: "Use when the "fast" path breaks"'],
]) {
  test(`${label} is rejected`, () => {
    const result = lintSkillContent('alpha', fmLines(value), KNOWN);
    assert.equal(yamlErrors(result).length, 1);
    assert.match(yamlErrors(result)[0], /closes before the end of the value/);
  });
}

test('a double quote escaped away at the end of the value never closes', () => {
  const result = lintSkillContent('alpha', fmLines('description: "Use when a path ends in \\"'), KNOWN);
  assert.equal(yamlErrors(result).length, 1);
  assert.match(yamlErrors(result)[0], /never closes/);
});

test('escaped quotes inside a quoted value are accepted', () => {
  for (const value of [
    "description: 'Use when it''s fine'",
    'description: "Use when a \\"quoted\\" word appears"',
    'description: "Use when a path ends in \\\\"',
    "description: 'Use when a path ends in \\'",
  ]) {
    const result = lintSkillContent('alpha', fmLines(value), KNOWN);
    assert.deepEqual(yamlErrors(result), [], value);
  }
});

// A plain (unquoted) YAML scalar may not BEGIN with certain indicator characters.
// The set below was not read off the spec — it was measured against js-yaml, both
// with and without a following space, and only characters invalid in *both* forms
// with no legitimate single-line use are rejected here. Anything ambiguous is left
// alone on purpose, and the second test pins that so the rule cannot be widened
// into false positives later.
//
// The backtick is the one that actually bites this repo: descriptions routinely
// name other skills, and `\`alpha\` designs things` is a natural way to start one.
for (const [label, value] of [
  ['a backtick', '`alpha` designs things. Use when alpha.'],
  ['an at sign', '@team owns this. Use when alpha.'],
  ['a percent sign', '%complete coverage. Use when alpha.'],
]) {
  test(`an unquoted value starting with ${label} is rejected`, () => {
    const result = lintSkillContent(
      'alpha',
      fmLines(`description: ${value}`),
      KNOWN,
    );
    assert.equal(yamlErrors(result).length, 1);
    assert.match(yamlErrors(result)[0], /reserved|cannot begin|indicator/i);
  });
}

for (const [label, value] of [
  ['a dash', '- Designs things. Use when alpha.'],
  ['a question mark', '? Designs things. Use when alpha.'],
  ['an ampersand', '& Designs things. Use when alpha.'],
]) {
  test(`an unquoted value starting with ${label} and a space is rejected`, () => {
    const result = lintSkillContent(
      'alpha',
      fmLines(`description: ${value}`),
      KNOWN,
    );
    assert.equal(yamlErrors(result).length, 1);
  });
}

test('quoting the value makes every reserved start valid again', () => {
  for (const value of ['`alpha` x', '@team x', '%x', '- x', '? x', '& x']) {
    const result = lintSkillContent(
      'alpha',
      fmLines(`description: "${value}"`),
      KNOWN,
    );
    assert.deepEqual(yamlErrors(result), [], `quoted ${value} must be accepted`);
  }
});

test('starts that YAML accepts are deliberately NOT rejected', () => {
  // Each parses cleanly under PyYAML and psych, so flagging them would be a
  // false positive on valid frontmatter. Pinned so the rule stays narrow.
  //
  // `,leading comma is fine` used to be in this list. It is not fine — both
  // parsers reject it, and this test was pinning a claim I had asserted without
  // measuring. It now appears in the rejected set below instead.
  for (const value of [
    ':platform is fine',          // a colon not followed by a space
    '-hyphenated is fine',        // a dash not followed by a space
    'Designs `alpha` things',     // a backtick anywhere but the first character
    'Designs @team things',       // an at sign anywhere but the first character
    '#not-a-comment-here',
    '&anchor-like but valid',     // `&foo` parses; only `& ` is an indicator
    '[a, b]',                     // a flow sequence is valid, so `[` stays allowed
    // `{a: b}` is valid YAML too, and `{` is likewise not flagged here — but it
    // trips the pre-existing colon-space rule, so it is not asserted as accepted.
    // That false positive predates this change and is left alone.
  ]) {
    const result = lintSkillContent('alpha', fmLines(`description: ${value}`), KNOWN);
    assert.deepEqual(yamlErrors(result), [], `${value} must be accepted`);
  }
});

test('indicator characters both parsers reject are flagged', () => {
  // Measured, not read off the spec: each of these is rejected by PyYAML and by
  // psych, and none has a legitimate use at the start of a plain scalar.
  for (const value of [
    ',leading comma',
    '*alias-like',
    '`skill` does X',
    '@team owns this',
    '%directive-like',
    '] closing',
    '} closing',
    '[beta] does X',
    '{name} is filled in',
  ]) {
    const result = lintSkillContent('alpha', fmLines(`description: ${value}`), KNOWN);
    assert.equal(yamlErrors(result).length, 1, `${value} must be rejected`);
  }
});

test('a one-line block scalar header is flagged but a real block scalar is not', () => {
  // `|` with content on the same line is not a block scalar — it is a plain
  // scalar opening with an indicator, and both parsers reject it. `|` alone,
  // with indented lines under it, is valid and must stay allowed.
  for (const value of ['|folded text', '>folded text']) {
    const result = lintSkillContent('alpha', fmLines(`description: ${value}`), KNOWN);
    assert.equal(yamlErrors(result).length, 1, `${value} must be rejected`);
  }

  const genuine = lintSkillContent('alpha', fmLines('description: |'), KNOWN);
  assert.deepEqual(yamlErrors(genuine), [], 'a bare block-scalar header must be accepted');
});

test('a column-zero line that is not a key-value pair is rejected', () => {
  // Both parsers reject each of these, and parseFrontmatter skips them.
  for (const [line, lineNo] of [
    ['description: Designs alphas. Use when you need alpha\nor when you need beta', 4],
    ['description:Designs alphas. Use when you need alpha', 3],
  ]) {
    const errors = yamlErrors(lintSkillContent('alpha', fmLines(...line.split('\n')), KNOWN));
    assert.equal(errors.length, 1, line);
    assert.match(errors[0], new RegExp(`^Frontmatter line ${lineNo} is not a 'key: value' pair`));
  }
});

test('lists and a collection with a comment after it are accepted', () => {
  for (const lines of [
    ['allowed-tools:', '- Read', '- Grep'],
    ['allowed-tools:', '  - Read'],
    ['allowed-tools: [Read, Grep] # read-only'],
  ]) {
    const result = lintSkillContent('alpha', fmLines('description: Use when you need alpha', ...lines), KNOWN);
    assert.deepEqual(yamlErrors(result), [], lines.join('\n'));
  }
});

test('a duplicate key is not reported, because YAML accepts it', () => {
  // Deliberate boundary: `safe_load` accepts duplicate keys, so flagging them
  // here would fail files no host rejects. The rule tracks the parser, not taste.
  const result = lintSkillContent(
    'alpha',
    fmLines('description: Use when you need alpha', 'description: Use when you need alpha'),
    KNOWN,
  );
  assert.deepEqual(yamlErrors(result), []);
});

test('the error names the line so the fix is obvious', () => {
  const result = lintSkillContent(
    'alpha',
    fmLines('description: Use when you need alpha', 'owner: team: platform'),
    KNOWN,
  );
  assert.match(yamlErrors(result)[0], /^Frontmatter line 4 /);
});

// ─── Context budget ──────────────────────────────────────────────────────────

test('warns when SKILL.md exceeds the 500-line context budget', () => {
  const padded = withAllSections(VALID_FRONTMATTER) + '\n'.repeat(600);

  const { errors, warnings } = lintSkillContent('alpha', padded, KNOWN);

  assert.equal(errors.length, 0, 'an over-budget skill must not block CI');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /over the 500-line context budget/);
});

test('a SKILL.md at exactly the budget is not flagged', () => {
  const base = withAllSections(VALID_FRONTMATTER);
  const baseLines = (base.match(/\n/g) || []).length;
  const atBudget = base + '\n'.repeat(500 - baseLines);

  assert.equal((atBudget.match(/\n/g) || []).length, 500, 'fixture must sit exactly on the boundary');
  const { warnings } = lintSkillContent('alpha', atBudget, KNOWN);

  assert.equal(warnings.length, 0);
});

// ─── Layout ──────────────────────────────────────────────────────────────────

test('reports an empty scripts/ directory', () => {
  const dir = makeSkillDir({ dirs: ['scripts'] });

  const errors = lintSkillLayout(dir);

  assert.equal(errors.length, 1);
  assert.match(errors[0], /Empty directory `scripts\/`/);
});

test('reports a directory that only nests more empty directories', () => {
  const dir = makeSkillDir({ dirs: ['references', 'references/deep'] });

  const errors = lintSkillLayout(dir);

  assert.equal(errors.length, 1, 'the outermost empty directory is named once, not every level');
  assert.match(errors[0], /Empty directory `references\/`/);
});

test('a directory holding a file is not empty', () => {
  const dir = makeSkillDir({ files: { 'scripts/helper.sh': '#!/bin/bash\nset -e\n' } });

  assert.deepEqual(lintSkillLayout(dir), []);
});

test('reports a supporting .md file that is not lowercase-hyphen-separated', () => {
  const dir = makeSkillDir({ files: { 'Refinement_Criteria.md': 'x\n' } });

  const errors = lintSkillLayout(dir);

  assert.equal(errors.length, 1);
  assert.match(errors[0], /Supporting file `Refinement_Criteria\.md` is not lowercase-hyphen-separated/);
});

test('names a badly named supporting file by its path within the skill', () => {
  const dir = makeSkillDir({ files: { 'references/Floor_Guard.md': 'x\n' } });

  const errors = lintSkillLayout(dir);

  assert.equal(errors.length, 1);
  assert.match(errors[0], /`references\/Floor_Guard\.md`/);
});

test('SKILL.md is exempt from the supporting-file naming rule', () => {
  const dir = makeSkillDir({ files: { 'SKILL.md': 'x\n', 'examples.md': 'x\n' } });

  assert.deepEqual(lintSkillLayout(dir), []);
});

test('non-markdown files are left to the Script Requirements conventions', () => {
  const dir = makeSkillDir({ files: { 'scripts/Idea_Refine.sh': '#!/bin/bash\nset -e\n' } });

  assert.deepEqual(lintSkillLayout(dir), []);
});

// ─── Spec-only top-level frontmatter keys ────────────────────────────────────
//
// docs/advanced-per-agent-configuration.md: the specification reserves the top
// level for name, description, license, compatibility, metadata and
// allowed-tools. Vendor and runtime fields go under `metadata` or in a
// per-agent adapter file, never at the top level of a published SKILL.md.

function skillWithFrontmatter(lines) {
  return withAllSections(['---', ...lines, '---'].join('\n'));
}

const SPEC_KEY_RE = /is not an Agent Skills spec field/;

test('a vendor field at the top level is rejected and the message names the key', () => {
  const { errors } = lintSkillContent('alpha', skillWithFrontmatter([
    'name: alpha',
    'description: Designs alphas. Use when building one.',
    'model: claude-opus-5',
  ]), KNOWN);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Frontmatter key 'model'/);
  assert.match(errors[0], SPEC_KEY_RE);
  assert.match(errors[0], /advanced-per-agent-configuration\.md/);
});

test('every unknown top-level key is reported, not just the first', () => {
  const { errors } = lintSkillContent('alpha', skillWithFrontmatter([
    'name: alpha',
    'description: Designs alphas. Use when building one.',
    'max_turns: 10',
    'tools: [read_file]',
    'context: fork',
  ]), KNOWN);
  const keyErrors = errors.filter(e => SPEC_KEY_RE.test(e));
  assert.deepEqual(keyErrors.map(e => e.match(/key '([^']+)'/)[1]), ['max_turns', 'tools', 'context']);
});

test('all six specification keys are accepted at the top level', () => {
  const { errors } = lintSkillContent('alpha', skillWithFrontmatter([
    'name: alpha',
    'description: Designs alphas. Use when building one.',
    'license: MIT',
    'compatibility: Requires git and a test runner',
    'allowed-tools: Read Grep',
    'metadata:',
    '  author: someone',
  ]), KNOWN);
  assert.deepEqual(errors.filter(e => SPEC_KEY_RE.test(e)), []);
});

test('vendor fields nested under metadata are not top-level keys', () => {
  const { errors } = lintSkillContent('alpha', skillWithFrontmatter([
    'name: alpha',
    'description: Designs alphas. Use when building one.',
    'metadata:',
    '  model: gemini-3-pro',
    '  max_turns: 10',
    '  tools:',
    '    - read_file',
  ]), KNOWN);
  assert.deepEqual(errors.filter(e => SPEC_KEY_RE.test(e)), []);
});

test('topLevelFrontmatterKeys sees only column-zero keys, in order', () => {
  const content = [
    '---',
    'name: alpha',
    '# a comment: with a colon',
    'metadata:',
    '  model: x',
    '  tools:',
    '    - a',
    'allowed-tools: Read',
    '---',
    '',
    'body: not frontmatter',
  ].join('\n');
  assert.deepEqual(topLevelFrontmatterKeys(content), ['name', 'metadata', 'allowed-tools']);
});

test('topLevelFrontmatterKeys returns [] without a frontmatter block', () => {
  assert.deepEqual(topLevelFrontmatterKeys('## Overview\nx\n'), []);
});

test('the spec-key check tolerates CRLF frontmatter', () => {
  const content = skillWithFrontmatter([
    'name: alpha',
    'description: Designs alphas. Use when building one.',
    'temperature: 0.2',
  ]).replace(/\n/g, '\r\n');
  const { errors } = lintSkillContent('alpha', content, KNOWN);
  assert.equal(errors.filter(e => /key 'temperature'/.test(e)).length, 1);
});

test('parseFrontmatter ignores comments and nested metadata keys', () => {
  const content = [
    '---',
    'name: alpha',
    '# note: this is a comment',
    'description: Designs alphas. Use when building one.',
    'metadata:',
    '  name: beta',
    '  description: Nested details without trigger',
    '---',
    '',
  ].join('\n');
  assert.deepEqual(parseFrontmatter(content), {
    name: 'alpha',
    description: 'Designs alphas. Use when building one.',
    metadata: '',
  });
});

// The expected values follow YAML: quotes come off only when they wrap the
// whole value, and an unquoted value ends where a space or tab and `#` start a
// comment.
test('parseFrontmatter reads quoted, escaped and commented values as YAML does', () => {
  for (const [written, read] of [
    ['Ship when the user says "go"', 'Ship when the user says "go"'],
    ["Use when they say 'go'", "Use when they say 'go'"],
    ['"Run \\"npm test\\" first"', 'Run "npm test" first'],
    ["'Don''t skip the tests'", "Don't skip the tests"],
    ['"Tab\\tand \\u00e9, \\U0001F680"', 'Tab\tand é, \u{1F680}'],
    ['Clean the C:\\temp folder', 'Clean the C:\\temp folder'],
    ['Triage a bug report like #42', 'Triage a bug report like'],
    ['Use when ready   # three spaces before the comment', 'Use when ready'],
    ['Use when ready\t# a tab before the comment', 'Use when ready'],
    ['"Triage a bug report like #42"', 'Triage a bug report like #42'],
    ['Use C# when', 'Use C# when'],
  ]) {
    assert.equal(parseFrontmatter(`---\ndescription: ${written}\n---\n`).description, read, written);
  }
  // A quoted value that does not close at the end is kept as written, and
  // frontmatterYamlErrors reports it.
  assert.equal(parseFrontmatter('---\ndescription: "Use when it breaks\n---\n').description, '"Use when it breaks');
});

test('decodeBackslashEscapes decodes the escapes YAML and TOML share, and leaves the rest', () => {
  assert.equal(decodeBackslashEscapes('\\"\\\\\\b\\t\\n\\f\\r'), '"\\\b\t\n\f\r');
  assert.equal(decodeBackslashEscapes('caf\\u00e9 \\U0001F680'), 'café \u{1F680}');
  // A YAML-only escape, a lone trailing backslash and a code point past U+10FFFF.
  for (const kept of ['\\x41', '\\/', 'ends in \\', '\\UFFFFFFFF']) {
    assert.equal(decodeBackslashEscapes(kept), kept);
  }
});

test('frontmatterYamlErrors ignores comment lines containing colons or quotes', () => {
  const content = [
    '---',
    'name: alpha',
    '# note: a comment: with a colon and "unclosed quote',
    'description: "Designs alphas. Use when building one."',
    '---',
    '',
  ].join('\n');
  assert.deepEqual(frontmatterYamlErrors(content), []);
});

test('a skill with frontmatter comments and nested metadata passes validation', () => {
  const content = withAllSections([
    '---',
    'name: alpha',
    '# Note: keep description up to date: check docs',
    'description: Designs alphas. Use when building one.',
    'metadata:',
    '  name: beta',
    '  description: Internal notes',
    '---',
  ].join('\n'));
  const { errors } = lintSkillContent('alpha', content, KNOWN);
  assert.deepEqual(errors, []);
});

// ─── Personas (agents/<name>.md) ─────────────────────────────────────────────
//
// docs/agents.md: same frontmatter format as a skill, name equal to the file
// stem, and the file ends with a Composition block. Nothing more is checked.

function personaFile({ name = 'code-reviewer', description = 'Reviews changes. Use before merging.', body } = {}) {
  const fm = ['---', name === null ? null : `name: ${name}`, description === null ? null : `description: ${description}`, '---']
    .filter(l => l !== null).join('\n');
  return `${fm}\n\n${body ?? '# Persona\n\n## Rules\n\nBe precise.\n\n## Composition\n\n- **Invoke via:** `/ship`.\n'}`;
}

test('a conforming persona produces no errors', () => {
  assert.deepEqual(lintPersonaContent('code-reviewer', personaFile()).errors, []);
});

test('persona: frontmatter name must match the file stem', () => {
  const { errors } = lintPersonaContent('code-reviewer', personaFile({ name: 'reviewer' }));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /name 'reviewer' does not match file name 'code-reviewer'/);
});

test('persona: description is required', () => {
  const { errors } = lintPersonaContent('code-reviewer', personaFile({ description: null }));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /missing required field: 'description'/);
});

test('persona: a missing frontmatter block is reported and nothing else is attempted', () => {
  const { errors } = lintPersonaContent('code-reviewer', '# Persona\n\n## Composition\n');
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Missing or malformed YAML frontmatter/);
});

test('persona: frontmatter a host would reject as YAML is reported', () => {
  const { errors } = lintPersonaContent('code-reviewer', personaFile({ description: 'Reviews: everything. Use before merging.' }));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Frontmatter line/);
});

test('persona: the Composition section is required', () => {
  const { errors } = lintPersonaContent('code-reviewer', personaFile({ body: '# Persona\n\n## Rules\n\nBe precise.\n' }));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Missing "## Composition" section/);
});

test('persona: Composition must be the last section', () => {
  const { errors } = lintPersonaContent('code-reviewer', personaFile({
    body: '# Persona\n\n## Composition\n\n- **Invoke via:** `/ship`.\n\n## Output Format\n\nA report.\n',
  }));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /must be the last section, but "## Output Format" follows it/);
});

test('persona: a heading inside a fenced example after Composition is not a later section', () => {
  const body = [
    '# Persona', '', '## Composition', '', '- **Invoke via:** `/ship`. Report in this shape:', '',
    '```markdown', '## Review: [title]', 'Findings…', '```', '',
  ].join('\n');
  assert.deepEqual(lintPersonaContent('code-reviewer', personaFile({ body })).errors, []);
});

test('persona: the Composition heading match is case-insensitive and tolerates trailing spaces', () => {
  const body = '# Persona\n\n## composition   \n\n- **Invoke via:** `/ship`.\n';
  assert.deepEqual(lintPersonaContent('code-reviewer', personaFile({ body })).errors, []);
});

// ─── Fences indented to a list item's content column ─────────────────────────
//
// A fenced block written under a list item is indented to that item's content
// column. Past three spaces the top-level fence rule stops recognising it, so
// the block was never entered and its contents were scanned as prose: an
// example link inside a code sample reached validate-reference-links and
// failed CI on a correct file. These assert on stripFencedCodeBlocks directly,
// because an indented heading does not match the `^## ` required-section probe
// the tests above use, so that harness cannot tell the two behaviours apart.

/** The non-blank lines stripFencedCodeBlocks leaves behind. */
function survivingProse(doc) {
  return stripFencedCodeBlocks(doc).split('\n').filter(line => line.trim() !== '');
}

for (const [form, doc] of [
  ['a backtick fence under a list item',
   '- Item:\n\n    ```js\n    FENCED\n    ```'],
  ['a tilde fence under a list item',
   '- Item:\n\n    ~~~js\n    FENCED\n    ~~~'],
  ['a fence under a numbered list item',
   '10. Item:\n\n    ```js\n    FENCED\n    ```'],
  ['a fence under a list item indented with a tab',
   // Two spaces then a tab reach column 4, the next tab stop, not column 6.
   '- Item:\n\n  \t```js\n  \tFENCED\n  \t```'],
  ['a fence under a nested list item',
   '- Outer:\n  - Inner:\n\n    ```js\n    FENCED\n    ```'],
  ['a fence under a list item closed by a longer run',
   '- Item:\n\n    ```js\n    FENCED\n    `````'],
]) {
  test(`${form} is stripped`, () => {
    assert.equal(
      survivingProse(doc).some(line => line.includes('FENCED')),
      false,
      `${form} leaked into prose`
    );
  });
}

test('an indented block at the top level is not treated as a fence', () => {
  // CommonMark reads this as an indented code block, not a fenced one. Treating
  // it as a fence would swallow every line until the next ``` run.
  const doc = 'Paragraph.\n\n    ```js\n    KEPT\n    ```';
  assert.equal(survivingProse(doc).some(line => line.includes('KEPT')), true);
});

test('a list ending returns later indented blocks to the top-level rule', () => {
  const doc = '- Item:\n\nBack to prose.\n\n    ```js\n    KEPT\n    ```';
  assert.equal(survivingProse(doc).some(line => line.includes('KEPT')), true);
});

test('prose after a list-indented fence is still linted', () => {
  const doc = '- Item:\n\n    ```js\n    FENCED\n    ```\n\nAfter.';
  const prose = survivingProse(doc);
  assert.equal(prose.some(line => line.includes('FENCED')), false, 'fence body leaked');
  assert.equal(prose.some(line => line.includes('After.')), true, 'prose after the fence was swallowed');
});

test('a closer is judged against its container, not the opener', () => {
  // A top-level opener at three spaces still sits in a column-zero container,
  // so a six-space run is content and the three-space run is the real closer.
  const doc = '   ```md\n      ```\nSTILL-CODE\n   ```\nAFTER';
  const prose = survivingProse(doc);
  assert.equal(prose.some(line => line.includes('STILL-CODE')), false, 'over-indented run closed the fence');
  assert.equal(prose.some(line => line.includes('AFTER')), true, 'prose after the real closer was swallowed');
});

test('a list marker inside a top-level indented code block opens no list', () => {
  // Every line here is indented code. The ``` run sits where a real item's
  // content column would be, so a fake item would turn it into a fence.
  const doc = 'Paragraph.\n\n    - Item:\n\n      ```js\n      KEPT\n      ```';
  assert.equal(survivingProse(doc).some(line => line.includes('KEPT')), true);
});

test('wide padding after a marker puts the content one column after it', () => {
  // `-     code` is an item holding indented code, so its content column is 2.
  const doc = '-     code\n\n      ```js\n      KEPT\n      ```';
  assert.equal(survivingProse(doc).some(line => line.includes('KEPT')), true);
});

test('a dedented paragraph after a blank line ends the list item', () => {
  const doc = '- Item:\n\n Para.\n\n    ```js\n    KEPT\n    ```';
  assert.equal(survivingProse(doc).some(line => line.includes('KEPT')), true);
});

test('a nested item ending returns to its parent item', () => {
  // The fence is past the top-level limit, so only the parent's column keeps it.
  const doc = '- Outer:\n  - Inner:\n\n  Outer again.\n\n    ```js\n    FENCED\n    ```';
  assert.equal(survivingProse(doc).some(line => line.includes('FENCED')), false);
});

test('a backtick info string still disqualifies an opener inside a list', () => {
  // ```js``` is inline code — prose, not a fence opener (CommonMark 4.5).
  const doc = '- Item:\n\n    ```js``` inline\n    KEPT';
  assert.equal(survivingProse(doc).some(line => line.includes('KEPT')), true);
});
