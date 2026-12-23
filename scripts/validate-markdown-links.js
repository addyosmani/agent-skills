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
 *      must match a heading anchor as GitHub generates it.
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
 * reference definitions inside fenced or inline code are examples, not links.
 *
 * Exit codes: 0 = all clear, 1 = one or more broken or escaping links.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { stripFencedCodeBlocks } = require('./lib/skill-lint');

const ROOT = path.resolve(__dirname, '..');
const SCAN_DIRS = ['docs', 'skills', 'agents', 'references', 'hooks', '.claude'];
const EXTRA_FILES = ['evals/README.md', 'evals/skill-impact.md'];
const MARKDOWN_EXT = /\.(?:md|markdown)$/i;
const URI_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const REFERENCE_DEFINITION =
  /^ {0,3}\[([^\]\r\n]+)\]:[ \t]*(?:\r?\n[ \t]*)?(?:<([^<>\r\n]+)>|([^\s<>]+))(?:[ \t]+(?:"[^"\r\n]*"|'[^'\r\n]*'|\([^)\r\n]*\)))?[ \t]*$/gm;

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
  const files = [];
  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (entry.isFile() && MARKDOWN_EXT.test(entry.name)) files.push(path.join(ROOT, entry.name));
  }
  for (const rel of EXTRA_FILES) {
    const full = path.join(ROOT, rel);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) files.push(full);
  }
  for (const rel of SCAN_DIRS) walkMarkdown(path.join(ROOT, rel), files);
  return [...new Set(files)].sort((a, b) => toPosix(a).localeCompare(toPosix(b)));
}

// ─── Markdown link extraction ────────────────────────────────────────────────

// Replace inline code spans with spaces, keeping newlines so line numbers stay
// accurate. A run of N backticks closes only on a later run of exactly N.
function stripInlineCodeSpans(text) {
  const chars = text.split('');
  const mask = (start, end) => {
    for (let k = start; k < end; k++) {
      if (chars[k] !== '\n' && chars[k] !== '\r') chars[k] = ' ';
    }
  };

  let i = 0;
  while (i < text.length) {
    if (text[i] === '\\') {
      i += 2;
      continue;
    }
    if (text[i] !== '`') {
      i++;
      continue;
    }
    let run = 1;
    while (text[i + run] === '`') run++;
    let j = i + run;
    let close = -1;
    while (j < text.length) {
      if (text[j] === '`') {
        let closeRun = 1;
        while (text[j + closeRun] === '`') closeRun++;
        if (closeRun === run) {
          close = j;
          break;
        }
        j += closeRun;
      } else {
        j++;
      }
    }
    if (close === -1) {
      i += run;
      continue;
    }
    mask(i, close + run);
    i = close + run;
  }
  return chars.join('');
}

function isEscaped(text, index) {
  let backslashes = 0;
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i--) backslashes++;
  return backslashes % 2 === 1;
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function skipWhitespace(text, index) {
  let i = index;
  while (i < text.length && /\s/.test(text[i])) i++;
  return i;
}

// Parse a link destination starting just after `(`. Returns { dest, end } or
// null when the parentheses are not a well-formed inline link. Supports
// <angle destinations>, balanced nested parentheses, and quoted titles.
function parseDestination(text, start) {
  let i = skipWhitespace(text, start);
  if (i >= text.length) return null;

  let dest = '';
  if (text[i] === '<') {
    let j = i + 1;
    let closed = false;
    while (j < text.length) {
      const ch = text[j];
      if (ch === '\\' && j + 1 < text.length) {
        dest += ch + text[j + 1];
        j += 2;
        continue;
      }
      if (ch === '>') {
        closed = true;
        j++;
        break;
      }
      if (ch === '<' || ch === '\n' || ch === '\r') return null;
      dest += ch;
      j++;
    }
    if (!closed) return null;
    i = j;
  } else {
    let depth = 0;
    let j = i;
    let closed = false;
    while (j < text.length) {
      const ch = text[j];
      if (ch === '\\' && j + 1 < text.length) {
        dest += ch + text[j + 1];
        j += 2;
        continue;
      }
      if (/\s/.test(ch)) {
        if (depth === 0) {
          closed = true;
          break;
        }
        return null;
      }
      if (ch === '(') {
        depth++;
        dest += ch;
        j++;
        continue;
      }
      if (ch === ')') {
        if (depth === 0) {
          closed = true;
          break;
        }
        depth--;
        dest += ch;
        j++;
        continue;
      }
      dest += ch;
      j++;
    }
    if (!closed || depth !== 0) return null;
    i = j;
  }

  const beforeSpace = i;
  i = skipWhitespace(text, i);
  if (text[i] === ')') return { dest, end: i + 1 };
  if (i === beforeSpace) return null;

  const opener = text[i];
  const closer = opener === '"' ? '"' : opener === "'" ? "'" : opener === '(' ? ')' : null;
  if (!closer) return null;
  i++;
  let titleClosed = false;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\\' && i + 1 < text.length) {
      i += 2;
      continue;
    }
    if (ch === closer) {
      i++;
      titleClosed = true;
      break;
    }
    if (opener === '(' && ch === '(') return null;
    i++;
  }
  if (!titleClosed) return null;
  i = skipWhitespace(text, i);
  return text[i] === ')' ? { dest, end: i + 1 } : null;
}

function scanInlineLinks(text, start, end, links) {
  let i = start;
  while (i < end) {
    const open = text.indexOf('[', i);
    if (open === -1 || open >= end) return;
    if (isEscaped(text, open)) {
      i = open + 1;
      continue;
    }

    let depth = 1;
    let j = open + 1;
    let close = -1;
    while (j < end) {
      const ch = text[j];
      if (ch === '\\') {
        j += 2;
        continue;
      }
      if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) {
          close = j;
          break;
        }
      }
      j++;
    }
    if (close === -1 || text[close + 1] !== '(') {
      i = open + 1;
      continue;
    }

    const parsed = parseDestination(text, close + 2);
    if (!parsed || parsed.end > end) {
      i = open + 1;
      continue;
    }

    const isImage = open > 0 && text[open - 1] === '!' && !isEscaped(text, open - 1);
    links.push({
      line: lineNumberAt(text, open),
      dest: parsed.dest,
      kind: isImage ? 'image' : 'link',
    });

    // Text may contain nested images/links, e.g. [![alt](image.png)](target.md).
    // Scan the label separately, then skip the destination entirely.
    scanInlineLinks(text, open + 1, close, links);
    i = parsed.end;
  }
}

function extractLinks(content) {
  const fencedStripped = stripFencedCodeBlocks(content);
  const masked = stripInlineCodeSpans(fencedStripped);
  const links = [];

  scanInlineLinks(masked, 0, masked.length, links);

  for (const match of masked.matchAll(REFERENCE_DEFINITION)) {
    links.push({
      line: lineNumberAt(masked, match.index),
      dest: match[2] ?? match[3],
      kind: 'reference definition',
    });
  }

  return links.sort((a, b) => a.line - b.line);
}

// ─── Targets and anchors ─────────────────────────────────────────────────────

function unescapeDestination(dest) {
  return dest.replace(/\\([!-/:-@[-`{-~])/g, '$1');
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

// GitHub's heading anchor: rendered text, lowercased, with everything but
// letters, marks, numbers, `_`, `-` and spaces dropped, then spaces -> hyphens.
function slugify(heading) {
  const text = heading.replace(
    /(`+)([\s\S]*?)\1|!?\[([^\]]*)\]\([^)]*\)|<[^>]+>/g,
    (match, ticks, code, linkText) => {
      if (ticks) return code;
      if (linkText !== undefined) return linkText;
      return '';
    }
  );
  return text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, '').replace(/ /g, '-');
}

const anchorCache = new Map();

function headingAnchors(file) {
  if (anchorCache.has(file)) return anchorCache.get(file);
  const anchors = new Set();
  const seen = new Map();
  const lines = stripFencedCodeBlocks(fs.readFileSync(file, 'utf8')).split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/);
    if (!match) continue;
    const slug = slugify(match[1]);
    let count = seen.get(slug) || 0;
    let anchor = count === 0 ? slug : `${slug}-${count}`;
    while (anchors.has(anchor)) anchor = `${slug}-${++count}`;
    anchors.add(anchor);
    seen.set(slug, count + 1);
  }
  anchorCache.set(file, anchors);
  return anchors;
}

function skillDirFor(file) {
  const relToSkills = path.relative(path.join(ROOT, 'skills'), file);
  if (!relToSkills || relToSkills.startsWith('..') || path.isAbsolute(relToSkills)) return null;
  const segments = relToSkills.split(path.sep);
  if (segments.length < 2) return null; // skills/README.md is not inside a skill directory
  return path.join(ROOT, 'skills', segments[0]);
}

function checkDestination(file, rawDest) {
  const dest = unescapeDestination(rawDest.trim());
  if (!dest) return { kind: 'skipped' };
  if (URI_SCHEME.test(dest) || dest.startsWith('//')) return { kind: 'external' };

  const hashIndex = dest.indexOf('#');
  const rawFragment = hashIndex === -1 ? '' : dest.slice(hashIndex + 1);
  let pathPart = hashIndex === -1 ? dest : dest.slice(0, hashIndex);
  const queryIndex = pathPart.indexOf('?');
  if (queryIndex !== -1) pathPart = pathPart.slice(0, queryIndex);

  const decodedPath = decodeComponent(pathPart);
  if (decodedPath === null) {
    return { kind: 'local', problem: 'has invalid percent-encoding in its path' };
  }
  const fragment = decodeComponent(rawFragment);
  if (fragment === null) {
    return { kind: 'local', problem: 'has invalid percent-encoding in its anchor' };
  }

  let target;
  if (decodedPath === '') {
    target = file;
  } else if (decodedPath.startsWith('/')) {
    target = path.resolve(ROOT, decodedPath.replace(/^\/+/, ''));
  } else {
    target = path.resolve(path.dirname(file), decodedPath);
  }

  const relFromRoot = path.relative(ROOT, target);
  if (relFromRoot === '..' || relFromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(relFromRoot)) {
    return { kind: 'local', problem: `resolves outside the repository (${rawDest})` };
  }

  const skillDir = skillDirFor(file);
  if (skillDir) {
    const relFromSkill = path.relative(skillDir, target);
    if (relFromSkill === '..' || relFromSkill.startsWith(`..${path.sep}`) || path.isAbsolute(relFromSkill)) {
      return {
        kind: 'local',
        problem: `resolves outside ${toPosix(skillDir)}/, which a per-skill install does not include`,
      };
    }
  }

  if (!existsWithExactCase(relFromRoot)) {
    const targetLabel = relFromRoot ? toPosix(target) : '.';
    return { kind: 'local', problem: `points to ${targetLabel}, which does not exist` };
  }

  const stats = fs.statSync(target);
  if (fragment && stats.isFile() && MARKDOWN_EXT.test(target)) {
    if (!headingAnchors(target).has(fragment)) {
      return {
        kind: 'local',
        problem: `points to #${fragment}, but no heading in ${toPosix(target)} produces that anchor`,
      };
    }
  }

  return { kind: 'local' };
}

function validateFile(file) {
  const links = extractLinks(fs.readFileSync(file, 'utf8'));
  const violations = [];
  let localLinks = 0;

  for (const link of links) {
    const result = checkDestination(file, link.dest);
    if (result.kind !== 'local') continue;
    localLinks++;
    if (result.problem) {
      violations.push({ line: link.line, dest: link.dest, kind: link.kind, problem: result.problem });
    }
  }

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
    console.log('with -1, -2, ... for repeated headings. External URLs are not fetched.');
    process.exit(1);
  }
}

main();
