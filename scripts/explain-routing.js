#!/usr/bin/env node
/**
 * explain-routing.js — explain how the deterministic Tier 2 router scores a prompt.
 *
 * `run-evals.js` reports pass/fail and rank numbers, which is enough for CI but
 * not enough when tuning a skill description. This CLI uses the exact same
 * tokenizer, corpus, and cosine ranker exported by run-evals.js and prints the
 * ranking with each skill's highest-contributing prompt terms.
 *
 * Usage:
 *   node scripts/explain-routing.js "<prompt>" [--top <n>] [--all] [--json]
 *
 * The contribution for term t is (queryWeight[t] * skillWeight[t]) / (||query|| * ||skill||).
 * Those contributions sum to the displayed cosine score. Unmatched tokens are
 * listed too: they contribute zero to every skill but still enlarge the query
 * norm, which lowers every score.
 *
 * Exit codes: 0 = explained, 1 = invalid invocation or unreadable skills.
 */

'use strict';

const {
  loadSkills,
  buildCorpus,
  rankSkills,
  tokenize,
  termFreq,
  vec,
} = require('./run-evals');

const DEFAULT_TOP = 5;
const TEXT_TERMS = 4;

function usage() {
  return [
    'Usage: node scripts/explain-routing.js "<prompt>" [--top <n>] [--all] [--json]',
    '',
    'Explains how the deterministic Tier 2 router ranks skills for one prompt.',
    '',
    'Options:',
    '  --top <n>   Show the top n skills (default 5); cannot be combined with --all',
    '  --all       Show every skill in the catalog',
    '  --json      Print a machine-readable document instead of a table',
    '  -h, --help  Show this help',
    '',
    'Examples:',
    '  node scripts/explain-routing.js "Review this pull request before I merge it"',
    '  node scripts/explain-routing.js "stop the agent skipping tests" --top 3 --json',
  ].join('\n');
}

function parseArgs(args) {
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    return { help: true };
  }

  const options = { prompt: null, top: DEFAULT_TOP, topSeen: false, all: false, json: false };
  const seenBooleans = new Set();
  let positionalOnly = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!positionalOnly && arg === '--') {
      positionalOnly = true;
      continue;
    }
    if (!positionalOnly && arg.startsWith('-')) {
      if (arg === '--all' || arg === '--json') {
        if (seenBooleans.has(arg)) throw new Error(`Duplicate option: ${arg}`);
        seenBooleans.add(arg);
        if (arg === '--all') options.all = true;
        else options.json = true;
        continue;
      }
      if (arg === '--top') {
        if (options.topSeen) throw new Error('Duplicate option: --top');
        options.topSeen = true;
        const raw = args[++i];
        if (raw === undefined || !/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
          throw new Error('--top must be a positive integer');
        }
        options.top = Number(raw);
        continue;
      }
      throw new Error(`Unknown option: ${arg}`);
    }

    if (options.prompt !== null) {
      throw new Error('Unexpected argument: pass the prompt as one quoted argument');
    }
    options.prompt = arg;
  }

  if (options.all && options.topSeen) throw new Error('--top cannot be combined with --all');
  if (options.prompt === null || !options.prompt.trim()) throw new Error('A non-empty prompt is required');
  return options;
}

function explainPrompt(prompt, { top = DEFAULT_TOP, all = false } = {}) {
  let skills;
  try {
    skills = loadSkills();
  } catch (error) {
    if (error.code === 'ENOENT') skills = [];
    else throw error;
  }
  const corpus = buildCorpus(skills);
  const ranking = rankSkills(prompt, corpus);

  const queryTokens = tokenize(prompt);
  const uniqueTokens = [...new Set(queryTokens)];
  const queryVec = vec(termFreq(queryTokens), corpus.idf);
  let queryNorm = 0;
  for (const weight of queryVec.values()) queryNorm += weight * weight;
  queryNorm = Math.sqrt(queryNorm);

  const vocabulary = new Set();
  for (const tf of corpus.docs.values()) {
    for (const term of tf.keys()) vocabulary.add(term);
  }
  const unmatchedTokens = uniqueTokens.filter((term) => !vocabulary.has(term));

  const limit = all ? ranking.length : Math.min(top, ranking.length);
  const rows = ranking.slice(0, limit).map(({ name, score }, index) => {
    const docVec = vec(corpus.docs.get(name), corpus.idf);
    let docNorm = 0;
    for (const weight of docVec.values()) docNorm += weight * weight;
    docNorm = Math.sqrt(docNorm);

    const terms = [];
    for (const [term, queryWeight] of queryVec) {
      const documentWeight = docVec.get(term);
      if (!documentWeight || !queryNorm || !docNorm) continue;
      const contribution = (queryWeight * documentWeight) / (queryNorm * docNorm);
      if (contribution > 0) {
        terms.push({ term, contribution, queryWeight, documentWeight });
      }
    }
    terms.sort((a, b) => b.contribution - a.contribution || a.term.localeCompare(b.term));

    return { rank: index + 1, skill: name, score, terms };
  });

  return {
    prompt,
    tokens: uniqueTokens,
    unmatched_tokens: unmatchedTokens,
    total_skills: ranking.length,
    rankings: rows,
  };
}

function formatText(result) {
  const lines = [];
  lines.push(`Prompt: ${result.prompt}`);
  lines.push(`Tokens: ${result.tokens.length ? result.tokens.join(', ') : '(none after stopword and length filtering)'}`);
  lines.push(
    `Unmatched tokens (in no skill name or description): ${
      result.unmatched_tokens.length ? result.unmatched_tokens.join(', ') : 'none'
    }`,
  );
  lines.push('');

  const rankWidth = Math.max(1, String(result.rankings.length).length);
  const skillWidth = Math.max(5, ...result.rankings.map((row) => row.skill.length));

  lines.push(
    `${'Rank'.padEnd(rankWidth)}  ${'Skill'.padEnd(skillWidth)}  ${'Score'.padEnd(6)}  Top matching terms (contribution)`,
  );
  for (const row of result.rankings) {
    const topTerms = row.terms.slice(0, TEXT_TERMS)
      .map((term) => `${term.term} (${term.contribution.toFixed(3)})`)
      .join(', ') || '(no shared terms)';
    lines.push(
      `${String(row.rank).padEnd(rankWidth)}  ${row.skill.padEnd(skillWidth)}  ${row.score.toFixed(3).padEnd(6)}  ${topTerms}`,
    );
  }

  if (result.rankings.length < result.total_skills) {
    lines.push('');
    lines.push(
      `Showing ${result.rankings.length} of ${result.total_skills} skills. Use --top <n> or --all to see more.`,
    );
  }
  return lines.join('\n');
}

function main(args = process.argv.slice(2)) {
  const options = parseArgs(args);
  if (options.help) {
    console.log(usage());
    return 0;
  }

  const result = explainPrompt(options.prompt, { top: options.top, all: options.all });
  if (result.total_skills === 0) throw new Error('No skills found under skills/');
  console.log(options.json ? JSON.stringify(result, null, 2) : formatText(result));
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`explain-routing: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { parseArgs, explainPrompt, formatText };
