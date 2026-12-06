# Persistent Record Layout & Templates

Store review records in version-controlled, human-readable files under `.engineering-review/` in the target repository (or adapt to an existing equivalent directory if the repo already has one — never invent a duplicate).

## Directory Layout

Keep records small and connected by stable IDs (`CHG-YYYYMMDD-<slug>`, `DEC-NNN`, `INV-NNN`). Do not dump everything into one monolithic file.

```text
.engineering-review/
├── changes/
│   └── CHG-20261206-webhook-timeouts.md    # Intent, AC, Argue log, Evidence, Audit Trail
├── decisions/
│   └── DEC-001-global-vs-per-plan-limit.md # Durable decisions that outlive PRs
├── invariants/
│   └── registry.md                         # Versioned engineering rules & check status
└── ownership.md                            # Module, rule, and verification owners
```

---

## Template 1: Change Record (`.engineering-review/changes/CHG-<id>.md`)

```markdown
# CHG-<id>: <Short Change Title>

- **Mode:** Full | Targeted
- **Branch / Ref:** `<branch>` (`<short-sha>`)
- **Origin:** <Issue / PR / Chat reference>
- **Related Decisions:** `DEC-001` (or `none`)

## 1. Intent (WHY)
> "<Original user goal in 1–2 sentences. Never silently overwrite.>"

### Requirement Changes
- None (or: `<date> — <what changed, why, approved by>`)

### Unresolved Questions
- None (or: `- [ ] <open question>`)

## 2. Acceptance Criteria (HOW)
- [ ] **AC-1:** Given <context>, when <action>, then <expected behavior>. — **PASS / FAIL / NOT RUN**
- [ ] **AC-2:** <behavioral criterion>. — **PASS / FAIL / NOT RUN**

## 3. Argue Log (Pre-Implementation Challenge)
- **Mode used:** Multi-agent (Author + Challenger subagent) | Single-agent adversarial pass

| # | Disputed Point | Author Position | Challenger Position | Alternatives | Outcome | Approver |
|---|---|---|---|---|---|---|
| 1 | <topic> | <why> | <challenge> | <options> | Accepted / Fixed / Accepted Risk / Deferred / Human Decision Required | <agent/human> |

## 4. Invariants Checked
| Rule ID | Rule | Source | Status |
|---|---|---|---|
| INV-001 | <invariant> | `.engineering-review/invariants/registry.md` / `AGENTS.md` | PASS / FAIL |

## 5. Evidence
- **AC-1:** `<command / test / screenshot / DOM snapshot>` → **PASS** (`<observed result>`)
- **UI / Visual (if applicable):** Before/after screenshots or DOM snapshot; console errors: `0`

## 6. Audit Trail
- **Intent:** Captured (`<date>`)
- **Verified:** `<short-sha>` — `<checks summary>`
- **Approved:** Pending
- **Deployed:** Pending
```

---

## Template 2: Durable Decision (`.engineering-review/decisions/DEC-<NNN>-<slug>.md`)

```markdown
# DEC-<NNN>: <Decision Title>

- **Status:** Settled | Human Review Required | Reopened | Follow-up Required
- **Origin:** Coding session | Agent argument | Verification failure
- **Related Change:** `CHG-<id>`
- **Owner:** <human owner or "Unassigned — needs human sign-off">
- **Date:** <YYYY-MM-DD>

## Context
<What problem or ambiguity forced this choice?>

## Alternatives Considered
1. **Option A:** <summary + pros/cons>
2. **Option B:** <summary + pros/cons>

## Chosen Option & Reasoning
<What was chosen and why?>

## Consequences & Trade-offs
- <Accepted trade-off, risk, or follow-up requirement>
```

---

## Template 3: PR Body (Derived from the Change Record)

```markdown
## 1. Intent
> "<1–2 sentence goal from CHG-<id>>"

## 2. Acceptance Criteria
- [x] **AC-1:** <criterion> — **PASS** (see Evidence)
- [x] **AC-2:** <criterion> — **PASS** (see Evidence)

## 3. Decisions
- **Settled:** `DEC-001` — <1-line summary>
- **Needs your decision:** `DEC-002` — <open question / trade-off for reviewer>

## 4. Invariants
| Rule | Source | Status |
|---|---|---|
| <invariant> | `AGENTS.md` / `.engineering-review/invariants/registry.md` | PASS / FAIL |

## 5. Evidence
- **UI / Visual (if applicable):** Before/after screenshots or DOM snapshot (`agent-browser` / `browser-testing-with-devtools`); console errors: `0`
- **Verification output (on `<short-sha>`):**
  - `<command>` → **PASS** (`<summary>`)

## 6. Audit Trail
- Change Record: `.engineering-review/changes/CHG-<id>.md`
- Commit: `<short-sha>` (`<branch>` → `<base>`)
- Status: **Intent** ✓ → **Verified** ✓ → **Approved** (pending) → **Deployed** (pending)
```

---

## Template 4: Invariant Registry (`.engineering-review/invariants/registry.md`)

```markdown
# Engineering Invariants Registry

| Rule ID | Name | Description | Scope | Verification | Provenance | Owner | Severity | Status |
|---|---|---|---|---|---|---|---|---|
| INV-001 | Outbound HTTP timeout | Every outbound HTTP call sets an explicit timeout | `src/**` | Deterministic (`scripts/check-http-timeout`) | 3 PR review comments (#42, #51, #63) | @owner | Blocker | Active |
| INV-002 | Tenant isolation | Database queries scope reads/writes to the authenticated tenant | `src/server/**` | AI-assisted + integration tests | Incident #19 | @owner | Blocker | Shadow |
```

---

## Template 5: Ownership Map (`.engineering-review/ownership.md`)

```markdown
# Engineering Ownership Map

| Domain / Asset | Primary Owner | Backup / Team | Notes |
|---|---|---|---|
| Invariant Registry & CI Checks | @owner | Platform | Approves `Shadow → Active` rule promotions |
| Core API & Security Rules | @owner | Backend | Owns `INV-001`, `INV-002` |
| Frontend & Accessibility Verification | @owner | Web | Owns visual/DOM evidence standards |
```
