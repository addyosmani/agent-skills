---
name: anti-slop-engineering
description: Packages pull requests around verifiable intent, acceptance criteria, trade-offs, invariant checks, and runtime proof instead of raw diff volume. Use when a pull request (PR) needs an accountability and evidence package for human reviewers, when proving a branch satisfies repository invariants and acceptance criteria on clean HEAD, when onboarding an .engineering/ accountability vault, or when running a read-only reliability audit of an existing subsystem that must separate confirmed defects from inferred risks.
---

# Anti-Slop Engineering

## Overview

Package changes so human reviewers evaluate **Intent**, **Acceptance Criteria**, **Decisions**, **Invariants**, and **Evidence** rather than reverse-engineering raw diff volume. Scale artifacts proportionally to the blast radius of the change, reuse the repository's existing governance files first, and persist `.engineering/` vault notes only in repositories that opt into them.

## When to Use

- Opening or updating a pull request that needs verifiable proof, invariant checks, and explicit trade-off accountability
- Proving a branch satisfies behavioral acceptance criteria and standing repository rules on clean `HEAD` before requesting human review
- Bootstrapping an opt-in `.engineering/` knowledge vault, invariant registry, and ownership map (`onboarding` mode)
- Running a read-only reliability audit of an existing subsystem (`audit` mode)

**When NOT to use:**
- Breaking a spec into ordered implementation tasks (use the `planning-and-task-breakdown` skill)
- Cross-examining a single in-flight design claim outside PR packaging (use the `doubt-driven-development` skill)
- Writing standalone module documentation or a standalone ADR (use the `documentation-and-adrs` skill)
- Routine git mechanics: committing, splitting commits, branching, pushing, or opening a PR that needs no evidence package (use the `git-workflow-and-versioning` skill)
- Reviewing someone else's diff or PR across the five quality axes (use the `code-review-and-quality` skill)
- Auditing code for security vulnerabilities (use the `security-and-hardening` skill) or diagnosing one known failure (use the `debugging-and-error-recovery` skill)

## Vault Persistence & Proportional Modes

### Opt-In `.engineering/` Vault Rule

Commit `.engineering/` files to Git **only** when `.engineering/` already exists in the target repository or the user explicitly requests `onboarding` / `.engineering/` persistence:

- **When `.engineering/` is absent** (un-onboarded repositories and external OSS contributions): Keep working notes in untracked session scratch context, reconcile directly with existing repo conventions (`CONSTRAINTS.md`, `docs/decisions/` or `docs/adr/`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `AGENTS.md`, `CLAUDE.md`), and publish a self-contained PR body with zero unsolicited `.engineering/` files and zero `.engineering/` links.
- **When `.engineering/` is present:** Retrieve context progressively starting at `.engineering/INDEX.md`, and respect `.engineering/.gitignore` — teams may gitignore `changes/CHG-*.md` when they prefer Git/PR history for per-change logs while tracking durable `decisions/DEC-*` and `invariants/registry.md`.

### Mode Selection

Pick the lightest mode that matches the change's blast radius:

- **`focused` — Compact Proof (≤ ~30 lines, isolated bugfixes, small improvements with no architectural or product trade-off):** Skip committing `changes/CHG-*.md` and skip multi-table ceremony. Check applicable repository invariants, verify behavior on clean `HEAD`, and emit the compact PR summary (`Intent`, `Evidence` on `<short-sha>`, `Merge Danger`, and `Decisions / Risks` — omitting `Decisions / Risks` entirely when none exist). See `references/record-templates.md#template-3a-compact-focused-pr-body`.
- **`full` — Complete Accountability (new features, multi-file changes, schema/auth/security/architecture work):** Run Steps 0–6 (`Reconcile → Capture → Argue → Codify → Prove → Debate → Own`). Omit empty optional sections (`Requirement Changes`, `Unresolved Questions`, empty dispute tables) so every line in `CHG-*.md` (when tracked) and the PR body carries real signal. See `references/record-templates.md#template-3b-full-pr-body`.
- **Merge Danger decides the mode:** Classify every PR before choosing. A **two-way door** can be reverted cheaply (revert the commit, flip a flag). A **one-way door** cannot: destructive migrations, data deletion, public API or contract removals, published releases, irreversible external calls. **Blast radius** names who or what breaks if the change is wrong. A one-way door, or a blast radius beyond the changed module, always uses `full` mode and routes the merge decision to a human (`human-review-required`), whatever the line count. A `focused` PR is by definition a two-way door with an isolated blast radius.
- **`onboarding` — Opt-In Vault Bootstrap:** Inspect stack boundaries, existing governance docs, and accessible PR review history to propose `.engineering/` foundations (`Proposed` invariants and `human-review-required` decisions) for explicit human sign-off. See `references/workflow-protocols.md#7-onboarding--bootstrap-an-opt-in-engineering-vault`.
- **`audit` — Read-Only Findings Report:** No change is packaged, so skip Steps 1–6 and follow `references/audit-protocol.md`: label the mechanism and the impact separately, sweep documented known gaps, compare decisions across layers, give every finding its trigger conditions, and keep governance commentary out of the report.

## Process

### Step 0: Reconcile Repository Context

Inspect package manifests, verification scripts, and existing governance docs before writing records or PR prose:
1. Locate existing quality bars (`CONSTRAINTS.md`), decision logs (`docs/decisions/`, `docs/adr/`), domain terms (`GLOSSARY.md`), and coding standards (`CODING_STANDARDS.md`, `CONTRIBUTING.md`, `AGENTS.md`, `CLAUDE.md`).
2. If `.engineering/INDEX.md` exists, load it and follow only links touching the active subsystem (`ARCHITECTURE.md`, `invariants/registry.md`, relevant `decisions/DEC-*`), checking `status` and `superseded_by` lineage.
3. Surface any conflict with an active invariant, domain term, coding standard, or settled decision to the user before proceeding.
4. Select `focused`, `full`, `onboarding`, or `audit` mode.

See `references/workflow-protocols.md#1-repository-reconciliation--opt-in-vault-persistence`.

### Step 1: Capture — Intent & Behavioral Criteria

Record **Intent (WHY)** in 1–2 sentences using canonical domain vocabulary from `GLOSSARY.md`, followed by individually testable **Acceptance Criteria (`AC-1`, `AC-2`, …)**. Write `CHG-<id>.md` only in `full` mode when `.engineering/` is active and `changes/` is tracked; otherwise hold working criteria in untracked scratch notes. Log dated `Requirement Changes` or `Unresolved Questions` only when scope actually shifts or ambiguity requires human input.

See `references/workflow-protocols.md#2-capture--intent--behavioral-acceptance-criteria`.

### Step 2: Argue — Fresh-Context Design Challenge (`full` mode & boundary changes)

Follow the `doubt-driven-development` skill to cross-examine the design before finalizing the PR:
- Package `ARTIFACT + CONTRACT` (Intent, `AC-*`, applicable invariants/standards, and proposed diff — stripped of author conclusions) and pass it to a fresh-context Challenger subagent.
- When subagents are unavailable, surface that to the user first and let them run the challenge. As a last resort only, when the user cannot be reached, execute a single boundary-separated critique pass labelled `degraded single-agent self-check` rather than scripting simulated two-agent dialogue.
- When no substantive issue surfaces, record `No substantive objections` in one line. When a genuine dispute exists, record its outcome (`Fixed`, `Accepted`, `Accepted Risk`, `Deferred`, or `Human Decision Required`) with `Decided By` naming `@human-owner` or `human-review-required`. Only `Fixed` and `Accepted` items that stay entirely within documented conventions may cite author rationale; everything else goes to a human.

See `references/workflow-protocols.md#3-argue--fresh-context-pre-implementation-challenge`.

### Step 3: Codify — Verify & Evolve Invariants

Reconcile standing rules with the `constraint-driven-development` skill (`CONSTRAINTS.md`, linter/CI gates, and `.engineering/invariants/registry.md` when present):
- Verify every applicable invariant against the diff (`PASS` / `FAIL`) with its rule source and human owner. Resolve violations before opening the PR, or escalate an exception marked `human-review-required` to the rule owner.
- When recurring review feedback exposes a missing guardrail in an onboarded repo, add it to `.engineering/invariants/registry.md` as `Proposed` and advance deterministic checks through `Proposed → Shadow → Active` with human owner approval.

See `references/workflow-protocols.md#4-codify--invariant-checks--deterministic-promotion`.

### Step 4: Prove — Capture Clean-HEAD Evidence

Verify every `AC-*` and applicable invariant on a clean working tree matching PR `HEAD` (`git status --short` empty; record exact `git rev-parse --short HEAD`):
- **Logic, API & static checks:** Run the project's own test runner, type-checker, linter, build, and request/response probes; record exact commands and observed outputs.
- **UI & browser changes:** Capture before/after screenshots or DOM snapshots and confirm `0` console errors using the `browser-testing-with-devtools` skill, Chrome DevTools MCP, Playwright, or headless browser tooling. Stage binary screenshots in gitignored scratch space for PR attachment unless the repo versions visual snapshots.
- Report unexecutable checks honestly as `NOT RUN (<concrete environment reason>)`.

See `references/workflow-protocols.md#5-prove--clean-head-runtime--static-evidence`.

### Step 5: Debate — Escalate Trade-Offs to Human Authority

Record durable decisions in the repository's established ADR location following the `documentation-and-adrs` skill (`docs/decisions/` or `docs/adr/`), or in `.engineering/decisions/DEC-<NNN>-<slug>.md` when `.engineering/` is active:
- Route every `Accepted Risk`, `Deferred` debt item, invariant exception, and architectural, security, or product trade-off to human review. In a repository ADR, use that skill's `Status: Proposed` until a human accepts it. In a vault `DEC-*` record, use `status: human-review-required` and `approval: agent-recommended`. In both, set `Decided By: human-review-required` (or the approving `@human-owner`).
- In the PR body, follow each decision that needs a human with a collapsed decision brief (situation, before → after, why it matters, options, recommendation) written for a reviewer who has not read the code. See `references/record-templates.md#decision-briefs`.
- Supersede prior `.engineering/decisions/DEC-*` records in place (`status: superseded` + `superseded_by`) so existing GitHub and vault links remain valid.

See `references/workflow-protocols.md#6-debate--own--human-decisions--stewardship`.

### Step 6: Own & Publish Proportional PR Body

1. **Vault hygiene (only when `.engineering/` is active):** Confirm every `Active` invariant and `Accepted Risk` names a human owner in `.engineering/OWNERSHIP.md`, update `INDEX.md` or `ARCHITECTURE.md` only when structural boundaries, active invariants, or durable decisions changed, and keep individual `CHG-*` entries out of `INDEX.md`.
2. **Publish PR body:** State `Merge Danger` (door + blast radius) in every PR body, then emit `Template 3A` (`focused` mode) or `Template 3B` (`full` mode) from `references/record-templates.md`, converting any internal `[[wikilinks]]` into clickable relative Markdown links to tracked repository files.

## See Also

- `references/workflow-protocols.md` — Step-by-step protocols for repository reconciliation, `Capture`, `Argue`, `Codify`, `Prove`, `Debate & Own`, and opt-in `onboarding`
- `references/audit-protocol.md` — Read-only audit protocol: evidence labels, known-gaps sweep, cross-layer decisions, impact preconditions, money and quota checks, report shape
- `references/record-templates.md` — `Template 3A` (focused PR), `Template 3B` (full PR), opt-in `.engineering/` layout, and YAML frontmatter templates
- `references/shared/definition-of-done.md` — Standing completion bar across all changes
- Use the `doubt-driven-development` skill for `ARTIFACT + CONTRACT` adversarial review mechanics
- Use the `constraint-driven-development` skill for establishing `CONSTRAINTS.md` thresholds
- Use the `documentation-and-adrs` skill for standalone ADRs and doc-drift checks
- Use the `browser-testing-with-devtools` skill for live DOM, console, network, and visual verification
- Use the `git-workflow-and-versioning` skill for atomic commit hygiene and release versioning
- Use the `code-review-and-quality` skill when reviewing an existing diff or pull request

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I should initialize `.engineering/` and commit `CHG-*.md` on every repo" | Unsolicited `.engineering/` files pollute un-onboarded repos and external PRs. Persist vault files only when `.engineering/` exists or the user opts in. |
| "Even a 10-line bugfix needs all 6 sections and a full dispute table" | Ceremony on trivial changes buries signal. Use `focused` mode (`Template 3A`) and omit empty optional sections. |
| "No subagent is available, so I'll script an Author vs. Challenger conversation" | Simulated two-agent dialogue is theater. Ask the user to run the challenge; only if they cannot be reached, run a single honest critique labelled `degraded single-agent self-check`, or state `No substantive objections` in one line. |
| "I can mark this `Accepted Risk` or `Deferred` item approved myself" | Agents advise; humans own risk, debt, invariant exceptions, and product/architecture trade-offs (`human-review-required`). |
| "The owner is `@alice`, so I'll write `Decided By: @alice`" | Name a human only after that human actually approved (a review, comment, or message you can cite). Until then write `human-review-required`. |
| "Tests passed two edits ago, so `HEAD` is verified" | Post-test edits invalidate prior runs. Capture evidence on a clean working tree at the exact PR `HEAD` SHA. |
| "Unit tests passed, so the UI change is proven" | Unit tests miss layout breaks, CSS regressions, and runtime console errors. Capture DOM/visual proof via browser tooling. |

## Red Flags

- Committing `.engineering/` files into a repository that has not onboarded `.engineering/`, or emitting dead links to untracked `.engineering/...` paths in a PR body
- Emitting `full` 7-section ceremony, `Requirement Changes: None` boilerplate, or manufactured filler objections on a small `focused` fix
- Roleplaying fake multi-agent transcripts when running in a single-agent runtime, or filling `Decided By` with an agent on `Accepted Risk`, `Deferred`, or architectural decisions
- Creating a parallel `.engineering/` glossary, standards doc, or decision folder that duplicates existing root `GLOSSARY.md`, `CONSTRAINTS.md`, or `docs/decisions/` ADRs
- Leaving raw `[[wikilinks]]` in PR bodies or files outside `.engineering/`, committing `.obsidian/workspace*` state, or unapproved binary screenshot dumps in Git history
- Reporting evidence from a dirty working tree or claiming unexecuted checks passed instead of marking `NOT RUN`

## Verification

Before requesting human review on the pull request, confirm (`audit` mode uses the checks in `references/audit-protocol.md` instead):

- [ ] Existing repository conventions (`CONSTRAINTS.md`, `docs/decisions/`, `GLOSSARY.md`, `CODING_STANDARDS.md`, and `.engineering/` if present) were inspected and reused without unsolicited `.engineering/` commits
- [ ] Mode matches blast radius (`focused` compact `Template 3A` vs. `full` 7-section `Template 3B`), with both stating `Merge Danger` (door + blast radius), and empty optional subsections omitted
- [ ] Non-trivial changes ran a fresh-context Challenger subagent (or an explicitly labeled `degraded single-agent self-check`) per the `doubt-driven-development` skill
- [ ] Every `Accepted Risk`, `Deferred` item, invariant exception, and architectural/product trade-off is marked `human-review-required` or names the approving `@human-owner` in `Decided By`
- [ ] Every `human-review-required` item in the PR body has a decision brief with options and a recommendation
- [ ] Every acceptance criterion and applicable invariant is backed by observed output on clean `HEAD` (`<short-sha>`), including browser/DOM proof for UI changes and honest `NOT RUN` notes for blocked checks
- [ ] Every link in the PR body is a standard Markdown link resolving to an actual tracked file in the repository
