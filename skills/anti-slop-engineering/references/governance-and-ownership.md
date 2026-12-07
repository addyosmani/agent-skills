# Phase 3 Workflows: Own, Vault Stewardship & Reporting

AI agents can generate code and execute verification, but **humans remain accountable for engineering rules, architectural decisions, system understanding, and production incidents**.

---

## 1. OWN — Human Ownership & Accountability Model

Shift human ownership from line-by-line code authoring to owning the **rules, decisions, verification systems, and knowledge graph**.

| Role | Owns | Required Actions |
|---|---|---|
| **Engineering / Team Owners** | System architecture (`.engineering/ARCHITECTURE.md`), verification framework, critical invariant changes | Approve rule promotions (`Shadow → Active`), review unresolved architectural decisions, keep system mental model intact |
| **Rule Owners** | Individual invariants (`INV-*`) in `.engineering/invariants/registry.md` | Validate rule accuracy, update when architecture changes, deprecate noisy or obsolete rules |
| **Human Reviewers** | Final PR sign-off, accepted risks, product intent | Challenge `human-review-required` decisions, approve `Accepted Risk` entries, reopen settled decisions when needed |

### Preventing Context Debt

Context Debt happens when a team merges AI-generated code faster than humans understand the system. Guard against it:
- **No ownerless invariants:** Every `Active` rule in `.engineering/invariants/registry.md` must name a human owner in `.engineering/OWNERSHIP.md`.
- **No silent guardrail edits:** Modifying or disabling an `Active` invariant or deterministic check requires explicit human owner approval.
- **No silent risk acceptance:** Every `Accepted Risk` or `Deferred` item must name an owner and link a decision (`[[DEC-*]]`) or follow-up issue.

---

## 2. Knowledge Vault Stewardship & Historical Reuse

The `.engineering/` Obsidian vault is institutional memory across AI sessions, not throwaway PR output:

1. **Progressive retrieval before coding:** Always start at `.engineering/INDEX.md`, load `GLOSSARY.md` (domain language) and `CODING-STANDARDS.md` (coding conventions), read affected sections of `.engineering/ARCHITECTURE.md`, and follow relevant `[[DEC-*]]` and `[[INV-*]]` links so new changes respect prior terminology, standards, and decisions without loading the entire vault. Keep referring to `GLOSSARY.md` and `CODING-STANDARDS.md` across every step.
2. **Superseding or reopening prior decisions:**
   - When requirements change cleanly with a replacement decision, leave the old note in `.engineering/decisions/` with `status: superseded` and `superseded_by: "[[DEC-NNN-new-slug]]"` so neither Obsidian backlinks nor GitHub file links break.
   - When an existing decision is actively contested, set `status: reopened`, record the new context, and link the new `[[CHG-*]]` — never silently contradict an older decision.
3. **Retiring stale invariants:** When an invariant no longer fits the codebase or causes repeated false positives, move its status in `.engineering/invariants/registry.md` from `Active` to `Deprecated` with a deprecation reason and date instead of deleting history.
4. **Vault hygiene & conflict-free `INDEX.md`:**
   - Update `.engineering/INDEX.md` and `.engineering/ARCHITECTURE.md` only when domains, active invariants, or durable decisions change — never append every `CHG-*` to `INDEX.md`.
   - Distinguish `proposed` vs. `verified` knowledge and `agent-recommended` vs. `human-approved` decisions in frontmatter.
   - Check for broken `[[wikilinks]]`, avoid duplicate notes, reference source/test paths instead of copying code, and keep `.obsidian/workspace*` out of Git.
5. **Tracking deferred follow-ups:** Query frontmatter/tables periodically for `status: follow-up-required` decisions and `Deferred` argue outcomes so tech debt does not vanish after merge.

---

## 3. Final Review Report & Audit Trail

Every completed PR must produce a self-contained review report (derived from `.engineering/changes/CHG-<id>.md`, with vault `[[wikilinks]]` converted to clickable relative Markdown links) containing:

1. **Intent:** Original WHY + any approved requirement changes.
2. **Acceptance Criteria:** Per-criterion `PASS` / `FAIL` / `NOT RUN` status.
3. **Decisions:** Settled decisions (`DEC-*`) + open `human-review-required` decisions highlighted first.
4. **Invariants:** Every applicable `INV-*` checked, with rule owner and `PASS` / `FAIL` status.
5. **Evidence:** Concrete verification output (tests, screenshots/DOM snapshots, API probes, static checks) tied to exact commit `HEAD`.
6. **Audit Trail & Ownership:** Exact commit SHA, branch/base, responsible human owner(s), and immutable lifecycle state (`Intent → Verified → Approved → Deployed`).
