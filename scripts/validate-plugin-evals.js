#!/usr/bin/env node
/**
 * validate-plugin-evals.js
 *
 * Validates the Claude Code plugin eval suite under evals/plugin/ (or the
 * directory named by `.claude-plugin/plugin.json` -> experimental.evals).
 *
 * Plugin evals are opt-in and cost real model calls, so a typo in a grader
 * frontmatter key, an uncompilable regex, or a Skill matcher aimed at a skill
 * that no longer exists otherwise surfaces only when someone pays to run the
 * suite. This validator checks the suite structurally in CI at zero cost.
 *
 * Scope: the prompt.md + graders/*.md layout used by every case in this repo.
 * It validates:
 *   - case discovery and kebab-case case/grader names
 *   - prompt.md frontmatter keys and values (max_turns, runs, timeout_seconds,
 *     allowed_tools, disallowed_tools, tags, plugins, env, ...) and prompt body
 *   - grader.md frontmatter: known grader type, type-specific keys, positive
 *     weights, valid arm values, min/max ranges, valid JavaScript regexes
 *   - tool_used: Skill matchers against the actual skills/ directory
 *   - file_exists / regex / llm target and match options
 *   - baseline graders whose baseline_file must exist inside the case directory
 *
 * Exit codes: 0 = all clear, 1 = one or more errors.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const {
  decodeBackslashEscapes,
  parseFrontmatter,
  topLevelFrontmatterKeys,
} = require('./lib/skill-lint');

const ROOT = path.resolve(__dirname, '..');
const SKILLS_DIR = path.join(ROOT, 'skills');
const MANIFEST_PATH = path.join(ROOT, '.claude-plugin', 'plugin.json');
const DEFAULT_EVAL_DIR = 'evals/plugin';
const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TOOL_NAME = /^[A-Za-z][A-Za-z0-9_.:-]*$/;
const NON_NEGATIVE_INT = /^(0|[1-9]\d*)$/;
const POSITIVE_INT = /^[1-9]\d*$/;
const EVAL_ENV_KEY = /^EVAL_[A-Z0-9_]+$/;
const TARGETS = new Set(['last_message', 'trace', 'files', 'mock_calls']);
const ARMS = new Set(['both', 'with-only']);

const PROMPT_KEYS = new Set([
  'schema_version', 'name', 'description', 'tags', 'plugins', 'runs',
  'expected_outcome', 'model', 'max_turns', 'timeout_seconds',
  'allowed_tools', 'disallowed_tools', 'append_system_prompt', 'env',
]);

const GRADER_COMMON_KEYS = ['type', 'weight', 'arm'];
const GRADER_TYPE_KEYS = {
  regex: new Set(['pattern', 'flags', 'match', 'target']),
  tool_used: new Set(['tool', 'input_match', 'min', 'max']),
  tool_order: new Set(['before', 'after']),
  file_exists: new Set(['path', 'exists']),
  llm: new Set(['criteria', 'focus']),
  baseline: new Set(['baseline_file', 'criteria']),
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function frontmatterBody(content) {
  const match = content.match(/^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/);
  return match ? content.slice(match[0].length).trim() : '';
}

function quoteValue(raw) {
  return JSON.stringify(raw ?? '');
}

function parseFlowList(raw) {
  const value = raw.trim();
  if (!value.startsWith('[') || !value.endsWith(']')) return null;
  const inner = value.slice(1, -1).trim();
  if (inner === '') return [];
  const items = [];
  for (const part of inner.split(',')) {
    const item = part.trim();
    if (!item) return null;
    if ((item.startsWith('"') && item.endsWith('"')) || (item.startsWith("'") && item.endsWith("'"))) {
      if (item.length < 2) return null;
      items.push(item.slice(1, -1));
    } else {
      items.push(item);
    }
  }
  return items;
}

function parseToolName(label, field, raw, errors) {
  if (typeof raw !== 'string' || !raw.trim()) {
    errors.push(`${label}: ${field} must name a tool`);
    return null;
  }
  const tool = raw.trim();
  if (!TOOL_NAME.test(tool)) {
    errors.push(`${label}: ${field} has invalid tool name ${quoteValue(tool)}`);
    return null;
  }
  return tool;
}

function compileRegex(label, field, raw, flags, errors) {
  if (typeof raw !== 'string' || raw === '') {
    errors.push(`${label}: ${field} must be a non-empty regular expression`);
    return null;
  }
  let regex;
  try {
    regex = new RegExp(raw, flags);
  } catch (error) {
    errors.push(`${label}: ${field} is not a valid JavaScript regular expression (${error.message})`);
    return null;
  }
  return regex;
}

function validateTarget(label, field, raw, errors) {
  if (raw === '') return; // Block mappings are not parsed by the line-based frontmatter reader.
  if (TARGETS.has(raw)) return;
  if (raw.startsWith('{') && raw.endsWith('}')) {
    const source = raw.match(/\bsource\s*:\s*["']?([A-Za-z_][A-Za-z0-9_]*)["']?/);
    const filePath = raw.match(/\bpath\s*:\s*(?:"([^"]+)"|'([^']+)'|([^,}\s][^,}]*))/);
    if (source?.[1] === 'file' && (filePath?.[1] || filePath?.[2] || filePath?.[3]?.trim())) return;
  }
  errors.push(
    `${label}: ${field} must be last_message, trace, files, mock_calls, or { source: file, path: <path> }`,
  );
}

function validateToolMatcher(label, field, raw, errors) {
  if (typeof raw !== 'string' || !raw.trim()) {
    errors.push(`${label}: ${field} must name a tool or { tool, input_match }`);
    return;
  }
  const value = raw.trim();
  if (!value.startsWith('{')) {
    parseToolName(label, field, value, errors);
    return;
  }
  const tool = value.match(/\btool\s*:\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_.:-]+))/);
  parseToolName(label, `${field}.tool`, tool?.[1] ?? tool?.[2] ?? tool?.[3] ?? '', errors);
  if (/\binput_match\s*:/.test(value)) {
    const match = value.match(/\binput_match\s*:\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/);
    if (!match) {
      errors.push(`${label}: ${field}.input_match must be a quoted regular expression`);
      return;
    }
    const pattern = match[1] !== undefined ? decodeBackslashEscapes(match[1]) : match[2];
    compileRegex(label, `${field}.input_match`, pattern, undefined, errors);
  }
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

// ─── Prompt validation ───────────────────────────────────────────────────────

function validatePrompt(caseDir, errors) {
  const file = path.join(caseDir, 'prompt.md');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    errors.push('prompt.md: missing prompt.md (expected the prompt.md + graders/*.md layout)');
    return;
  }
  const content = fs.readFileSync(file, 'utf8');
  const fm = parseFrontmatter(content);
  if (!fm) {
    errors.push('prompt.md: missing or malformed YAML frontmatter block');
    return;
  }

  for (const key of topLevelFrontmatterKeys(content)) {
    if (!PROMPT_KEYS.has(key)) errors.push(`prompt.md: unknown frontmatter key '${key}'`);
  }

  for (const key of ['description', 'expected_outcome', 'model', 'append_system_prompt']) {
    if (key in fm && !fm[key].trim()) errors.push(`prompt.md: '${key}' must not be empty`);
  }

  if ('schema_version' in fm && fm.schema_version !== '1.1') {
    errors.push(`prompt.md: schema_version must be "1.1", got ${quoteValue(fm.schema_version)}`);
  }
  if ('name' in fm && !fm.name.trim()) {
    errors.push(`prompt.md: case name must be a non-empty string, got ${quoteValue(fm.name)}`);
  }

  for (const [key, min, max] of [['runs', 1, 50], ['max_turns', 1, 200], ['timeout_seconds', 1, 3600]]) {
    if (!(key in fm)) continue;
    const raw = fm[key];
    if (!POSITIVE_INT.test(raw) || Number(raw) < min || Number(raw) > max) {
      errors.push(`prompt.md: '${key}' must be an integer from ${min} to ${max}, got ${quoteValue(raw)}`);
    }
  }

  for (const key of ['allowed_tools', 'disallowed_tools', 'tags', 'plugins']) {
    if (!(key in fm)) continue;
    const items = parseFlowList(fm[key]);
    if (items === null) {
      errors.push(`prompt.md: '${key}' must be a flow list such as [Read, Glob, Grep, Skill]`);
    } else if ((key === 'allowed_tools' || key === 'disallowed_tools') && items.some((item) => !item.trim())) {
      errors.push(`prompt.md: '${key}' must not contain empty tool names`);
    }
  }

  if ('env' in fm) {
    const raw = fm.env.trim();
    if (!raw.startsWith('{') || !raw.endsWith('}')) {
      errors.push("prompt.md: 'env' must be a mapping of EVAL_* keys, such as { EVAL_MODE: \"fast\" }");
    } else {
      const body = raw.slice(1, -1).trim();
      if (body) {
        const keys = [...body.matchAll(/(?:^|,)\s*([A-Za-z_][A-Za-z0-9_]*)\s*:/g)].map((match) => match[1]);
        if (keys.length === 0) {
          errors.push("prompt.md: 'env' must be a mapping of EVAL_* keys");
        }
        for (const key of keys) {
          if (!EVAL_ENV_KEY.test(key)) {
            errors.push(`prompt.md: env key ${quoteValue(key)} must match EVAL_[A-Z0-9_]*`);
          }
        }
      }
    }
  }

  if (!frontmatterBody(content)) errors.push('prompt.md: prompt body is empty');
}

// ─── Grader validation ───────────────────────────────────────────────────────

function validateRegexOptions(label, fm, errors) {
  const flags = fm.flags;
  if (flags !== undefined && !/^[dgimsuvy]+$/.test(flags)) {
    errors.push(`${label}: flags must contain only JavaScript regex flags, got ${quoteValue(flags)}`);
  }
  const regex = compileRegex(label, 'pattern', fm.pattern, flags, errors);
  if ('match' in fm && fm.match !== 'not_contains' && !/^count:(0|[1-9]\d*)$/.test(fm.match)) {
    errors.push(`${label}: match must be "not_contains" or "count:<non-negative integer>", got ${quoteValue(fm.match)}`);
  }
  if ('target' in fm) validateTarget(label, 'target', fm.target, errors);
  return regex;
}

function validateToolUsedOptions(label, fm, knownSkills, errors) {
  const tool = parseToolName(label, 'tool', fm.tool, errors);
  const regex = 'input_match' in fm
    ? compileRegex(label, 'input_match', fm.input_match, undefined, errors)
    : null;

  if (tool === 'Skill' && regex && knownSkills.length > 0) {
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

  let min = 1;
  let max = Infinity;
  if ('min' in fm) {
    if (!NON_NEGATIVE_INT.test(fm.min)) {
      errors.push(`${label}: min must be a non-negative integer, got ${quoteValue(fm.min)}`);
      min = null;
    } else {
      min = Number(fm.min);
    }
  }
  if ('max' in fm) {
    if (!NON_NEGATIVE_INT.test(fm.max)) {
      errors.push(`${label}: max must be a non-negative integer, got ${quoteValue(fm.max)}`);
      max = null;
    } else {
      max = Number(fm.max);
    }
  }
  if (min !== null && max !== null && min > max) {
    errors.push(`${label}: min ${min} exceeds max ${max} (to assert zero calls, set both min: 0 and max: 0)`);
  }
}

function validateBaselineOptions(label, fm, caseDir, errors) {
  const raw = fm.baseline_file;
  if (typeof raw !== 'string' || !raw.trim()) {
    errors.push(`${label}: baseline requires baseline_file`);
    return;
  }
  if (path.isAbsolute(raw)) {
    errors.push(`${label}: baseline_file must be relative to the case directory`);
    return;
  }
  const target = path.resolve(caseDir, raw);
  const rel = path.relative(caseDir, target);
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    errors.push(`${label}: baseline_file escapes the case directory: ${raw}`);
    return;
  }
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    errors.push(`${label}: baseline_file does not exist: ${raw}`);
  }
}

function validateGrader(caseDir, file, knownSkills) {
  const name = path.basename(file);
  const label = `graders/${name}`;
  const errors = [];
  const content = fs.readFileSync(file, 'utf8');
  const fm = parseFrontmatter(content);
  if (!fm) {
    errors.push(`${label}: missing or malformed YAML frontmatter block`);
    return errors;
  }

  const type = fm.type;
  const keys = topLevelFrontmatterKeys(content);
  if (!type) {
    errors.push(`${label}: type is required`);
  } else if (!Object.hasOwn(GRADER_TYPE_KEYS, type)) {
    errors.push(
      `${label}: unknown grader type ${quoteValue(type)} (expected one of ${Object.keys(GRADER_TYPE_KEYS).join(', ')})`,
    );
  } else {
    const allowed = new Set([...GRADER_COMMON_KEYS, ...GRADER_TYPE_KEYS[type]]);
    for (const key of keys) {
      if (!allowed.has(key)) errors.push(`${label}: unknown key '${key}' for grader type '${type}'`);
    }
  }

  if ('weight' in fm) {
    const weight = Number(fm.weight);
    if (!fm.weight.trim() || !Number.isFinite(weight) || weight <= 0) {
      errors.push(`${label}: weight must be a positive number, got ${quoteValue(fm.weight)}`);
    }
  }
  if ('arm' in fm && !ARMS.has(fm.arm)) {
    errors.push(`${label}: arm must be "both" or "with-only", got ${quoteValue(fm.arm)}`);
  }

  const body = frontmatterBody(content);
  if (type && !Object.hasOwn(GRADER_TYPE_KEYS, type)) return errors;

  switch (type) {
    case 'regex':
      validateRegexOptions(label, fm, errors);
      break;
    case 'tool_used':
      validateToolUsedOptions(label, fm, knownSkills, errors);
      break;
    case 'tool_order':
      validateToolMatcher(label, 'before', fm.before, errors);
      validateToolMatcher(label, 'after', fm.after, errors);
      break;
    case 'file_exists':
      if (typeof fm.path !== 'string' || !fm.path.trim()) {
        errors.push(`${label}: file_exists requires a non-empty path glob`);
      }
      if ('exists' in fm && fm.exists !== 'true' && fm.exists !== 'false') {
        errors.push(`${label}: exists must be true or false, got ${quoteValue(fm.exists)}`);
      }
      break;
    case 'llm':
      if ('criteria' in fm && !fm.criteria.trim()) errors.push(`${label}: criteria must not be empty`);
      if (!body && !fm.criteria?.trim()) {
        errors.push(`${label}: llm grader needs a rubric in its body or criteria`);
      }
      if ('focus' in fm) validateTarget(label, 'focus', fm.focus, errors);
      break;
    case 'baseline':
      validateBaselineOptions(label, fm, caseDir, errors);
      if ('criteria' in fm && !fm.criteria.trim()) errors.push(`${label}: criteria must not be empty`);
      if (!body && !fm.criteria?.trim()) {
        errors.push(`${label}: baseline grader needs criteria in its body or criteria`);
      }
      break;
  }

  return errors;
}

function validateCase(caseDir, knownSkills) {
  const caseName = path.basename(caseDir);
  const errors = [];
  if (!KEBAB_CASE.test(caseName)) {
    errors.push(`${caseName}: case directory name is not lowercase-hyphen-separated`);
  }

  validatePrompt(caseDir, errors);

  const gradersDir = path.join(caseDir, 'graders');
  const graderFiles = fs.existsSync(gradersDir) && fs.statSync(gradersDir).isDirectory()
    ? fs.readdirSync(gradersDir)
      .filter((name) => name.endsWith('.md') && !name.startsWith('.'))
      .sort()
      .map((name) => path.join(gradersDir, name))
    : [];

  if (graderFiles.length === 0) {
    errors.push('graders/: at least one grader Markdown file is required');
  }

  for (const file of graderFiles) {
    const stem = path.basename(file, '.md');
    if (!KEBAB_CASE.test(stem)) {
      errors.push(`graders/${path.basename(file)}: grader filename is not lowercase-hyphen-separated`);
    }
    errors.push(...validateGrader(caseDir, file, knownSkills));
  }

  return { name: caseName, graders: graderFiles.length, errors };
}

// ─── Main ────────────────────────────────────────────────────────────────────

function main() {
  console.log('Checking plugin eval cases...\n');

  const setupErrors = [];
  const evalDir = resolveEvalDir(setupErrors);
  const cases = evalDir ? discoverCases(evalDir) : [];
  const knownSkills = loadKnownSkills();

  let errors = setupErrors.length;
  for (const message of setupErrors) console.log(`  ✗  ${message}`);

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
    console.log('\nPlugin eval cases use prompt.md plus graders/*.md. Grader frontmatter is parsed by');
    console.log('the same line-based reader as skill frontmatter; see evals/README.md for the case format.');
    process.exit(1);
  }
}

main();
