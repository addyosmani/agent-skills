# PR Templates & Opt-In `.engineering/` Vault Specification

Templates for proportional pull request bodies (`Template 3A` for `focused` changes, `Template 3B` for `full` changes) and the opt-in, Obsidian-compatible `.engineering/` knowledge vault.

## Persistence & Signal Rules

1. **Opt-In Vault Footprint:** Commit `.engineering/` files only when `.engineering/` already exists in the repository or the user explicitly requests `onboarding` / vault persistence. In repositories without `.engineering/`, emit `Template 3A` or `Template 3B` directly and link existing repository files (`CONSTRAINTS.md`, `docs/decisions/ADR-*.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`) so every link in the PR resolves.
2. **Signal-Only Sections:** Include optional subsections (`Requirement Changes`, `Unresolved Questions`, `Decisions / Risks` in `focused` mode, or `Argue` dispute tables) only when they carry real entries. Omit empty placeholders and boilerplate tables.
3. **Link Formatting by Surface:**
   - **Inside `.engineering/` notes:** Use Obsidian wikilinks (`[[DEC-001-timeout-policy]]`, `[[INV-001-http-timeouts]]`) for graph navigation and backlinks.
   - **Inside GitHub / GitLab PR bodies:** Use standard relative Markdown links (`[DEC-001](.engineering/decisions/DEC-001-timeout-policy.md)` or `[ADR-004](docs/decisions/0004-timeout-policy.md)`) pointing only to tracked files in the repository.
4. **Human Authority on Trade-offs:** Populate `Decided By` with a named `@human-owner` only after that human has actually approved (cite the review, comment, or message); otherwise write `human-review-required`. This applies to every `Accepted Risk`, `Deferred` follow-up, invariant exception, or architectural/product trade-off.

---

## Opt-In `.engineering/` Directory Layout

```text
.engineering/
├── .gitignore                           # Ignores .obsidian/workspace*, .artifacts/, and optionally changes/CHG-*.md
├── INDEX.md                             # Navigation map: architecture, glossary, standards, ownership, invariants, decisions
├── ARCHITECTURE.md                      # Module boundaries and critical data flows referencing real source paths
├── GLOSSARY.md                          # Canonical domain terms (omit if linking root GLOSSARY.md)
├── CODING_STANDARDS.md                  # Repository conventions (omit if linking root CODING_STANDARDS.md)
├── OWNERSHIP.md                         # Named human owners for domains, invariants, and accepted risks
├── decisions/
│   └── DEC-001-timeout-policy.md        # Durable decisions superseded in place via frontmatter
├── invariants/
│   ├── registry.md                      # Proposed / Shadow / Active / Deprecated rules table
│   └── INV-001-http-timeouts.md         # Optional deep-dive note when a rule requires code examples
└── changes/
    └── CHG-20261207-webhook-timeouts.md # Full-mode change record (tracked or gitignored per team preference)
```

**`.engineering/.gitignore`:**
```gitignore
# Personal Obsidian workspace state
.obsidian/workspace*
.obsidian/cache
.trash/

# Local staging folder for binary screenshots and trace attachments
.artifacts/

# Optional: uncomment if the team prefers keeping per-change logs only in Git/PR history
# changes/CHG-*.md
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

Entry map for progressive retrieval. Follow only links relevant to the active task; keep individual `CHG-*` notes in `changes/` out of this index so parallel branches merge cleanly.

## Core Maps
- [[ARCHITECTURE]] — System boundaries, module map, and critical data flows
- [[GLOSSARY]] — Canonical domain terms *(or `[GLOSSARY.md](../GLOSSARY.md)` when kept at repo root)*
- [[CODING_STANDARDS]] — Coding conventions *(or `[CODING_STANDARDS.md](../CODING_STANDARDS.md)` / `[CONSTRAINTS.md](../CONSTRAINTS.md)` at repo root)*
- [[OWNERSHIP]] — Human owners for domains, invariants, and risk sign-off
- [[registry|Invariant Registry]] — `Proposed`, `Shadow`, `Active`, and `Deprecated` engineering rules

## Active Domains & Key Decisions
- **API & Webhooks:** [[DEC-001-timeout-policy]], `INV-001`
```

---

## Template 1: Full-Mode Change Record (`.engineering/changes/CHG-<id>.md`)

Write this file only in `full` mode inside an onboarded `.engineering/` repository where `changes/` is tracked. Omit `Requirement Changes` and `Unresolved Questions` when none occurred, and collapse `Argue Log` to a single line when no substantive objection arose.

```markdown
---
id: CHG-<YYYYMMDD>-<slug>
type: change
title: "<Short Change Title>"
mode: full
status: intent | verified | approved | deployed
branch: "<branch>"
commit: "<short-sha>"
origin: "<Issue / Ticket / Request>"
owner: "<@human-owner>"
created: <YYYY-MM-DD>
updated: <YYYY-MM-DD>
related:
  - "[[DEC-001-timeout-policy]]"
tags:
  - change
---

# CHG-<id>: <Short Change Title>

## 1. Intent (WHY)
> "<Original user goal in 1–2 sentences using canonical domain terms.>"

### Requirement Changes (include only when scope changed mid-task)
- `<YYYY-MM-DD>` — <what changed and why> (Decided By: `<@human-owner>`)

### Unresolved Questions (include only while open questions remain)
- [ ] <question requiring human resolution>

## 2. Acceptance Criteria (HOW)
- [x] **AC-1:** Given <context>, when <action>, then <observable outcome>. — **PASS**
- [x] **AC-2:** <verifiable behavioral criterion>. — **PASS**

## 3. Argue Log
- **Review mode:** Fresh-context Challenger subagent | Degraded single-agent self-check
- **Context checked:** [[GLOSSARY]], [[CODING_STANDARDS]], [[DEC-001-timeout-policy]], `INV-001`

*(If clean, write one line: `No substantive objections.` Otherwise record genuine disputes below:)*

| # | Disputed Point | Author Position | Challenger Critique | Outcome | Decided By |
|---|---|---|---|---|---|
| 1 | <issue> | <initial design> | <concrete risk or simpler option> | Fixed / Accepted / Accepted Risk / Deferred / Human Decision Required | `Fixed in diff` / `@human-owner` / `human-review-required` |

## 4. Invariants Checked
| Rule ID | Rule | Source | Owner | Status |
|---|---|---|---|---|
| INV-001 | <invariant summary> | `.engineering/invariants/registry.md` | `@owner` | PASS |

## 5. Evidence (on `<short-sha>`)
- **AC-1 / INV-001:** `<exact command or probe>` → **PASS** (`<observed output summary>`)
- **Browser / UI (when UI changed):** Before/after screenshots or DOM snapshot via `browser-testing-with-devtools` / Playwright / Chrome DevTools MCP; console errors: `0`

## 6. Audit Trail
- **Verified Commit:** `<short-sha>` (`git status --short` clean)
- **Human Sign-Off:** `<@human-owner or pending>`
```

---

## Template 2: Durable Decision (`.engineering/decisions/DEC-<NNN>-<slug>.md`)

Use in onboarded `.engineering/` repositories; otherwise write an ADR in the repository's existing location following the `documentation-and-adrs` skill. `DEC-*` records are the vault's own format: the status and approval values below apply only inside `.engineering/`, while repository ADRs keep that skill's statuses (`Proposed` until a human accepts). Keep superseded decisions at their original file path with `status: superseded` and `superseded_by: "[[DEC-NNN-new-slug]]"`.

```markdown
---
id: DEC-<NNN>
type: decision
title: "<Decision Title>"
status: settled | human-review-required | reopened | follow-up-required | superseded
approval: human-approved | agent-recommended
decided_by: "<@human-owner or human-review-required>"
origin: coding-session | argue-challenge | verification-pivot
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
<Constraint, requirement conflict, or failure mode that forced a choice.>

## Alternatives Considered
1. **Option A:** <approach + concrete pros/cons>
2. **Option B:** <approach + concrete pros/cons>

## Decision & Authority
<Chosen option, rationale, and whether signed off by `@human-owner` (`human-approved`) or proposed as `agent-recommended` (`human-review-required`).>

## Consequences
- <Operational trade-off, invariant update, or tracked follow-up issue>
```

---

## Template 3A: Compact Focused PR Body

Use for `focused` mode (small bugfixes ≤ ~30 lines and isolated improvements with no architectural or product trade-off). Skip committing `CHG-*.md` and omit `Decisions / Risks` altogether when no trade-off or residual risk exists.

```markdown
## Intent
<1–2 sentences stating why this change exists and which behavior or invariant it restores.>

## Evidence (on `<short-sha>`)
- `<test / lint / typecheck command>` → **PASS** (`<concise observed output>`)
- *(If UI changed)* Before/after screenshot or DOM check via Playwright / Chrome DevTools MCP (`0` console errors)
- **Invariants:** <applicable rule IDs or standards> → **PASS** *(omit when no repository invariant applies)*

## Merge Danger
**Door:** two-way · **Blast Radius:** <one word, e.g. `isolated`>

## Decisions / Risks
*(Include only when an accepted risk, deferred item, or human decision exists; omit this heading entirely when none exist.)*
- **Needs human sign-off:** <trade-off or residual risk> (Decided By: `human-review-required`, or the approving `@human-owner` once signed off)
  *(Follow with a collapsed decision brief, as in Template 3B.)*
```

---

## Template 3B: Full PR Body

Use for `full` mode (new features, multi-file changes, schema/auth/security/architecture work). Link `.engineering/` files only when tracked in the repository; otherwise link existing `CONSTRAINTS.md` / `docs/decisions/` files or inline the summary so zero broken links appear.

```markdown
## 1. Intent
> <1–2 sentence user or engineering goal using canonical repository terminology.>

## 2. Acceptance Criteria
- [x] **AC-1:** <verifiable behavioral criterion> — **PASS**
- [x] **AC-2:** <verifiable behavioral criterion> — **PASS**

## 3. Decisions
- **Needs human decision (`human-review-required`):** <trade-off summary + link to `DEC-*` or `ADR-*` if tracked> (Decided By: `human-review-required`)

  <details><summary>Decision brief: <the question, in a few words></summary>

  **Situation.** <What the code does here, in plain words, naming the files or endpoints a reviewer would open.>
  **Before → after.** <Behaviour before this PR → behaviour after it, for the case in question.>
  **Why it matters.** <Who or what is affected, how likely that is today, and what goes wrong if the choice is wrong.>
  **Options.**
  - <Option A (what this PR does now)>: <consequence>
  - <Option B>: <consequence>
  **Recommendation.** <The option the agent would pick and why, and what changes if the reviewer picks another one.>
  </details>

- **Settled within conventions:** <summary + link if tracked>

## 4. Invariants
| Rule | Source | Owner | Status |
|---|---|---|---|
| `<INV-001 or constraint>` | `CONSTRAINTS.md` / `.engineering/invariants/registry.md` | `@owner` | PASS |

## 5. Evidence (on `<short-sha>`)
- `<exact test / check command>` → **PASS** (`<observed result>`)
- *(If UI changed)* Before/after screenshots attached + DOM/console check (`0` console errors)

## 6. Merge Danger
**Door:** <one-way or two-way> — <how to roll back, or why it cannot be rolled back>
**Blast Radius:** <one word, e.g. `isolated`, `module`, `cross-service`, `all-users`, `consumers`>
<Optional: what could break if this is wrong: data loss, consumer breakage, layout shift, mobile regressions, cost spikes.>

## 7. Audit Trail
- **Verified Commit:** `<short-sha>` (`<branch>` → `<base>`)
- **Accountable Owner:** `<@human-owner or human-review-required>`
- *(Include only when tracked in Git)* **Change Record:** [`.engineering/changes/CHG-<id>.md`](.engineering/changes/CHG-<id>.md)
```

### Decision briefs

Every `human-review-required` item in a PR body gets a decision brief, so a reviewer who has not read the code can still decide:

- Keep the one-line summary visible and fold the brief into a `<details>` block under it.
- Use the five labels above, in that order. Give 2–4 options, each with its consequence; mark which option the PR implements now.
- Write for someone who knows the product but not this code: name the endpoint, page or file, and explain any term the diff introduces.
- When one decision changes another (choosing B makes a test gap irrelevant), say so in both recommendations.
- When there are more than three decisions, or the briefs would push the body past GitHub's size limit, post them as one PR comment headed `Decisions for review` and link that comment from the Decisions section instead.
- A settled decision needs no brief.

---

## Template 4: Invariant Registry, Ownership & Domain Maps

**`.engineering/invariants/registry.md`:**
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
| INV-001 | Outbound HTTP timeout | Outbound HTTP calls set an explicit timeout | `src/**` | Deterministic (`scripts/check-timeouts`) | PRs #42, #51, #63 | @owner | Blocker | Active |
| INV-002 | Tenant-scoped queries | Queries scope reads and writes to the authenticated tenant | `src/db/**` | Integration suite + AST rule | Incident #19 | @owner | Blocker | Shadow |
```

**`.engineering/OWNERSHIP.md` & `.engineering/ARCHITECTURE.md`:**
```markdown
---
id: OWNERSHIP
type: ownership
title: Engineering Ownership Map
status: active
updated: <YYYY-MM-DD>
---

# Engineering Ownership Map

| Area / Asset | Primary Owner | Backup / Team | Accountability Scope |
|---|---|---|---|
| Invariant Registry & Gates | @owner | Platform | Signs off on `Shadow → Active` rule promotions |
| Auth & Data Boundaries | @owner | Backend | Owns `INV-001`, `INV-002`, and security risk sign-off |
```

**`.engineering/GLOSSARY.md` & `.engineering/CODING_STANDARDS.md`** *(create only when root `GLOSSARY.md`, `CODING_STANDARDS.md`, or `CONSTRAINTS.md` do not already exist)*:
```markdown
---
id: GLOSSARY
type: glossary
title: Domain Glossary
status: active
updated: <YYYY-MM-DD>
---

# Domain Glossary

**Order**: Confirmed customer request to purchase one or more line items. (_Avoid_: purchase, cart, transaction)
```
