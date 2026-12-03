#!/usr/bin/env node
/**
 * validate-reference-links.js
 *
 * Guards links from skills to the shared `references/` checklists.
 *
 * Those checklists live in the repo-root `references/` directory, but every
 * SKILL.md used to link them as `references/<file>.md` — a path relative to
 * the skill's own directory, which is two levels below the root. All 18 links
 * across 11 skills resolved to files that do not exist, in the repo and in
 * every plugin-install layout (~/.claude/plugins/cache/..., ~/.codex/...).
 * Agents that followed the guidance — for example using-agent-skills pointing
 * at the Definition of Done — hit a file-not-found and stalled.
 *
 * Nothing else in CI catches this: validate-artifact-paths.js is scoped to
 * spec/plan/todo artifacts and is explicitly not a general markdown linter.
 *
 * The rule enforced here: every `references/*.md` link in a SKILL.md must
 * resolve to an existing file inside that skill's own directory. A per-skill
 * install copies only `skills/<name>/`, so a shared checklist is reached
 * through the copy that sync-shared-references.js writes into
 * `skills/<name>/references/shared/`, never through `../../references/`.
 *
 * The markdown files inside a skill's own `references/` directory get the
 * same check, with each link resolved from the file that contains it.
 *
 * A path that reaches the skill's `references/shared/` copy under any other
 * spelling fails too, whether or not the copy exists: sync-shared-references.js
 * does not count it, so it would neither write nor keep the copy.
 *
 * A `#fragment` after such a link must match a heading in the target file,
 * slugged the way GitHub renders anchors. The file existing is not enough:
 * renaming a heading breaks every link to it while the path still resolves.
 *
 * Scope is deliberately narrow: only `references/*.md` links and paths
 * to a shared copy, only SKILL.md and `skills/<name>/references/*.md` files.
 * It is not a general markdown path linter — skills legitimately mention paths that do not exist yet
 * (`tasks/todo.md`, `PERF.md`, `docs/ideas/[idea-name].md`), and those must
 * not fail the build.
 *
 * Fenced code blocks are exempt for the same reason. Text inside a fence is
 * an example, not a link an agent will follow — and this rule in particular
 * has to be documentable: a skill explaining this rule has to show the
 * `../../references/<file>.md` form it forbids without failing the check.
 *
 * Exit codes: 0 = all clear, 1 = one or more unresolvable links.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { stripFencedCodeBlocks } = require('./lib/skill-lint');

const ROOT = path.resolve(__dirname, '..');
const SKILLS_DIR = path.join(ROOT, 'skills');

// Matches a link to a references/ markdown file, with any number of leading
// `../` segments and an optional `shared/`: `references/x.md`,
// `references/shared/x.md`, `../../references/x.md`. Anchored on a
// non-path character so `myreferences/x.md` does not match. An optional
// `#fragment` is captured separately.
const REFERENCE_LINK_RE = /(?<![A-Za-z0-9._/-])((?:\.\.\/)*references\/(?:shared\/)?[A-Za-z0-9._-]+\.md)(?:#([\p{L}\p{N}_-]+))?/gu;

// Matches any relative path to a markdown file in a directory named shared/.
const SHARED_PATH_RE = /(?<![A-Za-z0-9._/-])(?:[A-Za-z0-9._-]+\/+)*shared\/+([A-Za-z0-9._-]+\.md)/g;

// GitHub's heading anchor: the rendered text, lowercased, with everything but
// letters, numbers, `_`, `-` and spaces dropped, then spaces turned to hyphens.
function slugify(heading) {
  // One left-to-right pass, so markup inside a code span is left alone: GitHub
  // renders `<dialog>` in a code span as the text <dialog>, which slugs to `dialog`.
  const text = heading.replace(
    /(`+)([\s\S]*?)\1|!?\[([^\]]*)\]\([^)]*\)|<[^>]+>/g,
    (match, ticks, code, linkText) => {
      if (ticks) return code;                      // code spans keep their text as written
      if (linkText !== undefined) return linkText; // links and images keep their text
      return '';                                   // inline HTML renders no text
    }
  );
  return text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, '').replace(/ /g, '-');
}

// The anchors a file's ATX headings produce, outside fenced blocks. A repeated
// slug gets `-1`, `-2`, ... as on GitHub.
function headingAnchors(file) {
  const anchors = new Set();
  const seen = new Map();
  for (const line of stripFencedCodeBlocks(fs.readFileSync(file, 'utf8')).split('\n')) {
    const match = line.match(/^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/);
    if (!match) continue;
    const slug = slugify(match[1]);
    let count = seen.get(slug) || 0;
    let anchor = count === 0 ? slug : `${slug}-${count}`;
    while (anchors.has(anchor)) anchor = `${slug}-${++count}`;
    anchors.add(anchor);
    seen.set(slug, count + 1);
  }
  return anchors;
}

// A link is resolved from the directory of the file that contains it.
function findViolations(file, skillDir) {
  const violations = [];
  const baseDir = path.dirname(file);
  const sharedDir = path.join(skillDir, 'references', 'shared');
  const sharedPrefix = baseDir === skillDir ? 'references/shared/' : '../references/shared/';
  // Share the linter's fence rules; blanked lines preserve diagnostic positions.
  const lines = stripFencedCodeBlocks(fs.readFileSync(file, 'utf8')).split('\n');

  lines.forEach((line, i) => {
    for (const match of line.matchAll(REFERENCE_LINK_RE)) {
      const [, link, anchor] = match;
      const target = path.resolve(baseDir, link);
      if (!fs.existsSync(target)) {
        violations.push({ line: i + 1, link, target });
      } else if (path.relative(skillDir, target).startsWith('..')) {
        violations.push({ line: i + 1, link, target, outside: true });
      } else if (anchor && !headingAnchors(target).has(anchor)) {
        violations.push({ line: i + 1, link, target, anchor });
      }
    }

    for (const [link, name] of line.matchAll(SHARED_PATH_RE)) {
      const target = path.resolve(baseDir, link);
      const spelling = sharedPrefix + name;
      if (path.dirname(target) !== sharedDir || link === spelling) continue;
      const missing = !fs.existsSync(path.join(ROOT, 'references', name));
      // A bare `shared/x.md` may be a path in the user's own project.
      if (!link.includes('references/') && missing) continue;
      violations.push({ line: i + 1, link, target, spelling, source: missing && `references/${name}` });
    }
  });

  return violations;
}

// The markdown files directly inside a skill's own references/ directory.
function skillReferenceFiles(skillDir) {
  const dir = path.join(skillDir, 'references');
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => path.join(dir, name))
    .filter((file) => fs.statSync(file).isFile());
}

function toPosix(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function main() {
  console.log('Checking references/ links in skills...\n');

  if (!fs.existsSync(SKILLS_DIR)) {
    console.log('No skills/ directory — nothing to check.');
    return;
  }

  let checked = 0;
  let errors = 0;
  let anchorErrors = 0;

  const skillNames = fs.readdirSync(SKILLS_DIR).sort();
  for (const name of skillNames) {
    const skillDir = path.join(SKILLS_DIR, name);
    const skillFile = path.join(skillDir, 'SKILL.md');
    if (!fs.statSync(skillDir).isDirectory() || !fs.existsSync(skillFile)) continue;

    checked++;
    for (const file of [skillFile, ...skillReferenceFiles(skillDir)]) {
      const violations = findViolations(file, skillDir);

      if (violations.length === 0) {
        console.log(`  ✓  ${toPosix(file)}`);
        continue;
      }

      console.log(`  ✗  ${toPosix(file)}`);
      for (const { line, link, target, anchor, outside, spelling, source } of violations) {
        errors++;
        if (anchor) {
          console.log(`       L${line}: ${link}#${anchor} — no heading in ${toPosix(target)} produces #${anchor}`);
          anchorErrors++;
          continue;
        }
        if (spelling) {
          console.log(`       L${line}: ${link} — the sync script does not see this spelling, write \`${spelling}\`${source ? `; ${source} does not exist either` : ''}`);
          continue;
        }
        if (outside) {
          console.log(`       L${line}: ${link} — resolves to ${toPosix(target)}, outside the skill, which a per-skill install leaves behind`);
          continue;
        }
        console.log(`       L${line}: ${link} — resolves to ${toPosix(target)}, which does not exist`);
      }
    }
  }

  const status = errors > 0 ? 'FAILED' : 'PASSED';
  console.log(`\n${checked} skills checked — ${errors} error(s) — ${status}`);

  if (errors > 0) {
    if (errors > anchorErrors) {
      console.log('\nLinks to references/ are resolved from the directory of the file that contains them,');
      console.log('and a per-skill install copies only skills/<name>/. Link a shared checklist as');
      console.log('`references/shared/<file>.md` from SKILL.md and `../references/shared/<file>.md` from a file in references/,');
      console.log('then run `node scripts/sync-shared-references.js` to copy it into the skill.');
    }
    if (anchorErrors > 0) {
      console.log("\nAnchors are matched against GitHub's heading slugs: the heading text lowercased,");
      console.log('punctuation dropped, spaces turned to hyphens, and -1, -2, ... for repeated headings.');
    }
    process.exit(1);
  }
}

main();
