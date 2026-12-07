# Phase 1 Workflows: Argue, Capture, and Debate

Detailed execution protocols for the Foundation steps of `anti-slop-engineering`. Keep the five core concepts strictly separate at all times:

| Concept | Question it answers |
|---|---|
| **Intent** | Why does this change exist? |
| **Acceptance Criteria** | How should this change behave? |
| **Invariants** | What engineering rules must always be respected? |
| **Decisions** | Why did we choose this approach over alternatives? |
| **Evidence** | How do we prove the implementation works? |

---

## 1. CAPTURE — Preserve Intent & Acceptance Criteria

Capture WHY and HOW directly from the live session rather than relying on stale static specs.

### A. Intent (WHY)
Extract from the user prompt, issue, ticket, or existing spec in 1–2 sentences:
- Record the **original intent verbatim** (or faithful paraphrase, aligned with `GLOSSARY.md` canonical domain terms) in `.engineering/changes/CHG-<id>.md` with YAML frontmatter.
- **Capture incrementally:** Create the `CHG-<id>.md` note at the start of work and update it live as requirements, arguments, and evidence emerge — never wait until the end of the session. When a new domain concept is resolved mid-session, update `GLOSSARY.md` inline immediately.
- **Never silently overwrite** original intent. If scope changes mid-session, append an entry under `Requirement Changes` with the reason and who approved it.

### B. Acceptance Criteria (HOW)
Capture behavioral criteria whenever:
- The user describes expected behavior
- The agent makes an implementation decision affecting behavior
- The user corrects the agent
- An edge case is raised or behavior changes

Write criteria in testable behavioral form (use Given/When/Then whenever state or edge cases matter):

```markdown
- [ ] **AC-1:** Given an outbound HTTP request that does not respond,
  when the configured timeout expires,
  then the request terminates and returns a controlled timeout error.
```

- Support both 1-line fixes (1–2 criteria) and large features.
- Keep `Unresolved Questions` explicit; never guess silently on ambiguous behavior.

---

## 2. ARGUE — Multi-Agent Pre-Implementation Challenge

Challenge the design *before* a PR exists so bad abstractions, missing edge cases, and over-engineering are caught early.

### Agent Roles (Two Distinct Objectives)

- **Agent A — Author:**
  - Explains the proposed approach and why it fits the repository's architecture, `GLOSSARY.md` domain model, and `CODING-STANDARDS.md`.
  - Defends technical trade-offs and explicitly calls out risks/limitations.
- **Agent B — Challenger / Reviewer:**
  - Actively challenges the proposal (must **not** rubber-stamp or default to agreement).
  - Probes for bugs, edge cases, security/performance issues, unnecessary complexity, missing acceptance criteria, `GLOSSARY.md` terminology drift (fuzzy or banned synonyms), `CODING-STANDARDS.md` violations, and simpler alternatives.

### Orchestration Fallback (Environment-Aware)

1. **When subagent orchestration is available:** Spawn an independent read-only Challenger subagent with the change record (Intent + Acceptance Criteria + proposed plan/diff) and a clean context so it has no sunk-cost bias from writing the proposal.
2. **When only a single agent is available:** Perform an explicit adversarial pass in a separate structured block (`## Challenger Critique`) adopting the Reviewer objective, then respond as Author. Do not pretend two independent agents ran if only one did.

### Recording Disagreements

Every meaningful disagreement must be logged inside the `Argue Log` section of `.engineering/changes/CHG-<id>.md` (linking any prior `[[DEC-*]]` or `INV-*` records consulted, and promoting the outcome to `.engineering/decisions/DEC-<id>.md` if it carries architectural, product, or security weight):

- **Disputed point:** What was challenged
- **Author position:** Why the author chose the approach
- **Challenger position:** Why the reviewer challenged it
- **Alternatives considered:** Concrete options evaluated
- **Outcome classification** (choose exactly one):
  1. `Accepted` — Original approach retained with rationale
  2. `Fixed` — Implementation or plan changed to address the challenge
  3. `Accepted Risk` — Known issue intentionally not fixed (must state owner/approver)
  4. `Deferred` — Tracked for a separate follow-up task/PR
  5. `Human Decision Required` — Agents cannot safely decide; escalated to Step 5 (Debate)

> Do not force agents to "fix" every minor critique — unnecessary fixes add complexity.

---

## 3. DEBATE — Human Review of Decisions & Permanent Decision Log

Humans should spend review time evaluating **decisions**, not reverse-engineering hundreds of lines of generated code.

### Where Decisions Originate

Capture decisions from all three sources:
1. **Coding session:** User corrections, requirement shifts, architectural/UX trade-offs, edge-case rules.
2. **Agent arguments:** Disagreements from `ARGUE`, accepted risks, deferred follow-ups, rejected alternatives.
3. **Verification failures:** Implementation pivots after failing tests, revised acceptance criteria, accepted limitations.

### Decision Statuses

Every recorded decision in `.engineering/decisions/DEC-<id>.md` carries YAML frontmatter with `approval: human-approved | agent-recommended` and one `status`:

| Status | Meaning | Human Action |
|---|---|---|
| `settled` | Resolved cleanly within existing conventions/invariants | Skim; reopen only if you disagree |
| `human-review-required` | Involves product, security, architecture, or risk trade-off | Must review and explicitly approve or redirect |
| `reopened` | A previously settled decision is being challenged | Discuss trade-offs and record updated outcome |
| `follow-up-required` | Approved with a tracked follow-up task/PR | Confirm follow-up owner and scope |
| `superseded` | Replaced by a newer `DEC-*` (kept in place with `superseded_by`) | Historical lineage preserved; follow `superseded_by` link |

### Rules for Durable Decisions

- **Never** let agents silently make high-impact architectural, product, or security decisions, and always distinguish `agent-recommended` proposals from `human-approved` decisions.
- **Decisions outlive PRs:** Store each durable decision as its own note under `.engineering/decisions/DEC-<id>.md`, link it via `[[DEC-<id>]]` inside vault notes (`.engineering/INDEX.md` and `CHG-<id>.md`), and use standard relative Markdown links in the PR body.
- **Supersede in place:** Never delete or move a superseded decision into an archive folder (moving breaks GitHub links). Keep it in `.engineering/decisions/`, set `status: superseded` and `superseded_by: "[[DEC-NNN-new-slug]]"`, and link `supersedes: ["[[DEC-OLD-slug]]"]` from the new decision.
- Before starting new work in an area, progressively retrieve `.engineering/INDEX.md` and relevant `.engineering/decisions/` notes so future sessions inherit institutional context instead of re-litigating settled trade-offs.
