# Phase 2 Workflows: Codify & Prove

Detailed automation workflows for converting recurring review comments into deterministic engineering invariants (`Codify`) and generating verifiable evidence for every acceptance criterion and invariant (`Prove`).

---

## 1. CODIFY — Convert Repeated Review Comments Into Rules

Repeated code review comments and recurring `CODING-STANDARDS.md` / `GLOSSARY.md` violations are unwritten engineering rules. Extract non-negotiable guardrails into versioned invariants and promote them to deterministic checks wherever practical (while keeping general idiomatic guidance in `CODING-STANDARDS.md` and domain definitions in `GLOSSARY.md`).

### A. Mine & Distill Pipeline (6 Steps)

When mining historical PR comments, bug reports, security findings, or repeated developer corrections:

1. **Mine:** Collect historical review comments and corrections (from PR history, issue tracker, or user-provided excerpts — never fabricate history if inaccessible).
2. **Extract:** Pull out concrete, actionable findings.
3. **Classify** every finding into one of five buckets:
   - `Bugs / Correctness`
   - `Engineering Rules` *(primary target for invariants)*
   - `Noise / Unnecessary comments` *(drop)*
   - `Nice-to-have improvements` *(drop or backlog)*
   - `Architectural or product decisions` *(route to `decisions/DEC-*`, not invariants)*
4. **Reduce:** Discard noise, one-off style preferences, and non-repeatable comments.
5. **Merge:** Combine overlapping or duplicate findings into a single canonical rule.
6. **Distill:** Write a clear, plain-English invariant in `.engineering/invariants/registry.md` (and optionally add `.engineering/invariants/INV-<NNN>-<slug>.md` with `[[wikilinks]]` only when a rule needs extended rationale or code examples).

### B. Invariant Schema (Required Fields)

Every invariant in `.engineering/invariants/registry.md` must specify:

| Field | Description |
|---|---|
| `Rule ID` | Stable identifier (e.g., `INV-001`) |
| `Name` | Short imperative title (e.g., `Outbound HTTP requests set a timeout`) |
| `Description` | Plain-English statement of what must always hold |
| `Scope` | Where/when it applies (glob, layer, service, or repo-wide) |
| `Verification` | Deterministic check (lint/AST/script/test) or AI-assisted check |
| `Provenance` | Origin (e.g., PR numbers, incident ID, or review comment count) |
| `Owner` | Named human or team responsible for maintaining/deprecating it |
| `Severity` | `Blocker` / `High` / `Medium` |
| `Status` | `Proposed` → `Shadow` → `Active` → `Deprecated` |

### C. Deterministic Check Promotion (3-Stage Lifecycle)

Prefer deterministic verification (ESLint, TypeScript/compiler rules, `ast-grep` / Semgrep, custom scripts, unit/architecture tests, CI checks) over repeatedly asking an LLM to check the same rule. Keep AI-based verification only for rules that cannot reasonably be expressed deterministically.

Promote generated checks through three mandatory stages:

1. **`Proposed`:** Author/AI drafts the deterministic check alongside test fixtures (true positive + true negative cases).
2. **`Shadow`:** Run the check in non-blocking mode and compare its findings against the plain-English invariant to measure false positives/negatives.
3. **`Active` (Promoted):** After human owner sign-off and acceptable precision, enable as an enforced check in CI/local verification.

> **Never** auto-promote an unverified generated rule directly to `Active`, and **never** modify production code just to satisfy a noisy or questionable invariant — fix or deprecate the rule instead.

---

## 2. PROVE — Generate Evidence That Changes Work

Never accept "it works" without proof. Derive a verification plan directly from **Acceptance Criteria** and applicable **Invariants**, execute it on the exact target commit, and attach observed results.

### Verification Plan Workflow

1. Read every `AC-*` from `.engineering/changes/CHG-<id>.md`.
2. Identify every applicable `INV-*` from `.engineering/invariants/registry.md` alongside documented conventions in `CODING-STANDARDS.md` and `GLOSSARY.md` (plus `AGENTS.md` / `CLAUDE.md`).
3. Map each `AC-*` and `INV-*` to a concrete verification method using the repository's own tooling.
4. Confirm a clean working tree matching `HEAD` (`git status --short` empty).
5. Execute each check and capture concrete output/artifacts.
6. Report `PASS`, `FAIL`, or `NOT RUN` (with explicit reason for any `NOT RUN`).
7. If any check fails, iterate back to implementation or `Debate` — do not bury failures.

### Evidence Categories (Match to Change Type)

| Category | When Required | Concrete Proof |
|---|---|---|
| **Automated tests** | Always for logic/behavior changes | Unit, integration, E2E, or regression test command + summary output |
| **Browser / UI** | Any UI, layout, CSS, or client interaction change | Before/after screenshots and/or DOM snapshots (`agent-browser` or `browser-testing-with-devtools`), zero console errors |
| **API / HTTP** | Endpoint, webhook, auth, or rate-limit changes | Request/response payloads, status codes, headers (e.g., `101 requests → 429 on 101st with Retry-After`) |
| **Code-level / Static** | Always | Deterministic invariant checks, type-checker, linter, AST/Semgrep checks, build output |
| **Runtime** | Performance, DB, or operational changes | Query plans, logs, traces, latency/memory measurements |

### Per-Item Evidence Contract

Each verified criterion or invariant must record:
- **What** was tested (`AC-*` / `INV-*`)
- **How** it was tested (exact command, probe, or browser action)
- **Expected vs. Actual** observed result
- **Status** (`PASS` / `FAIL` / `NOT RUN`) and **Evidence reference** (log snippet, DOM snapshot excerpt, or PR attachment; stage raw binary screenshots in gitignored `.engineering/.artifacts/` rather than committing PNG bloat into Git history unless the repo explicitly opts in)
- **Limitations** (anything not covered by the environment)

> **Hard safety rule:** Never fabricate screenshots, logs, or passing test output. If an environment limitation blocks execution, mark `NOT RUN` and explain why.
