#!/usr/bin/env node

const fs = require('node:fs');

const input = process.argv[3];

if (!input) {
  console.error('Usage: ledgerlens audit <ledger.jsonl>');
  process.exit(2);
}

const rows = fs.readFileSync(input, 'utf8').trim().split('\n').map(JSON.parse);
const seen = new Set();

for (const row of rows) {
  if (seen.has(row.settlement_id)) {
    console.log(`duplicate: ${row.settlement_id}`);
  }
  seen.add(row.settlement_id);
}
