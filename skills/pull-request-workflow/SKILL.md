---
name: pull-request-workflow
description: Runs a repository-aware, stack-agnostic engineering review and PR workflow (Argue, Capture, Codify, Prove, Debate, Own) with persistent records, invariant checks, and concrete visual/runtime evidence. Use when planning, verifying, or opening a pull request (PR) for human review, capturing intent and acceptance criteria, recording agent/human decisions, or attaching screenshots, DOM snapshots, and command proof.
---

# Pull Request Workflow

## Overview

Shift human review away from line-by-line diff reading toward reviewing **Intent**, **Acceptance Criteria**, **Decisions**, **Invariants**, and **Evidence** — backed by persistent, version-controlled records that outlive individual PRs.

This skill is **reusable and stack-agnostic**: it inspects the target repository first and adapts to whatever language, framework, test runner, linter, browser tool, and agent orchestration exist there.

## When to Use

- Opening or updating a pull request with structured proof and decision context
- Running pre-implementation Author vs. Challenger review (`Argue`) before writing or finalizing code
- Capturing live session intent, acceptance criteria, and durable decisions (`Capture` & `Debate`)
- Verifying a branch against repo invariants and attaching screenshots, DOM snapshots, or test output (`Prove`)

**NOT for:**
- Git branching, atomic commit splitting, or semantic versioning (use `git-workflow-and-versioning`)
- Conducting a standalone five-axis code review of someone else's PR (use `code-review-and-quality`)

## Verify With What the Project Has

Discover and reuse the target repository's own test runner, type-checker, linter, CI scripts, and browser automation tools. Never assume a specific language, framework, or multi-agent runtime without checking first; never claim unexecuted checks passed.

## Modes

Choose the lightest mode that fits the change while preserving the same concepts:

- **Mode A — Full Engineering Review:** New features, architectural changes, security-sensitive work, or multi-file PRs. Run all steps and persist records under `.engineering-review/`.
- **Mode B — Targeted Review:** Small bugfixes or narrowly scoped changes. Run `Discover → Capture → targeted Argue/Invariants → Prove → PR Body` (skip creating standalone `DEC-*` files unless a real trade-off or risk was accepted).

## Process

### Step 0: Discover Repository Context (Stack-Agnostic)

Before creating records or running checks, inspect the target repository to detect:
1. **Language, framework & architecture:** Manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, etc.) and directory boundaries.
2. **Existing rules & records:** `.engineering-review/`, `INVARIANTS.md`, `AGENTS.md`, `CLAUDE.md`, `.github/pull_request_template.md`, ADRs. Reuse existing conventions; never invent duplicate rule systems.
3. **Verification tools:** Test runners, type-checkers, linters, and browser tools (`agent-browser`, Chrome DevTools MCP, Playwright).
4. **Agent orchestration:** Check whether independent subagents are available; if not, fall back explicitly to a single-agent adversarial critique pass.

### Step 1: Capture — Intent & Acceptance Criteria

Create `.engineering-review/changes/CHG-<id>.md` (using `references/record-templates.md`) and record:
- **Intent (WHY):** 1–2 sentences from the user request, issue, or spec. Never silently replace original intent.
- **Acceptance Criteria (HOW):** Individually testable behavioral criteria (Given/When/Then where helpful). Update as requirements evolve and log `Requirement Changes` and `Unresolved Questions`.

See `references/argue-capture-debate.md#1-capture--preserve-intent--acceptance-criteria`.

### Step 2: Argue — Pre-Implementation Challenge

Challenge the proposed implementation before a PR exists:
- **Author** defends the approach, trade-offs, and risks.
- **Challenger** actively hunts for bugs, edge cases, complexity, missing acceptance criteria, and simpler alternatives (independent subagent when available; explicit adversarial pass otherwise).
- Record every meaningful disagreement in the change record with an outcome: `Accepted`, `Fixed`, `Accepted Risk`, `Deferred`, or `Human Decision Required`.

See `references/argue-capture-debate.md#2-argue--multi-agent-pre-implementation-challenge`.

### Step 3: Codify — Check & Evolve Invariants

Check the diff against all applicable rules in `.engineering-review/invariants/registry.md` (and `INVARIANTS.md`, `AGENTS.md`, or `CLAUDE.md`):
- Record `PASS` or `FAIL` per invariant with its rule ID, source, and owner.
- Fix violations before opening the PR, or escalate an explicit exception request to the rule owner.
- When recurring review comments surface a new rule, log it in `.engineering-review/invariants/registry.md` as `Proposed` and promote deterministic checks through `Proposed → Shadow → Active` (never auto-promote unverified checks).

See `references/codify-and-prove.md#1-codify--convert-repeated-review-comments-into-rules`.

### Step 4: Prove — Generate Evidence for Every Verdict

Derive a verification plan from every `AC-*` and applicable `INV-*` and execute it on a clean checkout matching PR `HEAD` (`git status --short` empty, exact `git rev-parse --short HEAD`):
- **UI / visual / layout changes:** Capture before/after **screenshots** and/or **DOM snapshots** via `agent-browser` or `browser-testing-with-devtools`, and confirm zero console errors.
- **Logic / API / backend changes:** Run the repo's real tests, deterministic invariant checks, type-checks, linters, or live request/response probes and record exact observed outputs.
- Mark anything you could not run as `NOT RUN` with the concrete reason. Never fabricate proof.

See `references/codify-and-prove.md#2-prove--generate-evidence-that-changes-work`.

### Step 5: Debate — Surface Decisions for Human Review

Log durable decisions (from the session, `Argue`, or verification failures) in `.engineering-review/decisions/DEC-<NNN>-<slug>.md` with status `Settled`, `Human Review Required`, `Reopened`, or `Follow-up Required`:
- Never let agents silently settle high-impact product, architecture, or security trade-offs.
- Check existing `.engineering-review/decisions/` before starting new work so past decisions inform future changes (or are explicitly reopened).

See `references/argue-capture-debate.md#3-debate--human-review-of-decisions--permanent-decision-log`.

### Step 6: Own & Publish PR with Audit Trail

Ensure every `Active` invariant and `Accepted Risk` has a named human owner (`.engineering-review/ownership.md`), then assemble the PR body from the change record using the 6-section template in `references/record-templates.md#template-3-pr-body-derived-from-the-change-record` (`Intent`, `Acceptance Criteria`, `Decisions`, `Invariants`, `Evidence`, `Audit Trail`) with the exact commit SHA and lifecycle status (`Intent → Verified → Approved → Deployed`).

See `references/governance-and-ownership.md` (and `references/onboarding.md` when bootstrapping an existing repo).

## See Also

- `references/argue-capture-debate.md` — Phase 1: Author/Challenger, Capture, and Debate protocols
- `references/codify-and-prove.md` — Phase 2: Comment mining, invariant schema, deterministic check promotion, and evidence matrix
- `references/onboarding.md` — Phase 2: Optional existing-repository bootstrap workflow
- `references/governance-and-ownership.md` — Phase 3: Ownership model, Context Debt safeguards, historical decision reuse, and reporting
- `references/record-templates.md` — `.engineering-review/` layout and templates (`CHG-*`, `DEC-*`, `registry.md`, `ownership.md`, PR body)
- `skills/git-workflow-and-versioning/SKILL.md` — Atomic commits, PR sizing, and secret scanning
- `skills/code-review-and-quality/SKILL.md` — Five-axis review rubric and severity labels
- `skills/browser-testing-with-devtools/SKILL.md` — Capturing screenshots, DOM snapshots, and console/network proof
- `references/shared/definition-of-done.md` — Project-wide completion bar

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The diff is self-explanatory; I don't need Intent or Decisions" | Diffs show *what* changed, not *why* or what trade-offs were rejected. Reviewers lose time reverse-engineering intent. |
| "I'll just agree with my own implementation plan" | Unchallenged proposals ship avoidable complexity and missed edge cases. Run a real adversarial challenge. |
| "Unit tests passed, so I don't need screenshots or DOM snapshots" | Unit tests miss CSS regressions, layout shifts, hydration issues, and focus bugs. Visual changes need visual proof. |
| "I'll silently pick one option for an ambiguous requirement" | Silent product/architecture decisions create rework and Context Debt. Escalate as `Human Decision Required`. |
| "I ran the tests a few edits ago" | Stale output does not prove the pushed `HEAD` works. Re-verify on the final commit. |

## Red Flags

- Confusing Intent, Acceptance Criteria, Invariants, Decisions, and Evidence into one unstructured blob
- Silently overwriting original Intent when requirements shift
- Claiming multi-agent review occurred when only a single-agent pass was run
- UI changes opened with no before/after screenshot, DOM snapshot, or live browser check
- Unverified claims or evidence captured from a dirty working tree / stale commit

## Verification

Before requesting human review on a PR, confirm:

- [ ] Repository stack, test tools, rules, and orchestration capabilities were discovered rather than assumed
- [ ] `.engineering-review/changes/CHG-<id>.md` captures Intent (WHY), Acceptance Criteria (HOW), and Argue outcomes
- [ ] Durable or open decisions are logged under `.engineering-review/decisions/DEC-*` with clear `Settled` / `Human Review Required` status
- [ ] Applicable repo invariants were checked and reported honestly (`PASS` / `FAIL`)
- [ ] Every acceptance criterion is backed by real evidence from the pushed `HEAD` commit (including screenshots/DOM snapshots for UI changes)
- [ ] PR body includes all 6 sections and the Audit Trail with exact commit SHA
