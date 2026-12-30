#!/usr/bin/env node
/**
 * validate-plugin-evals.js
 *
 * Validates the parts of the Claude Code plugin eval suite under evals/plugin/
 * (or the directory named by `.claude-plugin/plugin.json` ->
 * experimental.evals) that the CLI loader leaves to run time or does not check:
 *
 *   - regex graders whose pattern or flags do not compile
 *   - regex graders whose match is not "contains", "not_contains", or "count:<n>"
 *   - tool_used graders whose min exceeds max
 *   - tool_used Skill matchers whose input_match matches no skill in skills/
 *   - tool_order matcher input_match regexes that do not compile
 *
 * Everything else in the case schema (prompt fields, tool lists, grader keys,
 * weights, llm focus, baseline files, ...) is left to the Claude Code CLI. It
 * loads the suite without a model call or a login:
 *
 *   claude plugin eval . --ablation none --max-cost-usd 0 --no-publish --trust-plugin
 *
 * That command exits 2 even when every case is valid, because the $0 cost
 * ceiling stops it before any run, so a CI gate has to look for "Couldn't load"
 * in the output instead of trusting the exit code.
 *
 * A suite with no discovered cases is an error here, so a typo in
 * experimental.evals cannot silently turn the check off.
 *
 * Scope: the prompt.md + graders/*.md layout used by every case in this repo.
 * Exit codes: 0 = all clear, 1 = one or more errors or no cases found.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const {
  decodeBackslashEscapes,
  parseFrontmatter,
} = require('./lib/skill-lint');

const ROOT = path.resolve(__dirname, '..');
const SKILLS_DIR = path.join(ROOT, 'skills');
const MANIFEST_PATH = path.join(ROOT, '.claude-plugin', 'plugin.json');
const DEFAULT_EVAL_DIR = 'evals/plugin';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toPosix(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function quoteValue(raw) {
  return JSON.stringify(raw ?? '');
}

function compileRegex(label, field, raw, flags, errors) {
  if (typeof raw !== 'string') return null;
  try {
    return new RegExp(raw, flags);
  } catch (error) {
    errors.push(`${label}: ${field} is not a valid JavaScript regular expression (${error.message})`);
    return null;
  }
}

// A numeric frontmatter field, or null when it is present but unreadable (the
// CLI schema reports bad types; this only feeds the min > max comparison).
function numberOption(fm, key, fallback) {
  if (!(key in fm)) return fallback;
  const value = Number(fm[key]);
  return fm[key].trim() !== '' && Number.isFinite(value) ? value : null;
}

// tool_order takes either a tool name or a { tool, input_match } flow mapping.
function checkToolOrderMatcher(label, field, raw, errors) {
  if (typeof raw !== 'string' || !raw.trim().startsWith('{')) return;
  const match = raw.match(
    /\binput_match\s*:\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^,}\s][^,}]*))/,
  );
  if (!match) return;
  let pattern = match[3]?.trim();
  if (match[1] !== undefined) pattern = decodeBackslashEscapes(match[1]);
  else if (match[2] !== undefined) pattern = match[2];
  compileRegex(label, `${field}.input_match`, pattern, undefined, errors);
}

// ─── Eval directory discovery ────────────────────────────────────────────────

function resolveEvalDir(errors) {
  let relative = DEFAULT_EVAL_DIR;
  if (fs.existsSync(MANIFEST_PATH)) {
    let manifest;
    try {
      manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    } catch (error) {
      errors.push(`.claude-plugin/plugin.json: cannot read experimental.evals (${error.message})`);
      return null;
    }
    const configured = manifest?.experimental?.evals;
    if (configured !== undefined) {
      if (typeof configured !== 'string' || !configured.trim()
          || path.isAbsolute(configured) || configured.split(/[\\/]/).includes('..')) {
        errors.push('.claude-plugin/plugin.json: experimental.evals must be a relative path without ".."');
        return null;
      }
      relative = configured;
    }
  }
  return path.resolve(ROOT, relative);
}

function discoverCases(evalDir, cases = []) {
  if (!fs.existsSync(evalDir) || !fs.statSync(evalDir).isDirectory()) return cases;
  for (const entry of fs.readdirSync(evalDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'results' || entry.name === 'mocks') continue;
    const dir = path.join(evalDir, entry.name);
    if (fs.existsSync(path.join(dir, 'prompt.md'))
        || fs.existsSync(path.join(dir, 'case.yaml'))
        || fs.existsSync(path.join(dir, 'graders'))) {
      cases.push(dir);
    } else {
      discoverCases(dir, cases);
    }
  }
  return cases;
}

function loadKnownSkills() {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  return fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(SKILLS_DIR, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .sort();
}

// ─── Grader validation ───────────────────────────────────────────────────────

function validateGrader(file, knownSkills) {
  const label = `graders/${path.basename(file)}`;
  const errors = [];
  const content = fs.readFileSync(file, 'utf8');
  // parseFrontmatter expects a newline after the closing fence; graders may end
  // at the fence. No frontmatter means the CLI loader will reject the file.
  const fm = parseFrontmatter(content.endsWith('\n') ? content : `${content}\n`);
  if (!fm) return errors;

  if (fm.type === 'regex') {
    if ('pattern' in fm) compileRegex(label, 'pattern', fm.pattern, fm.flags, errors);
    if ('match' in fm && !['contains', 'not_contains'].includes(fm.match) && !/^count:\d+$/.test(fm.match)) {
      errors.push(`${label}: match must be "contains", "not_contains", or "count:<non-negative integer>", got ${quoteValue(fm.match)}`);
    }
  }

  if (fm.type === 'tool_used') {
    const regex = 'input_match' in fm
      ? compileRegex(label, 'input_match', fm.input_match, undefined, errors)
      : null;
    if (fm.tool === 'Skill' && regex && knownSkills.length > 0) {
      const matchesSkill = knownSkills.some((name) => {
        regex.lastIndex = 0;
        return regex.test(JSON.stringify({ skill: name }))
          || regex.test(JSON.stringify({ skill: `agent-skills:${name}` }));
      });
      if (!matchesSkill) {
        errors.push(
          `${label}: tool_used Skill input_match does not match any of the ${knownSkills.length} skills in skills/`,
        );
      }
    }
    const min = numberOption(fm, 'min', 1);
    const max = numberOption(fm, 'max', Infinity);
    if (min !== null && max !== null && min > max) {
      errors.push(`${label}: min ${min} exceeds max ${max} (to assert zero calls, set both min: 0 and max: 0)`);
    }
  }

  if (fm.type === 'tool_order') {
    checkToolOrderMatcher(label, 'before', fm.before, errors);
    checkToolOrderMatcher(label, 'after', fm.after, errors);
  }

  return errors;
}

function validateCase(caseDir, knownSkills) {
  const gradersDir = path.join(caseDir, 'graders');
  const graderFiles = fs.existsSync(gradersDir) && fs.statSync(gradersDir).isDirectory()
    ? fs.readdirSync(gradersDir)
      .filter((name) => name.endsWith('.md') && !name.startsWith('.'))
      .sort()
      .map((name) => path.join(gradersDir, name))
    : [];

  const errors = [];
  for (const file of graderFiles) errors.push(...validateGrader(file, knownSkills));
  return { name: path.basename(caseDir), graders: graderFiles.length, errors };
}

// ─── Main ────────────────────────────────────────────────────────────────────

function main() {
  console.log('Checking plugin eval cases...\n');

  const setupErrors = [];
  const evalDir = resolveEvalDir(setupErrors);
  const cases = evalDir ? discoverCases(evalDir) : [];
  const knownSkills = loadKnownSkills();

  let errors = 0;
  for (const message of setupErrors) {
    console.log(`  ✗  ${message}`);
    errors++;
  }
  if (setupErrors.length === 0 && cases.length === 0) {
    console.log(`  ✗  no plugin eval cases found under ${toPosix(evalDir)} (check experimental.evals in .claude-plugin/plugin.json)`);
    errors++;
  }

  for (const caseDir of cases) {
    const result = validateCase(caseDir, knownSkills);
    if (result.errors.length === 0) {
      console.log(`  ✓  ${result.name} (${result.graders} grader${result.graders === 1 ? '' : 's'})`);
      continue;
    }
    console.log(`  ✗  ${result.name}`);
    for (const message of result.errors) {
      console.log(`       ${message}`);
      errors++;
    }
  }

  const status = errors > 0 ? 'FAILED' : 'PASSED';
  console.log(`\n${cases.length} plugin eval case${cases.length === 1 ? '' : 's'} checked — ${errors} error(s) — ${status}`);

  if (errors > 0) {
    console.log('\nThis check covers regexes, regex match options, tool_used min/max, and stale Skill');
    console.log('matchers. The rest of the case schema is validated by the Claude Code CLI when it');
    console.log('loads the suite: claude plugin eval . --ablation none --max-cost-usd 0 --no-publish --trust-plugin');
    console.log('(that command exits 2 even when the suite is valid; look for "Couldn\'t load").');
    process.exit(1);
  }
}

main();
