---
name: pull-request-workflow
description: Authors evidence-backed pull requests with structured intent, acceptance criteria, decisions, invariant checks, visual/runtime proof, and an audit trail. Use when opening, updating, or preparing a pull request (PR) for human review, especially when UI screenshots, DOM snapshots, or per-criterion verification evidence are needed.
---

# Pull Request Workflow

## Overview

Turn completed work into a self-contained, reviewable pull request that proves *why* the change exists, *what* was verified, *which* decisions need human judgment, and *whether* every team invariant holds. Reviewers should be able to verify every verdict from attached evidence rather than trusting prose claims.

## When to Use

- Opening or updating a pull request for review
- Packaging completed feature, bugfix, or refactor work with proof
- Attaching before/after screenshots, DOM snapshots, or test output to a PR
- Checking a branch against recurring review-comment invariants before requesting review

**NOT for:**
- Git branching, atomic commit splitting, or release tagging (use `git-workflow-and-versioning`)
- Conducting a five-axis code review of someone else's PR (use `code-review-and-quality`)

## Verify With What the Project Has

Run the project's own test, type-check, lint, and browser-verification tools on the exact commit being pushed (`git rev-parse HEAD`). Do not fabricate screenshots or claim checks passed without real output; mark any check you could not run as `NOT RUN` with the reason.

## Process

Complete all six stages before opening or updating the PR:

### Step 1: Capture Intent

State in 1–2 sentences what the change is for, distilled from the user's request, issue, or spec — not a list of edited filenames.

- Quote or paraphrase the user's actual goal (e.g., *"Stop retry storms from taking down webhook delivery."*).
- Link the originating issue, spec, or plan if one exists.

### Step 2: Check Acceptance Criteria One by One

List every requirement that defines "done" and verify each one individually against the current branch:

- Mark each item `PASS`, `FAIL`, or `NOT RUN`.
- Do not bundle multiple criteria into a single "works as expected" bullet.
- If any required criterion is `FAIL`, fix it before opening the PR (or open as a draft and state what is blocked).

### Step 3: Surface Decisions (Resolved vs. Open)

Separate choices made during implementation from choices still waiting on the reviewer:

- **Resolved:** Decisions the agent/author made, with one-line rationale and tradeoffs considered.
- **Open for reviewer:** Ambiguous product, UX, or architecture choices that need explicit human sign-off (e.g., *"One rate limit for every plan, or per-tier limits?"*).

### Step 4: Check Invariants (Rules from Past Review Comments)

Check the diff against the repository's recurring review rules so the same review comment never has to be written twice:

1. Read project invariant/rule sources if present: `INVARIANTS.md`, `AGENTS.md`, `CLAUDE.md`, or `.github/pull_request_template.md`.
2. Check every applicable invariant against the diff (`PASS` or `FAIL`, citing the rule source).
3. Fix any `FAIL` before opening the PR, or call it out explicitly at the top of the PR if a documented exception is requested.

### Step 5: Gather Evidence for Every Verdict

Every claim in the PR must be backed by concrete proof captured on a clean working tree (`git status --short` empty, matching PR `HEAD`):

- **UI, layout, or client behavior changes:** Capture **before/after screenshots** and/or **DOM snapshots** using `agent-browser` or `browser-testing-with-devtools` (Chrome DevTools MCP), and confirm zero console errors.
- **Logic, API, or backend changes:** Include exact test/probe commands and real output (e.g., unit/integration test results, type-check output, or live request/response proof like `101 requests → 429 on 101st with Retry-After`).
- **Scope proof:** Note what was intentionally *not* touched when scope boundaries matter.

### Step 6: Record the Audit Trail

Include a compact lifecycle trail at the bottom of the PR body so the path from intent to deploy is traceable in one glance:

- **Intent:** Captured (link to issue/spec/chat summary)
- **Verified:** Commit SHA + checks run (`PASS` / `PARTIAL`)
- **Approved:** Pending review (updated on reviewer sign-off)
- **Deployed:** Pending merge/deploy

## PR Body Template

```markdown
## 1. Intent
> "<1–2 sentence goal captured from the user request / issue / spec>"

## 2. Acceptance Criteria
- [x] <Criterion 1> — **PASS** (see Evidence)
- [x] <Criterion 2> — **PASS** (see Evidence)

## 3. Decisions
- **Resolved:** <Choice made> — <brief rationale>
- **Needs your decision:** <Open question / tradeoff for reviewer>

## 4. Invariants
| Rule | Source | Status |
|---|---|---|
| <Invariant checked> | `AGENTS.md` / `INVARIANTS.md` / past review | PASS / FAIL |

## 5. Evidence
- **UI / Visual (if applicable):** Before/after screenshots or DOM snapshot from `agent-browser` / `browser-testing-with-devtools`; console errors: `0`
- **Verification output:**
  - `<command>` → **PASS** (`<key summary line>`)

## 6. Audit Trail
- Commit: `<short-sha>` (`<branch>` → `<base>`)
- Status: **Intent** ✓ → **Verified** ✓ → **Approved** (pending) → **Deployed** (pending)
```

## See Also

- `skills/git-workflow-and-versioning/SKILL.md` — Atomic commits, PR sizing (~100 lines), and pre-push secret scanning
- `skills/code-review-and-quality/SKILL.md` — Five-axis review rubric and severity labels
- `skills/browser-testing-with-devtools/SKILL.md` — Capturing screenshots, DOM snapshots, and console/network proof
- `references/shared/definition-of-done.md` — Project-wide completion bar

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The diff is self-explanatory; I don't need an Intent or Decisions section" | Diffs show *what* changed, not *why* or what tradeoffs were rejected. Reviewers waste time reverse-engineering intent. |
| "Unit tests passed, so I don't need screenshots or a DOM snapshot" | Unit tests miss CSS regressions, layout shifts, hydration bugs, and broken focus states. Visual changes need visual proof. |
| "I ran the tests a few edits ago" | Stale output does not prove the pushed `HEAD` works. Re-run on the final commit. |
| "We don't have an `INVARIANTS.md`, so I'll skip the Invariants check" | Check `AGENTS.md`, `CLAUDE.md`, and recent review conventions — project rules almost always exist there. |
| "I'll just pick one option for the ambiguous requirement and not mention it" | Silent product/architecture assumptions create rework after merge. Surface open decisions explicitly. |

## Red Flags

- PR body lists changed files without stating the user's intent
- UI changes opened with no before/after screenshot, DOM snapshot, or live browser check
- Acceptance criteria checked off without corresponding command output or proof
- Known invariant violation hidden or omitted from the PR body
- Evidence captured from a dirty working tree or an older commit than PR `HEAD`

## Verification

Before requesting review on the PR, confirm:

- [ ] Intent is stated clearly in 1–2 sentences matching the user request or spec
- [ ] Every acceptance criterion is listed and individually verified (`PASS` / `FAIL` / `NOT RUN`)
- [ ] Both resolved decisions and open reviewer decisions are explicitly documented
- [ ] Repo invariants (`INVARIANTS.md`, `AGENTS.md`, `CLAUDE.md`) were checked against the diff
- [ ] Concrete evidence (screenshots/DOM snapshots for UI changes, real command output for code changes) is attached from the pushed `HEAD` commit
- [ ] Audit trail includes the exact commit SHA, branch/base, and current lifecycle stage
