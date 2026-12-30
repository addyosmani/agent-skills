#!/usr/bin/env node
/**
 * validate-markdown-links.js
 *
 * Guards every repository Markdown link outside eval fixtures and prompts.
 *
 * Existing validators are deliberately narrow: validate-reference-links.js only
 * checks references/ links inside skills, and validate-artifact-paths.js only
 * checks spec/plan/todo paths. A broken link in README.md, docs/, a persona, a
 * skill's own supporting file, or a heading anchor therefore failed in review
 * rather than in CI.
 *
 * Two rules are enforced:
 *   1. Every relative link or image target must resolve to a real path inside
 *      the repository, with matching filename case, and a Markdown #fragment
 *      must match a heading anchor (or an explicit `<a id>`/`<a name>` anchor)
 *      as GitHub generates it.
 *   2. A relative link from inside skills/<name>/ must stay inside that skill
 *      directory. Per-skill installs copy only skills/<name>/, so a link to a
 *      root doc or another skill works in the monorepo but breaks for users.
 *
 * Scope: root Markdown files, docs/, skills/, agents/, references/, hooks/,
 * .claude/, and evals/{README,skill-impact}.md. Files under evals/fixtures/ and
 * evals/plugin/ are task inputs and prompts, not repository navigation, so
 * their example Markdown is intentionally left alone.
 *
 * External URLs, mailto: and other URI schemes, protocol-relative URLs, and
 * pure query links are skipped. Images are checked like links. Links and
 * reference definitions inside fenced code blocks or single-line inline code
 * spans are examples, not links.
 *
 * Known limits (nothing in the tree hits these today):
 *   - Link targets with nested parentheses are not parsed; a match stops at
 *     the first `)` (backslash-escaped parentheses in a target do work).
 *   - Inline code spans that wrap across lines are not masked; only spans
 *     contained on one line are skipped.
 *   - GitHub-generated anchors can differ for setext headings (underlined with
 *     === or ---), headings inside blockquotes or list items, and emphasis
 *     written with underscores (`__bold__`). Links inside HTML comments are
 *     reported here even though GitHub ignores them.
 *   - In a link whose label contains brackets, such as
 *     `[![badge](img.png)](doc.md)`, only the inner image is checked.
 *
 * Exit codes: 0 = all clear, 1 = one or more broken or escaping links.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { stripFencedCodeBlocks } = require('./lib/skill-lint');
const { headingAnchors } = require('./lib/markdown-anchors');

const ROOT = path.resolve(__dirname, '..');
const SCAN_DIRS = ['docs', 'skills', 'agents', 'references', 'hooks', '.claude'];
const EXTRA_FILES = ['evals/README.md', 'evals/skill-impact.md'];
const MARKDOWN_EXT = /\.(?:md|markdown)$/i;
const URI_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;

// One regex per line after masking inline code spans. A link target is either
// `<angle>` or a run of non-space, non-parenthesis characters (with escapes);
// an optional quoted title may follow. Reference definitions are read per line
// too.
const CODE_SPAN = /(?<!`)(`+).*?(?<!`)\1(?!`)/g;
const LINK_RE =
  /(!?)\[[^\]\n]*\]\(\s*(<[^<>\n]*>|(?:\\.|[^()\s])+)(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^()\n]*\)))?\s*\)/g;
const REFERENCE_RE = /^ {0,3}\[[^\]\n]+\]:\s*(<[^<>\n]*>|\S+)/;

// ─── File discovery ──────────────────────────────────────────────────────────

function toPosix(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function walkMarkdown(dir, files) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMarkdown(full, files);
    else if (entry.isFile() && MARKDOWN_EXT.test(entry.name)) files.push(full);
  }
}

function markdownFiles() {
  const files = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter((entry) => entry.isFile() && MARKDOWN_EXT.test(entry.name))
    .map((entry) => path.join(ROOT, entry.name));
  for (const rel of EXTRA_FILES) {
    const full = path.join(ROOT, rel);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) files.push(full);
  }
  for (const rel of SCAN_DIRS) walkMarkdown(path.join(ROOT, rel), files);
  return [...new Set(files)].sort((a, b) => toPosix(a).localeCompare(toPosix(b)));
}

// ─── Links on one line ───────────────────────────────────────────────────────

function linksInLine(line) {
  const prose = line.replace(CODE_SPAN, (span) => ' '.repeat(span.length));
  const links = [];
  const reference = prose.match(REFERENCE_RE);
  if (reference) links.push({ dest: reference[1], kind: 'reference definition' });
  for (const match of prose.matchAll(LINK_RE)) {
    links.push({ dest: match[2], kind: match[1] ? 'image' : 'link' });
  }
  return links;
}

function cleanDestination(raw) {
  const dest = raw.trim();
  const inner = dest.startsWith('<') && dest.endsWith('>') ? dest.slice(1, -1) : dest;
  return inner.replace(/\\([!-/:-@[-`{-~])/g, '$1');
}

function decodeComponent(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

// Case-sensitive existence check that also works on Windows and macOS, where
// the filesystem would otherwise accept a link whose casing fails on Linux CI.
function existsWithExactCase(relFromRoot) {
  if (relFromRoot === '') return true;
  let current = ROOT;
  for (const segment of relFromRoot.split(path.sep)) {
    if (!segment || segment === '.') continue;
    let entries;
    try {
      entries = fs.readdirSync(current);
    } catch {
      return false;
    }
    if (!entries.includes(segment)) return false;
    current = path.join(current, segment);
  }
  return fs.existsSync(current);
}

function skillDirFor(file) {
  const relToSkills = path.relative(path.join(ROOT, 'skills'), file);
  if (!relToSkills || relToSkills.startsWith('..') || path.isAbsolute(relToSkills)) return null;
  const segments = relToSkills.split(path.sep);
  if (segments.length < 2) return null; // skills/README.md is not inside a skill directory
  return path.join(ROOT, 'skills', segments[0]);
}

const anchorCache = new Map();
function anchorsOf(file) {
  if (!anchorCache.has(file)) anchorCache.set(file, headingAnchors(file));
  return anchorCache.get(file);
}

// Returns undefined when rawDest is not a local link (external URL, pure
// query), null when it resolves cleanly, and a problem description when it is a
// local link that is broken or leaves its allowed directory.
function checkLink(file, rawDest) {
  const dest = cleanDestination(rawDest);
  if (!dest || URI_SCHEME.test(dest) || dest.startsWith('//')) return undefined;
  if (dest.startsWith('?') && !dest.includes('#')) return undefined;

  const hash = dest.indexOf('#');
  const rawFragment = hash === -1 ? '' : dest.slice(hash + 1);
  const rawPath = (hash === -1 ? dest : dest.slice(0, hash)).split('?')[0];
  const decodedPath = decodeComponent(rawPath);
  if (decodedPath === null) return 'has invalid percent-encoding in its path';
  const fragment = decodeComponent(rawFragment);
  if (fragment === null) return 'has invalid percent-encoding in its anchor';

  const target = decodedPath === ''
    ? file
    : decodedPath.startsWith('/')
      ? path.resolve(ROOT, decodedPath.replace(/^\/+/, ''))
      : path.resolve(path.dirname(file), decodedPath);

  const relFromRoot = path.relative(ROOT, target);
  if (relFromRoot === '..' || relFromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(relFromRoot)) {
    return `resolves outside the repository (${rawDest})`;
  }

  const skillDir = skillDirFor(file);
  if (skillDir) {
    const relFromSkill = path.relative(skillDir, target);
    if (relFromSkill === '..' || relFromSkill.startsWith(`..${path.sep}`) || path.isAbsolute(relFromSkill)) {
      return `resolves outside ${toPosix(skillDir)}/, which a per-skill install does not include`;
    }
  }

  if (!existsWithExactCase(relFromRoot)) {
    return `points to ${relFromRoot ? toPosix(target) : '.'}, which does not exist`;
  }

  const stats = fs.statSync(target);
  if (fragment && stats.isFile() && MARKDOWN_EXT.test(target) && !anchorsOf(target).has(fragment)) {
    return `points to #${fragment}, but no heading in ${toPosix(target)} produces that anchor`;
  }
  return null;
}

function validateFile(file) {
  const violations = [];
  let localLinks = 0;
  const lines = stripFencedCodeBlocks(fs.readFileSync(file, 'utf8')).split('\n');
  lines.forEach((line, index) => {
    for (const link of linksInLine(line)) {
      const problem = checkLink(file, link.dest);
      if (problem === undefined) continue;
      localLinks++;
      if (problem) violations.push({ line: index + 1, dest: link.dest, kind: link.kind, problem });
    }
  });
  return { violations, localLinks };
}

// ─── Main ────────────────────────────────────────────────────────────────────

function main() {
  console.log('Checking relative Markdown links...\n');

  const files = markdownFiles();
  let localLinks = 0;
  let errors = 0;

  for (const file of files) {
    const { violations, localLinks: count } = validateFile(file);
    localLinks += count;
    if (violations.length === 0) {
      console.log(`  ✓  ${toPosix(file)}`);
      continue;
    }
    console.log(`  ✗  ${toPosix(file)}`);
    for (const { line, dest, kind, problem } of violations) {
      console.log(`       L${line}: ${kind} (${dest}) ${problem}`);
      errors++;
    }
  }

  const status = errors > 0 ? 'FAILED' : 'PASSED';
  console.log(`\n${files.length} Markdown files checked — ${localLinks} local link(s) checked — ${errors} error(s) — ${status}`);

  if (errors > 0) {
    console.log('\nRelative links resolve from the file that contains them. A file under skills/<name>/');
    console.log('must link only inside that skill directory so per-skill installs stay self-contained.');
    console.log('Anchors use GitHub heading slugs: lowercase, punctuation dropped, spaces -> hyphens,');
    console.log('with -1, -2, ... for repeated headings, and explicit <a id> or <a name> anchors.');
    console.log('External URLs are not fetched.');
    process.exit(1);
  }
}

main();
