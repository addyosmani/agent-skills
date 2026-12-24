#!/usr/bin/env node
/**
 * validate-commands.js
 *
 * Guards against silent drift across the three slash-command directories:
 *   .claude/commands/  (.md — Claude Code)
 *   .gemini/commands/  (.toml — Gemini CLI)
 *   commands/          (.toml — Antigravity CLI)
 *
 * Checks (errors block CI):
 *   - Every command present in one directory exists in all three
 *   - The 'description' field is identical across all three equivalents
 *   - Claude command frontmatter is valid YAML, not merely splittable
 *
 * What this does NOT check:
 *   Prompt body differences are intentional — each tool has its own
 *   syntax ($ARGUMENTS, agent-skills: prefixes, GEMINI.md vs CLAUDE.md).
 *
 * Exit codes: 0 = all clear, 1 = one or more errors
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// The same frontmatter-validity rules validate-skills applies to SKILL.md.
// Description extraction shares the top-level frontmatter reader with skills.
// YAML validity is checked separately because Claude Code parses frontmatter
// when the command is loaded. The #494 thread verified all 25 SKILL.md files
// and the command files by hand; this makes the second half a check too.
const { decodeBackslashEscapes, frontmatterYamlErrors, parseFrontmatter } = require(path.join(__dirname, 'lib', 'skill-lint.js'));

// ─── Config ───────────────────────────────────────────────────────────────────

const ROOT = path.resolve(__dirname, '..');

const DIRS = {
  claude:     { dir: path.join(ROOT, '.claude', 'commands'), ext: '.md'   },
  gemini:     { dir: path.join(ROOT, '.gemini', 'commands'), ext: '.toml' },
  antigravity:{ dir: path.join(ROOT, 'commands'),            ext: '.toml' },
};

// Commands where the file stem differs between Claude and the TOML dirs.
// Key = Claude stem, value = TOML stem.
const NAME_MAP = {
  plan: 'planning',
};
const NAME_MAP_REVERSE = Object.fromEntries(
  Object.entries(NAME_MAP).map(([k, v]) => [v, k])
);

// ─── Parsers ──────────────────────────────────────────────────────────────────

function descriptionFromMd(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  return parseFrontmatter(content)?.description ?? null;
}

function skipInlineWs(src, i) {
  while (i < src.length && (src[i] === ' ' || src[i] === '\t')) i++;
  return i;
}

function skipToNextLine(src, i) {
  while (i < src.length && src[i] !== '\n') i++;
  return i < src.length ? i + 1 : i;
}

function isDisallowedTomlControl(code) {
  return (code >= 0x00 && code <= 0x08) || (code >= 0x0a && code <= 0x1f) || code === 0x7f;
}

function readTomlBasicEscape(src, i) {
  const esc = src[i + 1];
  if (esc === undefined) return null;
  if ('"\\btnfr'.includes(esc)) {
    return { value: decodeBackslashEscapes(src.slice(i, i + 2)), next: i + 2 };
  }
  if (esc === 'u' || esc === 'U') {
    const len = esc === 'u' ? 4 : 8;
    const hex = src.slice(i + 2, i + 2 + len);
    if (hex.length !== len || !/^[0-9A-Fa-f]+$/.test(hex)) return null;
    const codePoint = parseInt(hex, 16);
    if (codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) return null;
    return { value: decodeBackslashEscapes(src.slice(i, i + 2 + len)), next: i + 2 + len };
  }
  return null;
}

function readTomlString(src, i) {
  const quote = src[i];
  if (quote !== '"' && quote !== "'") return null;
  const multiline = src.startsWith(quote.repeat(3), i);
  if (multiline) {
    i += 3;
    if (src[i] === '\r' && src[i + 1] === '\n') i += 2;
    else if (src[i] === '\n') i += 1;

    let out = '';
    while (i < src.length) {
      if (quote === '"' && src[i] === '\\') {
        let j = skipInlineWs(src, i + 1);
        if (src[j] === '\n' || (src[j] === '\r' && src[j + 1] === '\n')) {
          i = j;
          while (i < src.length) {
            if (src[i] === ' ' || src[i] === '\t' || src[i] === '\n') i++;
            else if (src[i] === '\r' && src[i + 1] === '\n') i += 2;
            else break;
          }
          continue;
        }
        const decoded = readTomlBasicEscape(src, i);
        if (!decoded) return null;
        out += decoded.value;
        i = decoded.next;
        continue;
      }
      if (src.startsWith(quote.repeat(3), i)) {
        let count = 3;
        while (src[i + count] === quote) count++;
        if (count > 5) return null;
        out += quote.repeat(count - 3);
        return { value: out, next: i + count };
      }
      if (src[i] === '\r' && src[i + 1] === '\n') {
        out += '\n';
        i += 2;
      } else if (src[i] === '\n') {
        out += '\n';
        i += 1;
      } else {
        const code = src.charCodeAt(i);
        if (isDisallowedTomlControl(code)) return null;
        out += src[i++];
      }
    }
    return null;
  }

  i += 1;
  let out = '';
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\r' || ch === '\n') return null;
    if (quote === '"' && ch === '\\') {
      const decoded = readTomlBasicEscape(src, i);
      if (!decoded) return null;
      out += decoded.value;
      i = decoded.next;
      continue;
    }
    if (ch === quote) {
      return { value: out, next: i + 1 };
    }
    if (isDisallowedTomlControl(src.charCodeAt(i))) return null;
    out += ch;
    i += 1;
  }
  return null;
}

function readTomlKeySegment(src, i) {
  if (src[i] === '"' || src[i] === "'") {
    if (src.startsWith(src[i].repeat(3), i)) return null;
    const str = readTomlString(src, i);
    return str ? { key: str.value, next: str.next } : null;
  }
  const start = i;
  while (i < src.length && /[A-Za-z0-9_-]/.test(src[i])) i++;
  return i > start ? { key: src.slice(start, i), next: i } : null;
}

function readTomlKeyPath(src, i) {
  const segments = [];
  while (true) {
    i = skipInlineWs(src, i);
    const seg = readTomlKeySegment(src, i);
    if (!seg) return null;
    segments.push(seg.key);
    i = skipInlineWs(src, seg.next);
    if (src[i] !== '.') return { segments, next: i };
    i += 1;
  }
}

function skipTomlValue(src, i) {
  let depth = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const str = readTomlString(src, i);
      if (!str) return src.length;
      i = str.next;
      continue;
    }
    if (ch === '#') {
      i = skipToNextLine(src, i);
      if (depth === 0) return i;
      continue;
    }
    if (ch === '[' || ch === '{') {
      depth++;
      i++;
      continue;
    }
    if (ch === ']' || ch === '}') {
      if (depth > 0) depth--;
      i++;
      continue;
    }
    if (ch === '\n') {
      i++;
      if (depth === 0) return i;
      continue;
    }
    i++;
  }
  return i;
}

function descriptionFromToml(filePath) {
  let src = fs.readFileSync(filePath, 'utf8');
  if (src.startsWith('\uFEFF')) src = src.slice(1);

  let found = null;
  let i = 0;
  while (i < src.length) {
    i = skipInlineWs(src, i);
    if (i >= src.length) break;
    if (src[i] === '\r' || src[i] === '\n') {
      i = skipToNextLine(src, i);
      continue;
    }
    if (src[i] === '#') {
      i = skipToNextLine(src, i);
      continue;
    }
    // Root table ends at the first [table] or [[array-of-tables]] header.
    if (src[i] === '[') break;

    const keyPath = readTomlKeyPath(src, i);
    if (!keyPath || src[keyPath.next] !== '=') {
      i = skipToNextLine(src, i);
      continue;
    }
    i = skipInlineWs(src, keyPath.next + 1);

    if (keyPath.segments.length === 1 && keyPath.segments[0] === 'description') {
      if (found !== null) return null;
      const str = readTomlString(src, i);
      if (!str) return null;
      const tail = skipInlineWs(src, str.next);
      const validLineEnd = tail >= src.length
        || src[tail] === '\n'
        || (src[tail] === '\r' && src[tail + 1] === '\n')
        || src[tail] === '#';
      if (!validLineEnd) {
        return null;
      }
      found = str.value;
      i = skipToNextLine(src, tail);
    } else {
      i = skipTomlValue(src, i);
    }
  }
  return found;
}

// ─── Loader ───────────────────────────────────────────────────────────────────

function loadCommands({ dir, ext }) {
  if (!fs.existsSync(dir)) return {};
  return Object.fromEntries(
    fs.readdirSync(dir)
      .filter(f => f.endsWith(ext))
      .map(f => {
        const stem = path.basename(f, ext);
        const full = path.join(dir, f);
        try {
          const desc = ext === '.md' ? descriptionFromMd(full) : descriptionFromToml(full);
          return [stem, desc];
        } catch (e) {
          console.log(`  ✗  ${stem} — cannot read file: ${e.message}`);
          return [stem, null];
        }
      })
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

function main() {
  const byTool = {
    claude:      loadCommands(DIRS.claude),
    gemini:      loadCommands(DIRS.gemini),
    antigravity: loadCommands(DIRS.antigravity),
  };

  // Canonical command list: use Claude stems as the reference.
  // Map each Claude stem to its TOML equivalent for lookup.
  const claudeStems = Object.keys(byTool.claude).sort();
  const allTomlStems = new Set([
    ...Object.keys(byTool.gemini),
    ...Object.keys(byTool.antigravity),
  ]);
  const allCanonicalStems = new Set([
    ...claudeStems,
    ...[...allTomlStems].map(s => NAME_MAP_REVERSE[s] ?? s),
  ]);

  let errors = 0;

  // ── Parity check ────────────────────────────────────────────────────────────
  console.log('Checking command parity...');

  // Commands in Claude not found in TOML dirs
  for (const stem of claudeStems) {
    const tomlStem = NAME_MAP[stem] ?? stem;
    const missing  = [];
    if (!(tomlStem in byTool.gemini))      missing.push('.gemini/commands');
    if (!(tomlStem in byTool.antigravity)) missing.push('commands');
    if (missing.length) {
      console.log(`  ✗  ${stem} — missing in: ${missing.join(', ')}`);
      errors++;
    } else {
      console.log(`  ✓  ${stem}${stem !== tomlStem ? ` (${tomlStem} in toml dirs)` : ''}`);
    }
  }

  // Commands in TOML dirs not found in Claude
  for (const stem of [...allTomlStems].sort()) {
    const claudeStem = NAME_MAP_REVERSE[stem] ?? stem;
    if (!(claudeStem in byTool.claude)) {
      console.log(`  ✗  ${stem} — present in toml dirs but missing in .claude/commands`);
      errors++;
    }
  }

  // ── Claude frontmatter validity ─────────────────────────────────────────────
  // Only the .md directory. The TOML files are parsed with Python's tomllib
  // (and checked for a string `prompt`) by the "Parse TOML command files" step in
  // .github/workflows/test-plugin-install.yml.
  console.log('\nChecking Claude command frontmatter...');

  for (const stem of claudeStems) {
    const full = path.join(DIRS.claude.dir, `${stem}${DIRS.claude.ext}`);
    let yamlErrors = [];
    try {
      yamlErrors = frontmatterYamlErrors(fs.readFileSync(full, 'utf8'));
    } catch (e) {
      console.log(`  ✗  ${stem} — cannot read file: ${e.message}`);
      errors++;
      continue;
    }
    if (yamlErrors.length === 0) {
      console.log(`  ✓  ${stem}`);
      continue;
    }
    console.log(`  ✗  ${stem}`);
    for (const message of yamlErrors) {
      console.log(`       ${message}`);
      errors++;
    }
  }

  // ── Description sync check ──────────────────────────────────────────────────
  console.log('\nChecking description sync...');

  for (const claudeStem of claudeStems) {
    const tomlStem   = NAME_MAP[claudeStem] ?? claudeStem;
    const descClaude = byTool.claude[claudeStem];
    const descGemini = byTool.gemini[tomlStem];
    const descAgy    = byTool.antigravity[tomlStem];

    const malformed = [
      ['.claude/commands', byTool.claude, claudeStem],
      ['.gemini/commands', byTool.gemini, tomlStem],
      ['commands/', byTool.antigravity, tomlStem],
    ].filter(([, commands, stem]) => Object.prototype.hasOwnProperty.call(commands, stem) && commands[stem] == null);

    if (malformed.length) {
      console.log(`  ✗  ${claudeStem}`);
      for (const [toolDir, , stem] of malformed) {
        console.log(`       ${toolDir}/${stem} — missing or malformed description`);
      }
      errors++;
      continue;
    }

    if (descClaude == null || descGemini == null || descAgy == null) {
      // Missing file already flagged by parity check
      continue;
    }

    const allMatch = descClaude === descGemini && descGemini === descAgy;

    if (allMatch) {
      console.log(`  ✓  ${claudeStem}`);
    } else {
      console.log(`  ✗  ${claudeStem}`);
      console.log(`       .claude:      ${descClaude}`);
      console.log(`       .gemini:      ${descGemini}`);
      console.log(`       commands/:    ${descAgy}`);
      errors++;
    }
  }

  const status = errors > 0 ? 'FAILED' : 'PASSED';
  console.log(`\n${allCanonicalStems.size} commands checked — ${errors} error(s) — ${status}`);

  if (errors > 0) process.exit(1);
}

main();
