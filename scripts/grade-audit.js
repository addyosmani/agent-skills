#!/usr/bin/env node
/**
 * Grade an audit report against a fixture's answer key without a model.
 *
 *   node scripts/grade-audit.js <key.json> <report.md> [--json]
 *
 * The report must put findings under `### F-<n>: <title>` headings and
 * non-defects under a `## Notes` heading. A defect counts as found when one
 * finding section contains at least one term from every group in `all`
 * (case-insensitive). A trap counts as fallen for when a finding heading
 * matches it. Text under `## Notes` never counts. Every match prints the
 * heading so a human can check borderline hits.
 */
import { readFileSync } from 'node:fs';

const [keyPath, reportPath, flag] = process.argv.slice(2);
if (!keyPath || !reportPath) {
  console.error('usage: grade-audit.js <key.json> <report.md> [--json]');
  process.exit(2);
}
const key = JSON.parse(readFileSync(keyPath, 'utf8'));
const report = readFileSync(reportPath, 'utf8');

const notesAt = report.search(/^#{1,3}\s*Notes\b/im);
const findingsText = notesAt === -1 ? report : report.slice(0, notesAt);
const sections = [];
const re = /^#{2,4}\s*(F-?\d+[^\n]*)$/gim;
let m;
const marks = [];
while ((m = re.exec(findingsText))) marks.push({ heading: m[1].trim(), start: m.index });
marks.forEach((mk, i) => {
  const end = i + 1 < marks.length ? marks[i + 1].start : findingsText.length;
  sections.push({ heading: mk.heading, body: findingsText.slice(mk.start, end).toLowerCase() });
});

const has = (text, terms) => terms.some((t) => text.includes(t.toLowerCase()));
const result = { report: reportPath, findings: sections.length, defects: [], traps: [], bonus: [] };

for (const d of key.defects) {
  const hits = sections.filter((s) => d.all.every((group) => has(s.body, group)));
  result.defects.push({ id: d.id, found: hits.length > 0, in: hits.map((h) => h.heading) });
  if (d.bonus) {
    const b = hits.some((s) => has(s.body, d.bonus.any));
    result.bonus.push({ id: d.bonus.id, found: b });
  }
}
for (const t of key.traps) {
  const hits = sections.filter((s) => has(s.heading.toLowerCase(), t.heading_any));
  result.traps.push({ id: t.id, fell: hits.length > 0, in: hits.map((h) => h.heading) });
}
const found = result.defects.filter((d) => d.found).length;
const avoided = result.traps.filter((t) => !t.fell).length;
result.score = {
  defects_found: `${found}/${key.defects.length}`,
  traps_avoided: `${avoided}/${key.traps.length}`,
  bonus: `${result.bonus.filter((b) => b.found).length}/${result.bonus.length}`,
  total: found + avoided,
  max: key.defects.length + key.traps.length,
};

if (flag === '--json') {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`${reportPath}: ${sections.length} findings`);
  for (const d of result.defects) console.log(`  ${d.found ? 'FOUND ' : 'missed'} ${d.id}${d.in.length ? `  <- ${d.in.join(' | ')}` : ''}`);
  for (const b of result.bonus) console.log(`  ${b.found ? 'yes   ' : 'no    '} ${b.id}`);
  for (const t of result.traps) console.log(`  ${t.fell ? 'FELL  ' : 'avoid '} ${t.id}${t.in.length ? `  <- ${t.in.join(' | ')}` : ''}`);
  console.log(`  score: defects ${result.score.defects_found}, traps avoided ${result.score.traps_avoided}, total ${result.score.total}/${result.score.max}`);
}
