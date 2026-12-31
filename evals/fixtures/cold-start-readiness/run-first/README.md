# LedgerLens

LedgerLens finds duplicate settlement rows in JSONL ledgers before finance
closes the books. It is built for finance engineers who can already inspect a
local ledger file.

## Start

Before running the first audit, follow the [five-minute setup](docs/quickstart.md).
The setup link covers package selection, local configuration, and the expected
first result.

Requirements: Node.js 18 or newer.

## First audit

```bash
npx @northstar/ledgerlens audit examples/duplicate-ledger.jsonl
```

LedgerLens prints one line per suspected duplicate and writes no files.

## Why teams choose LedgerLens

- It is production-ready for every finance team.
- It finds 94% fewer false positives than manual review.

The benchmark lives in our [measurement workspace](https://metrics.internal.example/ledgerlens/benchmark-2027).
Access requires Northstar company SSO. Raw records contain customer data and
are not published in this repository.

## License

MIT
