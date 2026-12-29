#!/usr/bin/env node
/**
 * Writes the Copilot Agent Plugins components from their sources:
 *   .claude/commands/*.md -> com.github.copilot/commands/ (plan.md as planning.md,
 *   review.md as code-review.md, avoiding Copilot's built-in command names)
 *   agents/*.md           -> com.github.copilot/agents/*.agent.md (Copilot loads
 *   agents only from *.agent.md files; relative `](../` link targets gain one
 *   `../`, since the copy sits one directory deeper)
 *
 * In Agent Plugins mode Copilot reads commands and agents only from com.github.copilot/,
 * so the copies are what ships. They are real files: symlinks are out because
 * Git for Windows checks them out as text.
 *
 * The *.md files in com.github.copilot/{commands,agents}/ belong to this script: a run
 * rewrites them, and `--check` exits 1 if they differ from what a run would write.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const COPILOT_DIR = path.join(ROOT, 'com.github.copilot');

const COMPONENTS = [
  {
    source: path.join(ROOT, '.claude', 'commands'),
    target: path.join(COPILOT_DIR, 'commands'),
    rename: (name) => {
      if (name === 'plan.md') return 'planning.md';
      if (name === 'review.md') return 'code-review.md';
      return name;
    },
    transform: (content) => content,
  },
  {
    source: path.join(ROOT, 'agents'),
    target: path.join(COPILOT_DIR, 'agents'),
    rename: (name) => name.replace(/\.md$/, '.agent.md'),
    transform: (content) => Buffer.from(content.toString('utf8').replace(/\]\(\.\.\//g, '](../../')),
  },
];

function markdownNames(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((name) => name.endsWith('.md')).sort();
}

// Every copy Copilot needs, keyed by its path: { file -> content }.
function expectedCopies() {
  const copies = new Map();
  for (const { source, target, rename, transform } of COMPONENTS) {
    for (const name of markdownNames(source)) {
      const content = transform(fs.readFileSync(path.join(source, name)));
      copies.set(path.join(target, rename(name)), content);
    }
  }
  return copies;
}

function toPosix(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function check(copies) {
  const problems = [];
  for (const [file, content] of copies) {
    if (!fs.existsSync(file)) problems.push(`missing  ${toPosix(file)}`);
    else if (!fs.readFileSync(file).equals(content)) problems.push(`stale    ${toPosix(file)}`);
  }
  for (const { target } of COMPONENTS) {
    for (const name of markdownNames(target)) {
      const file = path.join(target, name);
      if (!copies.has(file)) problems.push(`unused   ${toPosix(file)}`);
    }
  }

  for (const problem of problems) console.log(`  ✗  ${problem}`);
  if (problems.length > 0) {
    console.log(`\n${problems.length} Copilot plugin copies out of date. Run: node scripts/sync-copilot-plugin.js`);
    process.exit(1);
  }
  console.log(`${copies.size} Copilot plugin copies match.`);
}

function sync(copies) {
  for (const { target } of COMPONENTS) {
    for (const name of markdownNames(target)) fs.rmSync(path.join(target, name));
  }
  for (const [file, content] of copies) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  console.log(`${copies.size} Copilot plugin copies written.`);
}

const copies = expectedCopies();
if (process.argv.includes('--check')) check(copies);
else sync(copies);
