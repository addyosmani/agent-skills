---
name: anti-slop-engineering
description: Runs a repository-aware, stack-agnostic, evidence-driven engineering change accountability workflow (Capture, Argue, Codify, Prove, Debate, Own) backed by an Obsidian-compatible `.engineering/` knowledge vault (`INDEX.md`, YAML frontmatter, `[[wikilinks]]`, progressive context retrieval) across Full, Focused, and Onboarding modes. Use when planning, challenging, verifying, or opening a pull request (PR) for human review, capturing intent and acceptance criteria, recording durable decisions, bootstrapping a repo's engineering invariants, or attaching visual/runtime proof.
---

# Anti-Slop Engineering

## Overview

Shift human review away from line-by-line diff reading toward reviewing **Intent**, **Acceptance Criteria**, **Decisions**, **Invariants**, and **Evidence** — backed by an **Obsidian-compatible Markdown knowledge vault (`.engineering/`)** that preserves navigable engineering memory across AI sessions and outlives individual PRs.

> *"Stop reviewing the diff. Review the intent, decisions, rules, and evidence instead."*

This skill is **reusable and stack-agnostic**: it inspects the target repository first, progressively loads only relevant vault context, and adapts to whatever language, framework, test runner, linter, browser tool, and agent orchestration exist there.

## When to Use

- Opening or updating a pull request with structured proof and decision context
- Running pre-implementation Author vs. Challenger review (`Argue`) before writing or finalizing code
- Capturing live session intent, acceptance criteria, and durable decisions (`Capture` & `Debate`) in `.engineering/`
- Verifying a branch against repo invariants and attaching screenshots, DOM snapshots, or test output (`Prove`)
- Bootstrapping an existing repository's `.engineering/` knowledge vault, invariant registry, and ownership map (`onboarding` mode)

**NOT for:**
- Git branching, atomic commit splitting, or semantic versioning (use `git-workflow-and-versioning`)
- Conducting a standalone five-axis code review of someone else's PR (use `code-review-and-quality`)

## Verify With What the Project Has

Discover and reuse the target repository's own test runner, type-checker, linter, CI scripts, and browser automation tools. Never assume a specific language, framework, Obsidian installation, or multi-agent runtime without checking first; never claim unexecuted checks passed.

## Modes

Choose the lightest mode that fits the change while preserving the same core concepts:

- **`full` — Complete Lifecycle:** New features, architectural changes, security-sensitive work, or multi-file changes. Run Step 0 (`Discover` + progressive vault retrieval) and all six steps (`Capture → Argue → Codify → Prove → Debate → Own & PR`), capturing records incrementally under `.engineering/`.
- **`focused` — Targeted Lifecycle:** Small bugfixes or narrowly scoped improvements. Read `.engineering/INDEX.md` and applicable `[[DEC-*]]` / `[[INV-*]]` in Step 0, then run `Capture → targeted Argue & Invariants → Prove → PR Body`. Skip standalone `DEC-*` files and `INDEX.md` updates unless a genuine architectural trade-off or accepted risk exists. Never compromise verification to save time.
- **`onboarding` — Repository Bootstrap:** One-time setup for adopting `anti-slop-engineering` in an existing repo. Inspect codebase boundaries, domain language, coding conventions, and recurring review comments to propose `.engineering/INDEX.md`, `.engineering/ARCHITECTURE.md`, `.engineering/GLOSSARY.md` (or link existing root `GLOSSARY.md` / `GLOSSARY-MAP.md`), `.engineering/CODING-STANDARDS.md` (or link existing `CODING_STANDARDS.md` / `CONTRIBUTING.md`), `.engineering/OWNERSHIP.md`, `.engineering/invariants/registry.md`, and `.engineering/.gitignore` for human approval (never auto-activate proposed invariants). See `references/onboarding.md`.

## Process

Capture knowledge **incrementally during execution**, not as an afterthought at the end. Keep per-change artifacts unified inside one `changes/CHG-*.md` note to prevent markdown sprawl.

### Step 0: Discover Repository Context & Progressive Vault Retrieval

Before creating records or writing code, inspect the target repository without auto-loading the entire vault:
1. **Language, framework & architecture:** Manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, etc.) and directory boundaries.
2. **Progressive vault, glossary & standards retrieval (if `.engineering/` or root equivalents exist):**
   - Read `.engineering/INDEX.md` first (plus `AGENTS.md`, `CLAUDE.md`, `INVARIANTS.md`, or existing ADRs — reuse existing conventions rather than inventing duplicate systems).
   - **Domain Language (`GLOSSARY.md`):** Load `.engineering/GLOSSARY.md` (or root `GLOSSARY.md` / `GLOSSARY-MAP.md`). Keep referring to it throughout every subsequent step so prompts, code identifiers, records, and PR prose use canonical domain terms and avoid banned synonyms.
   - **Coding Standards (`CODING-STANDARDS.md`):** Load `.engineering/CODING-STANDARDS.md` (or root `CODING_STANDARDS.md` / `CONTRIBUTING.md` / `AGENTS.md`). Keep referring to it during design, implementation, challenge, and verification.
   - Identify the domains/subsystems affected by the task and read relevant sections of `.engineering/ARCHITECTURE.md`.
   - Search frontmatter/links for applicable `decisions/DEC-*` and `invariants/registry.md` rules; follow only relevant `[[wikilinks]]`.
   - Check decision `status` and `superseded_by` lineage. If the task conflicts with an accepted decision, domain definition, coding standard, or active invariant, **surface the conflict explicitly** before implementing.
3. **Verification tools:** Test runners, type-checkers, linters, and browser tools (`agent-browser`, Chrome DevTools MCP, Playwright).
4. **Agent orchestration:** Check whether independent subagents are available; if not, fall back explicitly to a single-agent adversarial critique pass.

### Step 1: Capture — Intent & Acceptance Criteria

Create or update `.engineering/changes/CHG-<id>.md` with YAML frontmatter and `[[wikilinks]]` (using `references/record-templates.md`) and record:
- **Intent (WHY):** 1–2 sentences from the user request, issue, or spec, expressed in canonical `GLOSSARY.md` domain language. Never silently replace original intent.
- **Acceptance Criteria (HOW):** Individually testable behavioral criteria (Given/When/Then where helpful) using exact `GLOSSARY.md` terms. Update incrementally as requirements evolve, update `GLOSSARY.md` inline whenever a new domain concept crystallizes, and log `Requirement Changes` and `Unresolved Questions`.

See `references/argue-capture-debate.md#1-capture--preserve-intent--acceptance-criteria`.

### Step 2: Argue — Pre-Implementation Challenge

Challenge the proposed implementation before a PR exists:
- **Author** defends the approach, trade-offs, risks, and alignment with linked `[[DEC-*]]` / `[[INV-*]]` notes, `GLOSSARY.md` domain concepts, and `CODING-STANDARDS.md`.
- **Challenger** actively hunts for bugs, edge cases, complexity, missing acceptance criteria, domain-language drift (fuzzy or overloaded names contradicting `GLOSSARY.md`), coding-standard violations (`CODING-STANDARDS.md`), and simpler alternatives (independent subagent when available; explicit adversarial pass otherwise).
- Record every meaningful disagreement inside the `Argue Log` section of `.engineering/changes/CHG-<id>.md` (not a separate folder) with an outcome: `Accepted`, `Fixed`, `Accepted Risk`, `Deferred`, or `Human Decision Required`.

See `references/argue-capture-debate.md#2-argue--multi-agent-pre-implementation-challenge`.

### Step 3: Codify — Check & Evolve Invariants

Check the diff against all applicable rules in `.engineering/invariants/registry.md` and documented coding conventions in `CODING-STANDARDS.md` (plus `INVARIANTS.md`, `CODING_STANDARDS.md`, `AGENTS.md`, or `CLAUDE.md`):
- Record `PASS` or `FAIL` per invariant with its rule ID, source, and owner, and confirm compliance with `CODING-STANDARDS.md` and `GLOSSARY.md` naming.
- Fix violations before opening the PR, or escalate an explicit exception request to the rule owner.
- When recurring review comments or repeated `CODING-STANDARDS.md` breaches surface a non-negotiable rule, log it in `.engineering/invariants/registry.md` as `Proposed` (optionally adding `.engineering/invariants/INV-<NNN>-<slug>.md` if detailed examples are needed) and promote deterministic checks through `Proposed → Shadow → Active` (never auto-promote unverified checks).

See `references/codify-and-prove.md#1-codify--convert-repeated-review-comments-into-rules`.

### Step 4: Prove — Generate Evidence for Every Verdict

Derive a verification plan from every `AC-*` and applicable `INV-*` and execute it on a clean checkout matching PR `HEAD` (`git status --short` empty, exact `git rev-parse --short HEAD`):
- **UI / visual / layout changes:** Capture before/after **screenshots** and/or **DOM snapshots** via `agent-browser` or `browser-testing-with-devtools`, and confirm zero console errors. Keep raw binary screenshots in gitignored `.engineering/.artifacts/` for PR attachment rather than bloating Git history (unless the repo explicitly tracks visual snapshots).
- **Logic / API / backend changes:** Run the repo's real tests, deterministic invariant checks, type-checks, linters, or live request/response probes and record exact observed outputs in `.engineering/changes/CHG-<id>.md`.
- Mark anything you could not run as `NOT RUN` with the concrete reason. Never fabricate proof.

See `references/codify-and-prove.md#2-prove--generate-evidence-that-changes-work`.

### Step 5: Debate — Surface Decisions for Human Review

Log durable decisions (from the session, `Argue`, or verification failures) in `.engineering/decisions/DEC-<NNN>-<slug>.md` with YAML frontmatter (`status: settled | human-review-required | reopened | follow-up-required | superseded` and `approval: human-approved | agent-recommended`):
- Never let agents silently settle high-impact product, architecture, or security trade-offs.
- Never silently overwrite or move an accepted decision to an archive folder (moving breaks GitHub links). Supersede in place by setting `status: superseded` and `superseded_by: "[[DEC-NNN-new-slug]]"` on the old note and linking back from the new note.

See `references/argue-capture-debate.md#3-debate--human-review-of-decisions--permanent-decision-log`.

### Step 6: Own & Publish PR with Audit Trail

Ensure every `Active` invariant and `Accepted Risk` has a named human owner (`.engineering/OWNERSHIP.md`), keep `GLOSSARY.md` and `CODING-STANDARDS.md` synchronized if new domain terms or coding conventions were approved during the change, update `.engineering/INDEX.md` or `.engineering/ARCHITECTURE.md` **only** when architecture, invariants, glossary/standards links, or durable decisions changed (never list every `CHG-*` in `INDEX.md`, avoiding merge conflicts), and verify no broken `[[wikilinks]]` were introduced.

Assemble the PR body (using canonical `GLOSSARY.md` terminology) from the change record using the 6-section template in `references/record-templates.md#template-3-pr-body-derived-from-the-change-record` (`Intent`, `Acceptance Criteria`, `Decisions`, `Invariants`, `Evidence`, `Audit Trail`), converting vault `[[wikilinks]]` into standard relative Markdown links so they click cleanly on GitHub/GitLab.

See `references/governance-and-ownership.md` (and `references/onboarding.md` when bootstrapping an existing repo).

## See Also

- `references/argue-capture-debate.md` — Phase 1: Author/Challenger, Capture, Debate, and decision superseding protocols
- `references/codify-and-prove.md` — Phase 2: Comment mining, invariant schema, deterministic check promotion, and evidence hygiene
- `references/onboarding.md` — Phase 2: Existing-repository `.engineering/` vault bootstrap workflow
- `references/governance-and-ownership.md` — Phase 3: Ownership model, Context Debt safeguards, vault stewardship, and reporting
- `references/record-templates.md` — Obsidian-compatible `.engineering/` vault layout, YAML frontmatter contract, progressive retrieval, and templates (`INDEX.md`, `CHG-*`, `DEC-*`, `registry.md`, `OWNERSHIP.md`, PR body)
- `skills/git-workflow-and-versioning/SKILL.md` — Atomic commits, PR sizing, and secret scanning
- `skills/code-review-and-quality/SKILL.md` — Five-axis review rubric and severity labels
- `skills/browser-testing-with-devtools/SKILL.md` — Capturing screenshots, DOM snapshots, and console/network proof
- `references/shared/definition-of-done.md` — Project-wide completion bar

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The diff is self-explanatory; I don't need Intent or Decisions" | Diffs show *what* changed, not *why* or what trade-offs were rejected. Reviewers lose time reverse-engineering intent. |
| "I'll load the entire `.engineering/` vault into context just in case" | Dumping every note wastes context and buries active constraints under superseded history. Start at `INDEX.md` and follow relevant links. |
| "I'll just agree with my own implementation plan" | Unchallenged proposals ship avoidable complexity and missed edge cases. Run a real adversarial challenge. |
| "Unit tests passed, so I don't need screenshots or DOM snapshots" | Unit tests miss CSS regressions, layout shifts, hydration issues, and focus bugs. Visual changes need visual proof. |
| "I'll silently pick one option for an ambiguous requirement" | Silent product/architecture decisions create rework and Context Debt. Escalate as `human-review-required`. |
| "I'll write all the vault notes at the very end" | End-of-session reconstruction loses mid-session requirement shifts, rejected alternatives, and real test outputs. Capture incrementally. |
| "I ran the tests a few edits ago" | Stale output does not prove the pushed `HEAD` works. Re-verify on the final commit. |

## Red Flags

- Confusing Intent, Acceptance Criteria, Invariants, Decisions, and Evidence into one unstructured blob — or scattering a single change across separate `arguments/` and `evidence/` folders
- Silently overwriting original Intent or accepted `DEC-*` records instead of superseding in place (`status: superseded` + `superseded_by`)
- Appending every `CHG-*` to `.engineering/INDEX.md` (causes constant Git merge conflicts) or saving full chat transcripts / duplicated source code into the vault
- Committing personal `.obsidian/workspace*` files or unapproved raw binary screenshots into Git history
- Leaving raw `[[wikilinks]]` inside a GitHub/GitLab PR body where they render as dead text
- Claiming multi-agent review occurred when only a single-agent pass was run, or presenting `agent-recommended` choices as `human-approved`
- Unverified claims or evidence captured from a dirty working tree / stale commit

## Verification

Before requesting human review on a PR, confirm:

- [ ] Repository stack, test tools, existing `.engineering/INDEX.md` map, `GLOSSARY.md` domain language, `CODING-STANDARDS.md`, and applicable `[[DEC-*]]` / `[[INV-*]]` records were progressively retrieved rather than assumed
- [ ] Code identifiers, `CHG-<id>.md`, `DEC-*`, and PR prose consistently follow `GLOSSARY.md` domain vocabulary and `CODING-STANDARDS.md` conventions
- [ ] `.engineering/changes/CHG-<id>.md` has valid YAML frontmatter and captures Intent (WHY), Acceptance Criteria (HOW), Argue outcomes, Invariants checked, and Evidence
- [ ] Durable or open decisions are logged under `.engineering/decisions/DEC-*` with accurate `status` and `approval` (`human-approved` vs. `agent-recommended`), superseding older decisions in place without breaking links
- [ ] `.engineering/INDEX.md`, `ARCHITECTURE.md`, and `OWNERSHIP.md` reflect any new durable decisions, structural changes, or active invariants — with zero broken `[[wikilinks]]` and no `.obsidian/workspace*` noise staged
- [ ] Every acceptance criterion is backed by real evidence from the pushed `HEAD` commit (including screenshots/DOM snapshots for UI changes)
- [ ] PR body includes all 6 sections, standard clickable Markdown links, and the Audit Trail with exact commit SHA
