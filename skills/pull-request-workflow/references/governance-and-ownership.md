# Phase 3 Workflows: Own, Historical Reuse & Reporting

AI agents can generate code and execute verification, but **humans remain accountable for engineering rules, architectural decisions, system understanding, and production incidents**.

---

## 1. OWN — Human Ownership & Accountability Model

Shift human ownership from line-by-line code authoring to owning the **rules, decisions, verification systems, and architecture**.

| Role | Owns | Required Actions |
|---|---|---|
| **Engineering / Team Owners** | System architecture, verification framework, critical invariant changes | Approve rule promotions (`Shadow → Active`), review unresolved architectural decisions, keep system mental model intact |
| **Rule Owners** | Individual invariants (`INV-*`) in `.engineering-review/invariants/registry.md` | Validate rule accuracy, update when architecture changes, deprecate noisy or obsolete rules |
| **Human Reviewers** | Final PR sign-off, accepted risks, product intent | Challenge `Human Review Required` decisions, approve `Accepted Risk` entries, reopen settled decisions when needed |

### Preventing Context Debt

Context Debt happens when a team merges AI-generated code faster than humans understand the system. Guard against it:
- **No ownerless invariants:** Every `Active` rule in `.engineering-review/invariants/registry.md` must name a human owner.
- **No silent guardrail edits:** Modifying or disabling an `Active` invariant or deterministic check requires explicit human owner approval.
- **No silent risk acceptance:** Every `Accepted Risk` or `Deferred` item must name an owner and link a decision (`DEC-*`) or follow-up issue.

---

## 2. Historical Decision & Invariant Reuse

Records under `.engineering-review/` are institutional memory, not throwaway PR artifacts:

1. **Before implementing new work:** Search `.engineering-review/decisions/` for related components, subsystems, or trade-offs so new changes respect (or intentionally reopen) prior decisions.
2. **Reopening a prior decision:** When requirements or scale change, update the original `DEC-*` status to `Reopened`, record the new context and outcome, and link the new `CHG-*` — never silently contradict an older decision.
3. **Retiring stale invariants:** When an invariant no longer fits the codebase or causes repeated false positives, move its status from `Active` to `Deprecated` with a deprecation reason and date instead of deleting history.
4. **Tracking deferred follow-ups:** Surface open `Follow-up Required` decisions and `Deferred` argue outcomes periodically so tech debt does not vanish after merge.

---

## 3. Final Review Report & Audit Trail

Every completed PR must produce a self-contained review report (derived from `.engineering-review/changes/CHG-<id>.md`) containing:

1. **Intent:** Original WHY + any approved requirement changes.
2. **Acceptance Criteria:** Per-criterion `PASS` / `FAIL` / `NOT RUN` status.
3. **Decisions:** Settled decisions (`DEC-*`) + open `Human Review Required` decisions highlighted first.
4. **Invariants:** Every applicable `INV-*` checked, with rule owner and `PASS` / `FAIL` status.
5. **Evidence:** Concrete verification output (tests, screenshots/DOM snapshots, API probes, static checks) tied to exact commit `HEAD`.
6. **Audit Trail & Ownership:** Exact commit SHA, branch/base, responsible human owner(s), and immutable lifecycle state (`Intent → Verified → Approved → Deployed`).
