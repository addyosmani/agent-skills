# Obsidian Engineering Knowledge Vault & Templates

Store engineering records in an **Obsidian-compatible, Markdown-first knowledge vault** under `.engineering/` in the target repository (or adapt to an existing equivalent such as `docs/adr/` if Step 0 detects one — never invent a duplicate system).

The vault is the repository's **navigable engineering memory and knowledge graph** across AI sessions, readable by any plain Markdown editor or CLI search (`rg`/`grep`) without requiring Obsidian or third-party plugins.

## Directory Layout (Clean Folder Names)

Keep per-change context unified inside a single `changes/CHG-*.md` note (avoid splitting arguments and evidence into separate folders), and extract durable, cross-cutting knowledge into `decisions/` and `invariants/` linked by stable IDs (`CHG-YYYYMMDD-<slug>`, `DEC-NNN`, `INV-NNN`):

```text
.engineering/
├── .gitignore                              # Ignores .obsidian/workspace*, .artifacts/
├── INDEX.md                                # Navigation map: domains, glossary, standards, invariants, decisions
├── ARCHITECTURE.md                         # Evergreen system boundaries, data flows & module map
├── GLOSSARY.md                             # Ubiquitous domain language (or link root GLOSSARY.md / GLOSSARY-MAP.md)
├── CODING-STANDARDS.md                     # Idiomatic coding conventions (or link root CODING_STANDARDS.md)
├── OWNERSHIP.md                            # Domain, invariant, and accepted-risk owners
├── decisions/
│   └── DEC-001-global-vs-per-plan-limit.md # Durable decisions (linked via [[DEC-001-global-vs-per-plan-limit]])
├── invariants/
│   ├── registry.md                         # Canonical table of Proposed / Shadow / Active / Deprecated rules
│   └── INV-001-http-timeouts.md            # Optional deep-dive note only when a rule needs examples
└── changes/
    └── CHG-20261207-webhook-timeouts.md    # Unified note: Intent + AC + Argue Log + Invariants + Evidence
```

## Knowledge Graph, Frontmatter & Integrity Rules

1. **Progressive Context Retrieval (Never Load the Entire Vault):**
   - Start at `.engineering/INDEX.md`.
   - Load domain vocabulary (`GLOSSARY.md` — either `.engineering/GLOSSARY.md` or root `GLOSSARY.md` / `GLOSSARY-MAP.md`) and coding conventions (`CODING-STANDARDS.md` — either `.engineering/CODING-STANDARDS.md` or root `CODING_STANDARDS.md` / `CONTRIBUTING.md` / `AGENTS.md`) and **keep referring to both** across `Capture → Argue → Codify → Prove → Debate → Own`.
   - Identify affected subsystems and read relevant sections of `ARCHITECTURE.md`.
   - Search frontmatter/links for related `decisions/DEC-*` and `invariants/registry.md`.
   - Follow only relevant `[[wikilinks]]`, checking `status` and `superseded_by` lineage.
   - Surface any conflict with an active decision, domain term, coding standard, or invariant **before** writing code.
2. **Structured YAML Frontmatter:** Include `id`, `type` (`index | architecture | glossary | standards | ownership | change | decision | invariant`), `title`, `status`, `created`, `updated`, `owner`, `related`, and `tags` on vault notes so both agents and Obsidian can query them cleanly.
3. **Dual-Link Convention (Obsidian vs. GitHub PRs):**
   - **Inside `.engineering/` notes:** Use Obsidian wikilinks (`[[DEC-001-global-vs-per-plan-limit]]`, `[[INV-001-http-timeouts]]`) so graph view and backlinks work natively.
   - **Inside GitHub/GitLab PR bodies:** Convert to standard relative Markdown links (`[DEC-001](.engineering/decisions/DEC-001-global-vs-per-plan-limit.md)`), because web forges render `[[wikilinks]]` as plain text.
4. **Supersede In Place (No `archive/` Moves):** Never delete, silently overwrite, or move superseded `DEC-*` files to an archive folder (moving breaks GitHub links and `git log` history). Instead, update the old note's frontmatter to `status: superseded` and `superseded_by: "[[DEC-014-new-slug]]"`.
5. **Merge-Conflict & Git-Bloat Prevention:**
   - `INDEX.md` maps **domains, architecture, active invariants, and major decisions** — never append every `CHG-*` to `INDEX.md`.
   - Keep personal Obsidian state (`.obsidian/workspace*`, `.obsidian/cache`) and raw binary screenshots (`.artifacts/`) gitignored unless the team explicitly opts in.
   - Reference source/test file paths instead of duplicating code, and never dump raw chat transcripts into the vault.

---

## Vault `.gitignore` & `INDEX.md` Map (`.engineering/.gitignore`, `.engineering/INDEX.md`)

**`.engineering/.gitignore`:**
```gitignore
# Personal Obsidian workspace state (keep shared vault notes tracked, ignore UI layout)
.obsidian/workspace*
.obsidian/cache
.trash/

# Local staging folder for binary screenshots / traces attached to PRs
.artifacts/
```

**`.engineering/INDEX.md`:**
```markdown
---
id: INDEX
type: index
title: Engineering Knowledge Map
status: active
updated: <YYYY-MM-DD>
---

# Engineering Knowledge Map

Entry point for progressive context retrieval. Read this map first, then follow only links relevant to your task. Do **not** list every individual `CHG-*` here (discover recent changes in `changes/`).

## Core Maps
- [[ARCHITECTURE]] — System boundaries, module map, and critical data flows
- [[GLOSSARY]] — Ubiquitous domain language & synonyms to avoid *(or link `[GLOSSARY.md](../GLOSSARY.md)` if kept at repo root)*
- [[CODING-STANDARDS]] — Idiomatic coding conventions & patterns *(or link `[CODING_STANDARDS.md](../CODING_STANDARDS.md)` if kept at repo root)*
- [[OWNERSHIP]] — Domain, invariant, and accepted-risk human owners
- [[registry|Invariant Registry]] — Canonical `Proposed` / `Shadow` / `Active` engineering rules

## Active Domains & Key Decisions
- **API & Webhooks:** [[DEC-001-global-vs-per-plan-limit]], `INV-001`
- **Auth & Tenant Isolation:** `INV-002`
```

---

## Template 1: Change Record (`.engineering/changes/CHG-<id>.md`)

```markdown
---
id: CHG-<YYYYMMDD>-<slug>
type: change
title: "<Short Change Title>"
mode: full | focused
status: intent | verified | approved | deployed
branch: "<branch>"
commit: "<short-sha>"
origin: "<Issue / PR / Chat reference>"
owner: "<@human-owner>"
created: <YYYY-MM-DD>
updated: <YYYY-MM-DD>
related:
  - "[[DEC-001-global-vs-per-plan-limit]]"
tags:
  - change
---

# CHG-<id>: <Short Change Title>

## 1. Intent (WHY)
> "<Original user goal in 1–2 sentences. Never silently overwrite.>"

### Requirement Changes
- None (or: `<YYYY-MM-DD> — <what changed, why, approved by>`)

### Unresolved Questions
- None (or: `- [ ] <open question>`)

## 2. Acceptance Criteria (HOW)
- [ ] **AC-1:** Given <context>, when <action>, then <expected behavior>. — **PASS / FAIL / NOT RUN**
- [ ] **AC-2:** <behavioral criterion>. — **PASS / FAIL / NOT RUN**

## 3. Argue Log (Pre-Implementation Challenge)
- **Mode used:** Multi-agent (Author + Challenger subagent) | Single-agent adversarial pass
- **Prior context checked:** [[GLOSSARY]], [[CODING-STANDARDS]], [[DEC-001-global-vs-per-plan-limit]], `INV-001`

| # | Disputed Point | Author Position | Challenger Position | Alternatives | Outcome | Approver |
|---|---|---|---|---|---|---|
| 1 | <topic> | <why> | <challenge> | <options> | Accepted / Fixed / Accepted Risk / Deferred / Human Decision Required | <agent/human> |

## 4. Invariants Checked
| Rule ID | Rule | Source | Status |
|---|---|---|---|
| INV-001 | <invariant> | `.engineering/invariants/registry.md` / `AGENTS.md` | PASS / FAIL |

## 5. Evidence
- **AC-1:** `<command / test / DOM snapshot>` → **PASS** (`<observed result>`)
- **UI / Visual (if applicable):** Before/after screenshots staged in `.engineering/.artifacts/` and attached to PR (or DOM snapshot excerpt); console errors: `0`

## 6. Audit Trail
- **Intent:** Captured (`<YYYY-MM-DD>`)
- **Verified:** `<short-sha>` — `<checks summary>`
- **Approved:** Pending
- **Deployed:** Pending
```

---

## Template 2: Durable Decision (`.engineering/decisions/DEC-<NNN>-<slug>.md`)

```markdown
---
id: DEC-<NNN>
type: decision
title: "<Decision Title>"
status: settled | human-review-required | reopened | follow-up-required | superseded
approval: human-approved | agent-recommended
origin: coding-session | agent-argument | verification-failure
owner: "<@human-owner or Unassigned>"
created: <YYYY-MM-DD>
updated: <YYYY-MM-DD>
supersedes: []
superseded_by: null
related:
  - "[[CHG-<YYYYMMDD>-<slug>]]"
tags:
  - decision
---

# DEC-<NNN>: <Decision Title>

## Context
<What problem, constraint, or ambiguity forced this choice?>

## Alternatives Considered
1. **Option A:** <summary + pros/cons>
2. **Option B:** <summary + pros/cons>

## Chosen Option & Reasoning
<What was chosen, why, and whether this is `human-approved` or currently `agent-recommended` awaiting review.>

## Consequences & Trade-offs
- <Accepted trade-off, risk, invariant impact, or follow-up requirement>
```

---

## Template 3: PR Body (Derived from the Change Record)

Use standard relative Markdown links (not raw `[[wikilinks]]`) so every reference is clickable on GitHub/GitLab:

```markdown
## 1. Intent
> "<1–2 sentence goal from CHG-<id>>"

## 2. Acceptance Criteria
- [x] **AC-1:** <criterion> — **PASS** (see Evidence)
- [x] **AC-2:** <criterion> — **PASS** (see Evidence)

## 3. Decisions
- **Settled:** [`DEC-001`](.engineering/decisions/DEC-001-<slug>.md) — <1-line summary>
- **Needs your decision:** [`DEC-002`](.engineering/decisions/DEC-002-<slug>.md) — <open question / trade-off for reviewer>

## 4. Invariants
| Rule | Source | Status |
|---|---|---|
| `INV-001` <invariant> | `AGENTS.md` / `.engineering/invariants/registry.md` | PASS / FAIL |

## 5. Evidence
- **UI / Visual (if applicable):** Before/after screenshots attached or DOM snapshot (`agent-browser` / `browser-testing-with-devtools`); console errors: `0`
- **Verification output (on `<short-sha>`):**
  - `<command>` → **PASS** (`<summary>`)

## 6. Audit Trail
- Change Record: [`.engineering/changes/CHG-<id>.md`](.engineering/changes/CHG-<id>.md)
- Commit: `<short-sha>` (`<branch>` → `<base>`)
- Status: **Intent** ✓ → **Verified** ✓ → **Approved** (pending) → **Deployed** (pending)
```

---

## Template 4: Invariant Registry (`.engineering/invariants/registry.md`)

```markdown
---
id: INV-REGISTRY
type: invariant
title: Engineering Invariants Registry
status: active
updated: <YYYY-MM-DD>
---

# Engineering Invariants Registry

| Rule ID | Name | Description | Scope | Verification | Provenance | Owner | Severity | Status |
|---|---|---|---|---|---|---|---|---|
| INV-001 | Outbound HTTP timeout | Every outbound HTTP call sets an explicit timeout | `src/**` | Deterministic (`scripts/check-http-timeout`) | 3 PR review comments (#42, #51, #63) | @owner | Blocker | Active |
| INV-002 | Tenant isolation | Database queries scope reads/writes to the authenticated tenant | `src/server/**` | AI-assisted + integration tests | Incident #19 | @owner | Blocker | Shadow |
```

---

## Template 5: Ownership Map & Architecture Map (`.engineering/OWNERSHIP.md`, `.engineering/ARCHITECTURE.md`)

**`.engineering/OWNERSHIP.md`:**
```markdown
---
id: OWNERSHIP
type: ownership
title: Engineering Ownership Map
status: active
updated: <YYYY-MM-DD>
---

# Engineering Ownership Map

| Domain / Asset | Primary Owner | Backup / Team | Notes |
|---|---|---|---|
| Invariant Registry & CI Checks | @owner | Platform | Approves `Shadow → Active` rule promotions |
| Core API & Security Rules | @owner | Backend | Owns `INV-001`, `INV-002` |
| Frontend & Accessibility Verification | @owner | Web | Owns visual/DOM evidence standards |
```

**`.engineering/ARCHITECTURE.md`:**
```markdown
---
id: ARCHITECTURE
type: architecture
title: System Architecture & Boundaries
status: active
updated: <YYYY-MM-DD>
---

# System Architecture & Boundaries

High-level module boundaries, critical data flows, and domain links. Update only when structural boundaries change (reference source files rather than duplicating code).

## Modules & Boundaries
- **<Module / Layer>:** `<path/>` — <responsibility, key constraints, linked `[[DEC-*]]` / `INV-*`>
```

---

## Template 6: Domain Glossary & Coding Standards (`.engineering/GLOSSARY.md`, `.engineering/CODING-STANDARDS.md`)

> **Reuse rule:** If the repository already has a root `GLOSSARY.md` / `GLOSSARY-MAP.md` or `CODING_STANDARDS.md` / `CONTRIBUTING.md`, **do not duplicate it** — link directly to the existing file from `.engineering/INDEX.md` and keep referring to it throughout every step.

**`.engineering/GLOSSARY.md` (pure domain language — zero implementation clutter):**
```markdown
---
id: GLOSSARY
type: glossary
title: Domain Glossary
status: active
updated: <YYYY-MM-DD>
---

# Domain Glossary

Canonical domain terms used across specs, code identifiers, change records, decisions, and PRs. Pick one canonical term per concept and list synonyms under `_Avoid_`. Keep definitions free of implementation details.

## Language

**Order**:
A confirmed customer request to purchase one or more line items.
_Avoid_: Purchase, transaction, cart

**Invoice**:
A request for payment for an **Order**, issued to its **Customer**.
_Avoid_: Bill, receipt, payment request
```

**`.engineering/CODING-STANDARDS.md` (idiomatic conventions vs. hard invariants):**
```markdown
---
id: CODING-STANDARDS
type: standards
title: Coding Standards
status: active
updated: <YYYY-MM-DD>
---

# Coding Standards

Documented conventions for how code is structured, named, typed, and tested in this repository. *(Hard, non-negotiable PASS/FAIL guardrails belong in `[[registry|invariants/registry.md]]`; promote recurring standards breaches there when deterministic enforcement is warranted.)*

## Naming & Domain Alignment
- Use canonical domain terms from [[GLOSSARY]] in types, modules, endpoints, and tests.

## Architecture & Module Conventions
- <Repo-specific patterns, error handling, state/data boundaries, testing idioms>
```
