# Evidence for Completion Claims

A completion claim ("tests pass", "no regressions", "ready to ship") is only as good as what backs it. Prose hides that support. A short claims ledger shows it: one entry per claim, tagged by the evidence that supports it.

`shipping-and-launch` and `code-review-and-quality` both use this reference. The author writes the ledger when closing a task or a release. The reviewer checks it.

## Tags

| Tag | Meaning | What must be present |
|---|---|---|
| **VERIFIED** | A receipt exists. | The exact check and its observed result: command and output, CI run and conclusion, screenshot, or file and line. |
| **INFERRED** | The claim follows from indirect evidence. | The observed fact and the reasoning that connects it to the claim. |
| **ASSERTED** | No evidence supports the claim. | Nothing. The claim rests on confidence, habit, or memory. |

## Rules

- A claim is VERIFIED only when its receipt is in the record. Confidence does not make a claim VERIFIED. With no recorded check and output, the claim is ASSERTED.
- One claim, one predicate. Write the check that decides it: "`npm test` exits 0", not "tests pass".
- Read the receipt, not its summary. "All green" is a summary; the command line and its exit code are the receipt.
- Never close a task with ASSERTED claims against its acceptance criteria. Verify them, or write "could not verify X because Y".
- Keep the ledger small. Cover the acceptance criteria with a few checks; do not copy the transcript.
- A passing check proves its predicate, not that the predicate tests the right thing. Whether the chosen check fits the criterion stays a human judgment.

## Format

```markdown
Claim:        Unit tests pass
Predicate:    `npm test` exits 0
Tag:          VERIFIED
Receipt:      `npm test` → "42 passing (1.2s)", exit 0

Claim:        Import of old invoices still works
Predicate:    `npm test -- invoice-import` exits 0
Tag:          INFERRED
Reasoning:    the change only renames a helper; the full suite above passed

Claim:        No visual regressions on mobile Safari
Predicate:    manual check in Mobile Safari
Tag:          ASSERTED
Gap:          not tested; could not verify because no Safari device is available
```

## In Review

Read the author's verification story as a ledger:

- An untagged claim is ASSERTED. "Tests pass" with no command and output is not evidence.
- Ask for the missing receipt before you accept the claim. If the receipt cannot be produced, record the gap in the review.
- Check the predicate, not only the tag. A green command that does not exercise the acceptance criterion does not verify it.
- Name the ref you checked and the verification limits in the review.

## In Shipping

Before a release, every checked gate needs a receipt. Treat a box checked without a receipt as unchecked.

- Tag each gate result.
- List ASSERTED items as known risks or blockers before a go decision.
- A gap that cannot close before launch is a named risk with an owner, not a silent pass.
