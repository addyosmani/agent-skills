# The Complete Engineering Playbook: 20 Practical Scenarios

> **Purpose:** A practical, self-contained educational playbook teaching how to apply the repository's existing engineering skills, personas, planning discipline, and Anti-Slop methodology across 20 real-world software engineering situations — using **Claude Code**, **Google Antigravity**, or both.
>
> **Reference Stack Used in Examples:** SvelteKit 5, TypeScript, Tailwind CSS v4, Node.js, Supabase PostgreSQL, External AI Services, and Capacitor Mobile (illustrated through an LMS platform with scanned PDF textbooks, an AI student assistant, and subscriptions).

---

## How to Read This Playbook: Source-of-Truth Labels

Throughout this document, established rules are strictly separated from commentary and new suggestions:

- **`[Existing Rule]`** — Already established in this repository's skills (`skills/`), personas (`agents/`), or documentation (`AGENTS.md`, `CLAUDE.md`, `docs/agents.md`, `docs/antigravity-setup.md`).
- **`[Explanation]`** — Educational clarification of *why* an existing rule works and how to apply it.
- **`[Recommendation]`** — A practical improvement or pattern proposed for your workflow, not yet an established rule.
- **`[Gap]`** — Missing, outdated, or ambiguous documentation requiring an explicit human decision.

### Repository Baseline & Architecture

This playbook reflects the verified baseline of the `agent-skills` repository:

1. **`[Existing Rule]` 28-Skill Catalog (`skills/`):** All 28 skills are present on this branch, including **`anti-slop-engineering`** (`full`, `focused`, and `onboarding` modes) and **`capacitor-mobile`** (SvelteKit `adapter-static`, safe areas, `isNativePlatform()` guards, WebView debugging, and mobile release checks).
2. **`[Existing Rule]` 5 Specialist Personas (`agents/`):** `code-reviewer`, `security-auditor`, `test-engineer`, `web-performance-auditor`, and `accessibility-auditor` — registered across Claude Code and Google Antigravity (`docs/agents.md`, `docs/antigravity-setup.md`).
3. **`[Existing Rule]` Three-Layer Orchestration (`docs/agents.md`):**
   - **Skills** (`skills/<name>/SKILL.md`) = the *how* (workflows with steps and exit criteria).
   - **Personas** (`agents/<role>.md`) = the *who* (single perspective and report format). **Personas never invoke other personas.**
   - **Commands / User** (`.claude/commands/*.md` or direct invocation) = the *when* (orchestration). The only endorsed multi-persona pattern is **parallel fan-out with a merge step** (e.g., `/ship-check`).

### Tool-Independent Core vs. Tool-Specific Configuration

- **Universal (Tool-Independent):** Repository discovery, progressive context loading, specs, planning, GitHub Issues, ADRs, TDD, code review, Git branches/PRs, evidence collection, and Anti-Slop records.
- **Claude Code Specifics (`[Existing Rule]`):** Reads `CLAUDE.md` and `.claude/commands/*.md`; auto-discovers plugin `skills/` and `agents/` as subagents (`subagent_type`) or experimental Agent Teams (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`). Plugin agents silently ignore `hooks`, `mcpServers`, and `permissionMode` frontmatter.
- **Google Antigravity Specifics (`[Existing Rule]`):** Installs plugins via `agy plugin install` into `~/.gemini/config/plugins/agent-skills/` and discovers `SKILL.md` files on demand; reads project `AGENTS.md`. In affected `agy` 1.1.x releases, legacy `commands/*.toml` short wrappers (`/spec`, `/build`, `/ship-check`) do not appear in the catalog — invoke skills directly via `/agent-skills:<skill-name>` and personas from `/agents`.

---

# PART I — THE 20 PRACTICAL SCENARIOS

---

## Scenario 1: Joining an Existing Repository for the First Time

### A. Situation
You inherit an existing Node.js + SvelteKit 5 LMS repository with sparse documentation. You do not know how routes, business logic, Supabase tables, authentication, coding conventions, tests, or deployments are organized. A stakeholder asks you to "fix a small signup bug right away."

### B. Learning Objectives
- Perform structured, read-only repository discovery before touching any code.
- Load context progressively instead of dumping the entire codebase into an agent's context window.
- Produce a reusable onboarding report that surfaces gaps without inventing unwritten rules.

### C. Recommended Workflow
1. **Inspect repository manifests and top-level layout.**
   - *What to do:* Read `package.json`, `svelte.config.*`, `tsconfig.json`, `supabase/` (if present), CI workflows (`.github/workflows/`), and top-level directories.
   - *Why it matters:* Establishes ground truth for runtime versions, package manager, test runner, and build pipeline (`[Existing Rule]` — Verify With What the Project Has).
   - *Information needed:* Repository root access.
   - *Output produced:* Verified tech-stack inventory.
   - *If skipped:* Agents guess wrong commands (`npm` vs `pnpm`, Svelte 4 vs Svelte 5 runes, Tailwind v3 vs v4).
2. **Read existing agent instructions and engineering docs.**
   - *What to do:* Check `AGENTS.md`, `CLAUDE.md`, `README.md`, `CONTRIBUTING.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `docs/adr/`, and `.engineering/` (if present).
   - *Why it matters:* Prevents duplicating rule systems or violating established conventions.
   - *Information needed:* Repo documentation files.
   - *Output produced:* Inventory of active rules vs. missing docs.
   - *If skipped:* You contradict team conventions on your very first PR.
3. **Trace entry points and critical vertical slices.**
   - *What to do:* Trace one request end-to-end: SvelteKit `+page.svelte` → `+page.server.ts` / `hooks.server.ts` → Node.js service layer → Supabase query / RLS policies.
   - *Why it matters:* Reveals where business logic and auth *actually* live (code is ground truth).
   - *Information needed:* Source tree and config files.
   - *Output produced:* Architecture & module boundary map.
   - *If skipped:* Logic gets placed in the wrong layer (e.g., auth checks in client components).
4. **Run existing verification commands read-only.**
   - *What to do:* Execute existing test, type-check, and lint commands to establish a clean baseline.
   - *Why it matters:* Distinguishes pre-existing failures from regressions you introduce later.
   - *Information needed:* Scripts from `package.json` and CI configs.
   - *Output produced:* Baseline health report (`PASS` / `FAIL` / `BLOCKED`).
   - *If skipped:* You waste hours debugging tests that were already broken on `main`.
5. **Write an Onboarding Report and list documentation gaps.**
   - *What to do:* Summarize stack, module map, auth flow, test commands, deployment target, and missing docs/invariants for human review.
   - *Why it matters:* Turns ephemeral exploration into persistent team knowledge.
   - *Information needed:* Findings from steps 1–4.
   - *Output produced:* Onboarding report (and optional proposed `.engineering/` bootstrap).
   - *If skipped:* The next session or agent repeats the same discovery cost from scratch.

### D. Skills and Personas
- **`context-engineering`** *(Essential)* — Activated at Step 1 to structure progressive context loading without overflowing the context window.
- **`anti-slop-engineering`** *(Essential — `onboarding` mode)* — Activated when bootstrapping opt-in repository invariants, human ownership, and `.engineering/` foundations.
- **`using-agent-skills`** *(Optional)* — Only needed if your harness does not auto-route skills from frontmatter descriptions (`[Existing Rule]` — do not double-load routers).
- **Personas:** *Unnecessary* during initial discovery. Do not invoke `code-reviewer` or `security-auditor` until you know what exists or are running a formal assessment (Scenario 2).

### E. Repository and GitHub Artifacts
- **Onboarding Report** (e.g., `docs/onboarding-report.md` or `.engineering/ARCHITECTURE.md` draft).
- **Proposed `.engineering/INDEX.md`, `OWNERSHIP.md`, `invariants/registry.md`** (in `Proposed` status only — never auto-activated).
- **Example Onboarding Summary Block:**
```markdown
## Verified Baseline (Commit `a1b2c3d`)
- Stack: SvelteKit 5 (`svelte@5.x`), Tailwind CSS v4, TypeScript 5, Supabase Postgres
- Auth entry: `src/hooks.server.ts` (creates per-request Supabase client via `@supabase/ssr`)
- Verification: `pnpm check` (PASS), `pnpm test:unit` (14/14 PASS), E2E (NOT CONFIGURED)
- Gaps (`[Gap]` in target repo): No `GLOSSARY.md`, no RLS test suite, deployment target undocumented
```

### F. Agent Responsibilities
- **Universal:** Read-only inspection only; never modify source code during onboarding; mark unverified items `UNKNOWN` or `NOT RUN`.
- **Claude Code:** Reads `CLAUDE.md` automatically; invoke skills via slash commands or prompt; use read-only subagents if scanning large monorepos.
- **Antigravity:** Reads `AGENTS.md`; invoke `/agent-skills:context-engineering` or `/agent-skills:anti-slop-engineering`; use the read-only `research` subagent for broad codebase surveys.
- **Handoff & Review:** Output a concise Markdown onboarding report pinned to `git rev-parse --short HEAD` for human sign-off before any feature or bugfix starts.

### G. Mode Selection
**`onboarding` mode** (read-only discovery + proposed opt-in repository foundations). `full` mode and `focused` mode are for *changing* code; running them before understanding the repo leads to blind edits. Switch to `focused` mode *after* discovery to fix the signup bug.

### H. Expected Deliverables
- Verified tech stack and command baseline (`PASS` / `FAIL` / `NOT RUN`).
- Module & auth flow map pointing to exact file paths.
- Explicit list of missing documentation and proposed invariants awaiting human approval.

### I. Common Mistakes
1. **Fixing the signup bug immediately while "exploring":** Mixes unverified assumptions with code changes and risks breaking hidden invariants. *Fix:* Complete discovery first, then open a clean branch.
2. **Dumping every file into context:** Exhausts the context window and degrades reasoning. *Fix:* Read manifests → entry points → targeted vertical slice (`context-engineering`).
3. **Auto-activating inferred rules:** Treating guessed conventions as hard invariants creates false-positive friction. *Fix:* Log inferred rules as `Proposed` for human approval.

### J. Decision Exercise
You open `src/routes/signup/+page.server.ts` during onboarding and spot an obvious typo causing the signup bug. It's a 1-line fix. Should you fix and commit it immediately inside your onboarding session, or finish the onboarding report first?

### K. Expert Walkthrough
**Decision:** Finish the read-only onboarding baseline first, record the suspected bug with file/line evidence, and then fix it in a separate `focused` mode task on a clean branch.
**Alternatives considered:** Fixing inline (faster by 5 minutes, but skips checking existing auth invariants, test baseline, and branch conventions).
**Tradeoff:** Slight upfront delay in exchange for a verified baseline and zero unreviewed side effects.
**Verification:** Confirm `git status --short` is clean after discovery, get human confirmation on the onboarding report, then open a focused bugfix branch with a regression test.

---

## Scenario 2: Assessing the Entire Project's Architecture and Code Quality

### A. Situation
After 9 months of rapid feature delivery, your SvelteKit + Node.js + Supabase LMS feels brittle. You suspect duplicated business logic across routes and services, leaky module boundaries, inconsistent error handling, security gaps, slow pages, and missing tests.

### B. Learning Objectives
- Run an evidence-backed, project-wide assessment without modifying production code.
- Classify findings by severity, blast radius, and business impact.
- Convert raw findings into a prioritized technical-debt roadmap.

### C. Recommended Workflow
1. **Define assessment scope and baseline.**
   - *What to do:* Pin the exact commit SHA (`git rev-parse --short HEAD`) and list all subsystems in scope (frontend, API, DB/RLS, AI service, mobile wrapper).
   - *Why it matters:* Ensures every finding is reproducible against the same snapshot.
   - *Information needed:* Onboarding map (Scenario 1) and clean `main` checkout.
   - *Output produced:* Assessment charter.
   - *If skipped:* Scope drifts into random nitpicking while critical risks go unchecked.
2. **Collect quantitative and static evidence first.**
   - *What to do:* Run type-checkers, linters, dependency audit (`npm audit` / `pnpm audit`), test coverage, bundle size, and file-size hotspots (`wc -l`).
   - *Why it matters:* Grounds the audit in objective facts before subjective review.
   - *Information needed:* Project tooling.
   - *Output produced:* Raw metrics table.
   - *If skipped:* Findings become opinions ("code looks messy") instead of verifiable evidence.
3. **Run targeted architectural and quality reviews.**
   - *What to do:* Inspect coupling, duplicated domain logic, auth/RLS boundaries, error handling, and missing tests across modules.
   - *Why it matters:* Reveals structural root causes rather than surface symptoms.
   - *Information needed:* Source code, schema/migrations, API handlers.
   - *Output produced:* Categorized findings list with exact `file:line` citations.
   - *If skipped:* Teams patch symptoms while structural rot worsens.
4. **Classify severity, impact, and effort.**
   - *What to do:* Tag each finding `Critical / High / Medium / Low`, estimate blast radius and fix effort, and separate *correctness/security* from *maintainability*.
   - *Why it matters:* Prevents spending a sprint refactoring clean code while an auth bypass ships.
   - *Information needed:* Finding list + product priorities.
   - *Output produced:* Prioritized risk matrix.
   - *If skipped:* Everything looks urgent and nothing gets fixed cleanly.
5. **Produce an improvement roadmap (without editing code).**
   - *What to do:* Group approved remediation into phased Epics/Issues (Quick Wins, Security Must-Fixes, Structural Refactors, Deferred Debt).
   - *Why it matters:* Keeps assessment strictly separated from implementation approval.
   - *Information needed:* Prioritized risk matrix.
   - *Output produced:* Standalone assessment report + proposed GitHub Issues (only created after human approval).
   - *If skipped:* Agents silently launch massive unapproved refactors.

### D. Skills and Personas
- **`code-review-and-quality`** *(Essential)* — Provides the five-axis review rubric and severity labels.
- **`security-and-hardening`**, **`performance-optimization`**, **`accessibility-engineering`** *(Optional)* — Activate only for domains in scope.
- **`code-reviewer`**, **`security-auditor`**, **`test-engineer`** *(Essential personas — parallel fan-out)* — Independent read-only perspectives merged by the main agent (`[Existing Rule]` — `docs/agents.md`).
- **`web-performance-auditor`**, **`accessibility-auditor`** *(Optional personas)* — Add when frontend UX/CWV is part of the assessment.
- **Unnecessary:** `incremental-implementation`, `shipping-and-launch` (no code is being written or shipped).

### E. Repository and GitHub Artifacts
- **Assessment Report:** `docs/assessments/YYYY-MM-DD-project-assessment.md` (read-only deliverable).
- **Finding Entry Format:**
```markdown
| ID | Severity | Axis | Location | Evidence | Impact | Recommended Action |
|---|---|---|---|---|---|---|
| F-01 | Critical | Security | `src/routes/api/books/+server.ts:42` | Queries `books` with service-role key without checking `locals.user.role` | Any authenticated student can read teacher-only exams | Enforce user-scoped Supabase client + RLS test |
```

### F. Agent Responsibilities
- **Universal:** Strictly read-only; every finding must cite `file:line` or exact command output; never auto-fix findings during assessment.
- **Claude Code:** Fan out `code-reviewer`, `security-auditor`, and `test-engineer` as parallel subagents; main agent synthesizes and deduplicates.
- **Antigravity:** Invoke specialist personas or read-only `research` subagents sequentially or in parallel, then merge findings in the coordinator session.
- **Boundary:** Zero edits to `src/`, `supabase/`, or config files.

### G. Mode Selection
**`Assessment`** (read-only diagnostic). Neither `full` mode nor `focused` mode applies yet because no code change has been approved. Once the human approves specific findings, each remediation enters `full` mode or `focused` mode based on risk.

### H. Expected Deliverables
- Pinned-SHA assessment report with evidence-backed findings, severity matrix, and phased roadmap.
- Clean `git status --short` proving no application files were altered.

### I. Common Mistakes
1. **Auto-fixing issues during the assessment:** Produces giant, unapproved, untestable diffs. *Fix:* Enforce a hard read-only boundary until human triage completes.
2. **Weak, citation-free findings:** *"Auth seems weak"* vs. *"Line 42 uses `supabaseAdmin` bypassing RLS."* *Fix:* Reject any finding without `file:line` or command output.
3. **Treating all technical debt as equal priority:** Polishing folder names while a Critical RLS leak exists. *Fix:* Rank Security & Data Integrity above Maintainability.

**Good vs. Bad Agent Response:**
- *Weak:* "I reviewed the repo and found duplicated code, slow queries, and some security concerns. I went ahead and refactored 12 files to clean it up." *(Unapproved edits, zero evidence, high regression risk.)*
- *Better:* "Assessment on commit `8f9a1b2` found 1 Critical security issue (`F-01`), 3 High architectural coupling issues (`F-02`–`F-04`), and 6 Medium test gaps. No files were modified. Approve which items should become GitHub Issues."

### J. Decision Exercise
During a project-wide assessment, you discover a hardcoded third-party API key committed in `src/lib/ai/client.ts`. Do you immediately delete it and force-push history, or keep the assessment read-only and escalate?

### K. Expert Walkthrough
**Decision:** Stop, keep the assessment read-only, immediately alert the human owner as a `Critical` finding, and advise them to **rotate/revoke the leaked credential first** before removing it from code/history.
**Alternatives considered:** Silently deleting the line (useless because the key is already exposed in Git history and unrotated; also violates assessment boundaries and destructive-git rules).
**Tradeoff:** Requires immediate human intervention, but actually neutralizes the security risk instead of hiding it.
**Verification:** Human confirms key rotation, then a dedicated `full` mode PR removes the secret and adds a secret-scanning check (`git-workflow-and-versioning`).

---

## Scenario 3: Replacing Obsidian with Markdown and GitHub Issues

### A. Situation
Your team previously kept decisions, specs, and task checklists inside an Obsidian vault. Now you want a simpler, repository-native system using plain Markdown in Git and **GitHub Issues** for task tracking — without forcing every developer or AI agent to install Obsidian.

### B. Learning Objectives
- Separate **Documentation**, **Project Knowledge**, **Task State**, **Decisions**, and **Evidence** so each has exactly one source of truth.
- Prevent competing task boards between Markdown checklists and GitHub Issues.
- Keep Obsidian as an optional human viewer rather than a technical dependency.

### C. Recommended Workflow
1. **Assign a single source of truth for each information type.**
   - *What to do:* Define the ownership table: GitHub Issues = live task status/assignees/sprint state; Markdown in Git = specs, ADRs (`DEC-*`), invariants, architecture, glossary; PRs & CI = verification evidence.
   - *Why it matters:* Eliminates drift where a Markdown checklist says "In Progress" while the GitHub Issue was closed last week.
   - *Information needed:* Existing Obsidian notes and active GitHub Issues.
   - *Output produced:* Knowledge Architecture policy (e.g., in `docs/` or `.engineering/INDEX.md`).
   - *If skipped:* Agents read stale task lists in Markdown and redo completed work.
2. **Migrate durable knowledge into plain repository Markdown.**
   - *What to do:* Move architecture maps, ADRs/decisions, glossary, coding standards, and invariants into version-controlled Markdown files with YAML frontmatter.
   - *Why it matters:* Any AI agent (`rg`, `read_file`) and any human on GitHub can read it with zero plugins.
   - *Information needed:* Existing Obsidian vault contents.
   - *Output produced:* Clean Markdown knowledge tree tracked in Git.
   - *If skipped:* Institutional memory remains trapped on one person's laptop.
3. **Move all task tracking exclusively to GitHub Issues.**
   - *What to do:* Convert open Obsidian checklists into GitHub Issues linked to their Markdown spec/ADR, then delete task-status tracking from Markdown files.
   - *Why it matters:* GitHub Issues provide comments, labels, assignees, milestones, and PR auto-closing (`Closes #42`).
   - *Information needed:* Open tasks from the vault.
   - *Output produced:* Linked GitHub Issues + clean, status-free Markdown specs.
   - *If skipped:* Teams maintain two task trackers and both become untrustworthy.
4. **Configure optional Obsidian compatibility without lock-in.**
   - *What to do:* Add `.obsidian/workspace*` and `.obsidian/cache` to `.gitignore`; avoid Obsidian-only plugins (Dataview JS blocks required for understanding) and use standard Markdown links in PRs.
   - *Why it matters:* Humans who enjoy Obsidian's graph view can still open the folder, while agents and GitHub users never depend on it.
   - *Information needed:* `.gitignore` rules.
   - *Output produced:* Zero-dependency Markdown vault.
   - *If skipped:* Personal Obsidian UI state pollutes Git diffs and plugin syntax breaks GitHub rendering.

### D. Skills and Personas
- **`documentation-and-adrs`** *(Essential)* — Structures ADRs and durable technical docs cleanly.
- **`context-engineering`** *(Essential)* — Keeps the Markdown knowledge map lean for progressive agent retrieval.
- **`anti-slop-engineering`** *(Optional — `onboarding` mode)* — Useful if opting into `.engineering/` templates.
- **Personas:** *Unnecessary* (documentation architecture migration, not code audit).

### E. Repository and GitHub Artifacts
| Information Type | Single Source of Truth | Example Location |
|---|---|---|
| **Documentation** (how to run/use) | Repo Markdown | `README.md`, `docs/` |
| **Project Knowledge** (architecture, glossary, standards) | Repo Markdown | `.engineering/ARCHITECTURE.md`, `GLOSSARY.md` |
| **Task State** (open, in progress, blocked, done) | **GitHub Issues** | `Issue #42` (linked to spec/ADR) |
| **Decisions** (why we chose X over Y) | Repo Markdown ADRs | `docs/adr/` or `.engineering/decisions/DEC-*.md` |
| **Evidence** (proof it works on `HEAD`) | PR Body + CI + Change Record | PR #88 + `.engineering/changes/CHG-*.md` |

### F. Agent Responsibilities
- **Universal:** Read specs/ADRs from Markdown, read live task status from GitHub Issues (`gh issue view`), never duplicate live Issue status into Markdown.
- **Claude Code / Antigravity:** Both read plain Markdown natively via file tools and query GitHub Issues via `gh` CLI (or GitHub MCP if configured). Neither requires Obsidian.

### G. Mode Selection
**`onboarding` mode** (or `focused` mode if migrating a small doc folder in an already-onboarded repo). No runtime code changes occur.

### H. Expected Deliverables
- Clean Markdown knowledge directory in Git with `.obsidian/workspace*` gitignored.
- Active tasks migrated to GitHub Issues with back-links to specs/ADRs.
- Zero duplicate task-status trackers in Markdown.

### I. Common Mistakes
1. **Keeping a `TASKS.md` status board alongside GitHub Issues:** They diverge within 48 hours. *Fix:* Markdown holds *durable specs/decisions*; GitHub Issues hold *live task state*.
2. **Relying on Obsidian Dataview queries to display critical tables:** Invisible to GitHub and AI agents. *Fix:* Write plain Markdown tables.
3. **Committing `.obsidian/workspace.json`:** Causes noisy merge conflicts every time someone opens Obsidian. *Fix:* Gitignore personal workspace files.

### J. Decision Exercise
A developer suggests keeping a "Completed Tasks" checkbox list inside `docs/architecture.md` so AI agents can see what's finished without calling `gh issue list`. Should you allow this?

### K. Expert Walkthrough
**Decision:** Reject the duplicate task list in `docs/architecture.md`. Keep `ARCHITECTURE.md` focused strictly on *current verified system boundaries* (updated only when structure changes), and keep task status in GitHub Issues.
**Alternatives considered:** Syncing Markdown checklists via GitHub Actions (adds brittle automation for zero real gain).
**Tradeoff:** Agents must run `gh issue list` for task state, which is cheap and always accurate, while `ARCHITECTURE.md` stays clean and merge-conflict-free.
**Verification:** Confirm `ARCHITECTURE.md` contains zero task checkboxes and every active Issue links to its relevant spec/ADR.

---

## Scenario 4: Dealing with Conflicting or Outdated Documentation

### A. Situation
While preparing a caching task, you read `docs/architecture.md`, which says *"All session and book-metadata caching uses Redis."* An older `AGENTS.md` also instructs agents to *"always invalidate Redis keys on book updates."* However, `package.json`, `docker-compose.yml`, and `src/` contain **zero** references to Redis — the app now uses Supabase Postgres + in-memory/HTTP cache headers.

### B. Learning Objectives
- Resolve conflicts between documentation, ADRs, agent instructions, and live code.
- Know when to trust code, when to trust an ADR, and when to escalate to a human.
- Preserve historical decisions via superseding rather than silent deletion.

### C. Recommended Workflow
1. **Verify claims against implementation and runtime config.**
   - *What to do:* Search codebase, manifests, environment templates (`.env.example`), Docker/CI configs, and `git log -S "redis"` to confirm whether Redis was intentionally removed.
   - *Why it matters:* Code + Git history reveal what *actually* runs in production.
   - *Information needed:* Repo source, config, and Git history.
   - *Output produced:* Fact sheet with exact commits/files proving Redis is absent.
   - *If skipped:* Agent wastes hours installing Redis or writing dead invalidation code.
2. **Check ADRs and decision logs for intent.**
   - *What to do:* Search `docs/adr/` or `.engineering/decisions/` for any Redis adoption or removal ADR.
   - *Why it matters:* Distinguishes *intentional architectural evolution* (old doc forgot to update) from *accidental drift/bug* (someone broke an intended invariant).
   - *Information needed:* Historical ADRs and PR history.
   - *Output produced:* Classification: *Stale Doc* vs. *Unapproved Drift*.
   - *If skipped:* You might "update docs" to rubber-stamp an accidental architectural regression.
3. **Escalate ambiguity to a human when intent is unclear.**
   - *What to do:* If Git history shows Redis was removed without an ADR, ask the human owner: *"Was Redis intentionally retired in favor of HTTP/Postgres caching, or was this an unintended removal?"*
   - *Why it matters:* Agents must not silently rewrite architectural intent (`[Existing Rule]`).
   - *Information needed:* Evidence from steps 1–2.
   - *Output produced:* Explicit human confirmation.
   - *If skipped:* Silent assumptions create Context Debt.
4. **Supersede historical records and update active docs safely.**
   - *What to do:* Mark the old Redis ADR `status: superseded` with `superseded_by: DEC-NNN-remove-redis`, update `docs/architecture.md` and `AGENTS.md`, and keep the historical ADR readable.
   - *Why it matters:* Future agents learn *why* Redis was removed instead of proposing to re-add it next quarter.
   - *Information needed:* Human approval.
   - *Output produced:* Superseding ADR + clean `AGENTS.md` + updated architecture doc.
   - *If skipped:* Deleting the old ADR erases institutional memory.

### D. Skills and Personas
- **`doubt-driven-development`** *(Essential)* — Challenges assumptions when docs and code disagree.
- **`documentation-and-adrs`** *(Essential)* — Properly supersedes historical ADRs without deleting history.
- **`anti-slop-engineering`** *(Essential — `focused` mode)* — Captures the verified decision update and clean-`HEAD` proof without ceremony.
- **Personas:** *Unnecessary* unless the drift indicates a security regression (`security-auditor`).

### E. Repository and GitHub Artifacts
- **Updated Old ADR (in place, never deleted):**
```yaml
---
id: DEC-004
title: Use Redis for Session and Book Metadata Caching
status: superseded
superseded_by: "[[DEC-019-retire-redis-use-http-and-postgres-cache]]"
---
```
- **New Superseding ADR** (`DEC-019`) explaining why Redis was removed and what replaced it.
- **Updated `AGENTS.md` and `docs/architecture.md`** removing stale Redis invalidation instructions.

### F. Agent Responsibilities
- **Universal:** Treat conflicting docs as a stop-and-verify trigger; cite `git log` evidence; wait for human sign-off before declaring an architectural shift intentional.
- **Claude Code / Antigravity:** Ensure *both* `CLAUDE.md` (if present) and `AGENTS.md` are checked so stale Redis rules do not survive in one tool's instruction file.

### G. Mode Selection
**`focused` mode** for the documentation/ADR cleanup PR once human intent is confirmed. Escalate to `full` mode only if the human says *"Redis was removed by mistake — put it back."*

### H. Expected Deliverables
- Verified Git/code evidence explaining the discrepancy.
- Human-confirmed superseding ADR (`DEC-*`) with old ADR marked `superseded` in place.
- Synchronized `AGENTS.md` / `docs/architecture.md` with zero lingering Redis instructions.

### I. Common Mistakes
1. **Blindly obeying `AGENTS.md` and adding Redis back:** Destroys months of simplification because of a stale instruction line. *Fix:* Cross-check instructions against actual code/manifests first.
2. **Deleting the old Redis ADR:** Erases the rationale, causing future engineers to debate Redis all over again. *Fix:* Mark `superseded` and link the replacement ADR.
3. **Fixing `CLAUDE.md` while forgetting `AGENTS.md` (or vice versa):** Leaves contradictory rules across tools. *Fix:* Grep the entire repo for the deprecated term.

### J. Decision Exercise
You find an ADR from 2025 stating *"All file uploads must be virus-scanned before storage,"* but the current upload handler in `src/routes/api/upload/+server.ts` has no virus scan. Should you mark the ADR `superseded` to match the code?

### K. Expert Walkthrough
**Decision:** **No.** Never assume code overrides a security ADR. Surface this immediately as a potential **security regression / unimplemented invariant** and ask the human owner whether scanning was moved to an infrastructure layer (e.g., S3/Supabase hook) or accidentally dropped.
**Alternatives considered:** Updating the ADR to say "no scanning" (catastrophic if scanning is a compliance requirement).
**Tradeoff:** Stops immediate progress for a 2-minute human check, preventing a silent security hole.
**Verification:** Check infrastructure configs/edge functions for external scanning; if absent, open a High-severity security GitHub Issue instead of superseding the ADR.

---

## Scenario 5: Working Across Claude Code and Antigravity

### A. Situation
You use **Claude Code** for backend/API architecture work and **Google Antigravity** for SvelteKit UI and browser verification — both on the same repository, sometimes sequentially and sometimes in parallel.

### B. Learning Objectives
- Separate universal repository knowledge from tool-specific configuration.
- Execute clean sequential handoffs without losing context across tools.
- Coordinate parallel work safely using Git branches, strict file ownership, and shared PR reviews.

### C. Recommended Workflow
1. **Establish a single universal knowledge layer in Git.**
   - *What to do:* Keep architecture, specs, ADRs (`DEC-*`), invariants, `GLOSSARY.md`, and `CODING_STANDARDS.md` in tool-neutral Markdown files. Keep `CLAUDE.md` and `AGENTS.md` thin — pointing to the same shared docs rather than duplicating rules.
   - *Why it matters:* Prevents Claude Code and Antigravity from following diverging rulebooks.
   - *Information needed:* Existing repo instruction files.
   - *Output produced:* Thin tool pointers + single shared source of truth.
   - *If skipped:* You update a rule in `CLAUDE.md` and Antigravity violates it (or vice versa).
2. **Choose sequential vs. parallel execution deliberately.**
   - *What to do:* Run **sequentially** when Task B depends on Task A's schema or API contract; run **in parallel** only when tasks touch disjoint files after interfaces are frozen.
   - *Why it matters:* Parallel edits on coupled files guarantee merge conflicts and broken contracts.
   - *Information needed:* Dependency graph and file-ownership boundaries.
   - *Output produced:* Explicit ownership map per branch.
   - *If skipped:* Both agents edit `src/lib/types.ts` simultaneously and overwrite each other's changes.
3. **Isolate work on dedicated Git branches (or worktrees).**
   - *What to do:* Assign each agent its own branch (e.g., `feat/api-book-search` for Claude Code, `feat/ui-book-search` for Antigravity) with explicit non-overlapping file paths.
   - *Why it matters:* Git becomes the deterministic synchronization layer.
   - *Information needed:* Frozen interface/contract spec.
   - *Output produced:* Clean, isolated branches.
   - *If skipped:* Uncommitted working-tree collisions corrupt both agents' diffs.
4. **Write structured Markdown handoff notes when switching tools.**
   - *What to do:* Before switching from Tool A to Tool B, commit work to the branch and update the GitHub Issue / Change Record (`CHG-*`) with: exact commit SHA, completed AC, open questions, touched files, and next verification command.
   - *Why it matters:* Chat history does not transfer between Claude Code and Antigravity — Git and Markdown do.
   - *Information needed:* Current branch state and test results.
   - *Output produced:* Tool-agnostic handoff block.
   - *If skipped:* The second tool hallucinates context or redoes work.
5. **Apply identical review and verification bars regardless of tool.**
   - *What to do:* Every PR — whether authored by Claude Code or Antigravity — runs the same CI checks, invariants, and persona/human review.
   - *Why it matters:* Quality depends on evidence on `HEAD`, never on which agent wrote the code.
   - *Information needed:* PR diff + verification output.
   - *Output produced:* Verified, merge-ready PR.
   - *If skipped:* Tool bias lets unverified changes slip through.

### D. Skills and Personas
- **`context-engineering`** *(Essential)* — Structures compact handoffs and progressive context loading across tools.
- **`git-workflow-and-versioning`** *(Essential)* — Enforces clean branches, atomic commits, and conflict-free integration.
- **`anti-slop-engineering`** *(Essential — `full` or `focused` mode)* — Standardizes evidence and audit trails across tools.
- **`code-reviewer`** *(Optional persona)* — Provides an independent second-tool or fresh-context review before merge.

### E. Repository and GitHub Artifacts
- **Safe Sequential Handoff Example (posted on GitHub Issue #54 or in `CHG-*.md`):**
```markdown
### Handoff: Claude Code → Antigravity
- **Branch & Commit:** `feat/book-search-api` @ `4c91e02` (pushed, clean tree)
- **Completed:** `GET /api/books/search?q=` implemented + 8 Vitest integration tests PASS
- **Frozen Contract:** `src/lib/contracts/book-search.ts` (do not modify without backend sign-off)
- **Next Owner (Antigravity):** Build SvelteKit 5 search UI in `src/routes/books/+page.svelte`
- **Verification Required:** `pnpm check`, `pnpm test`, + before/after browser screenshot (`0` console errors)
```

### F. Agent Responsibilities
| Concern | Universal Principle | Claude Code Specifics | Antigravity Specifics |
|---|---|---|---|
| **Repo instructions** | Thin pointers to shared docs | Reads `CLAUDE.md` | Reads `AGENTS.md` |
| **Skill invocation** | Match intent → workflow | Auto-discovers plugin skills; `.claude/commands/` (`/spec`, `/plan`, `/ship-check`) | Auto-discovers plugin skills; direct `/agent-skills:<skill>` (avoid relying on legacy `commands/*.toml` in `agy` 1.1.x) |
| **Subagents / Personas** | Single role; no persona-to-persona calls | `Agent` tool (`subagent_type`) or experimental Agent Teams | `/agents` personas or `invoke_subagent` (`research`, `self`) |
| **Shared state** | Git commits, Markdown specs/ADRs, GitHub Issues | Never rely on Claude chat history for Antigravity | Never rely on Antigravity conversation history for Claude |

### G. Mode Selection
Match the underlying change: **`focused` mode** for a small single-agent handoff, **`full` mode** when coordinating parallel multi-layer work across both tools.

### H. Expected Deliverables
- Disjoint branch/file ownership plan (for parallel work) or committed handoff note with exact SHA (for sequential work).
- Zero conflicting instruction rules between `CLAUDE.md` and `AGENTS.md`.
- Identical verification proof on both PRs.

### I. Common Mistakes
1. **Running Claude Code and Antigravity simultaneously in the same working directory:** They overwrite each other's uncommitted edits and confuse `git status`. *Fix:* Use separate Git worktrees/branches or run sequentially.
2. **Duplicating 300 lines of rules in both `CLAUDE.md` and `AGENTS.md`:** Rules immediately drift out of sync. *Fix:* Keep rules in shared Markdown (`CODING_STANDARDS.md`, `.engineering/invariants/registry.md`) and link from both files.
3. **Copying chat transcripts as handoffs:** Bloats context with dead ends. *Fix:* Hand off commit SHA, frozen contract path, completed AC, and remaining AC.

### J. Decision Exercise
You want Claude Code to add a new `difficulty_level` column in Supabase + API response while Antigravity simultaneously builds the UI filter for `difficulty_level`. Should they run in parallel right now, or sequentially?

### K. Expert Walkthrough
**Decision:** Run **sequentially for contract definition**, then **in parallel for implementation**. First agree on and commit the tiny TypeScript contract + API shape (10 lines, 5 minutes). Once that contract commit is merged/branched, Claude Code implements the DB migration + API endpoint on Branch A while Antigravity builds the UI against a typed mock on Branch B.
**Alternatives considered:** Pure parallel with no contract (causes mismatched field names like `difficultyLevel` vs `difficulty_level`); pure sequential (safe, just slower).
**Tradeoff:** 5 minutes of upfront contract design eliminates integration rework.
**Verification:** Run integration tests after merging Branch A and rebasing Branch B onto it.

---
## Scenario 6: Turning a Vague Idea into Clear Requirements

### A. Situation
You want to add an AI assistant to your LMS. Your starting idea is one sentence: *"I want students to ask questions about their books and receive useful answers."* Almost everything is undefined: eligible students, book access boundaries, curriculum guardrails, answer generation (RAG vs. direct prompt), fallback behavior when no answer exists, conversation persistence, and security/quota limits.

### B. Learning Objectives
- Transform an ambiguous product wish into a testable, unambiguous specification before writing any code.
- Use `interview-me`, `idea-refine`, and `spec-driven-development` in the right sequence.
- Separate **Functional Requirements**, **Non-Functional Requirements**, **Constraints**, **Out of Scope**, and **Acceptance Criteria**.

### C. Recommended Workflow
1. **Surface hidden ambiguities via structured interviewing (`interview-me`).**
   - *What to do:* Have the agent ask targeted, high-leverage questions one cluster at a time: access rules (enrolled students only?), source corpus (only books in the student's active courses?), off-curriculum policy (refuse or answer with disclaimer?), persistence (save history per student?), and cost/rate limits.
   - *Why it matters:* Exposes product decisions that agents must *never* guess silently (`[Existing Rule]`).
   - *Information needed:* Initial idea + existing domain `GLOSSARY.md` (e.g., *Student*, *Enrollment*, *Textbook*).
   - *Output produced:* Answered decision log.
   - *If skipped:* Agents invent arbitrary product behavior and waste sprints on rework.
2. **Stress-test scope and trade-offs (`idea-refine`).**
   - *What to do:* Challenge V1 vs. V2 scope (e.g., V1 = single-book Q&A with citations; V2 = cross-book tutoring + quiz generation) and identify non-obvious failure modes (hallucinated citations, prompt injection from textbook text, latency).
   - *Why it matters:* Prevents V1 bloat and defines explicit non-goals.
   - *Information needed:* Interview answers + system constraints.
   - *Output produced:* Refined V1 scope + explicit **Out of Scope** list.
   - *If skipped:* Scope creeps mid-implementation.
3. **Write a formal, testable specification (`spec-driven-development`).**
   - *What to do:* Author `docs/specs/student-book-ai-assistant.md` containing: Intent (WHY), Actors & Permissions, Functional Requirements, Non-Functional Requirements (latency < 5s p95, daily quota, zero cross-tenant leaks), Security Constraints, Fallback Behavior ("I could not find this in your assigned book"), and Given/When/Then Acceptance Criteria.
   - *Why it matters:* Gives planning, implementation, and QA a single verifiable contract.
   - *Information needed:* Refined idea + existing architecture/invariants.
   - *Output produced:* Reviewable Markdown spec ready for human sign-off.
   - *If skipped:* Downstream planning (Scenario 7) and TDD have nothing objective to test against.

### D. Skills and Personas
- **`interview-me`** *(Essential)* — Activated first to extract missing product/security decisions from the human.
- **`idea-refine`** *(Essential)* — Activated second to tighten V1 scope and expose hidden risks.
- **`spec-driven-development`** *(Essential)* — Activated third to formalize requirements and Given/When/Then Acceptance Criteria.
- **`constraint-driven-development`** *(Optional)* — Useful when hard latency, cost, or AI-safety floors must be codified upfront.
- **Personas:** *Unnecessary* during initial ideation; optionally run `security-auditor` to review the finished spec before approval.

### E. Repository and GitHub Artifacts
- **Specification:** `docs/specs/student-book-ai-assistant.md`
- **Example Spec Excerpt (Before vs. After):**
```markdown
## Functional Requirements (V1)
- FR-1: Only Students with an active Enrollment may query Textbooks assigned to their Course.
- FR-2: Every answer must cite page number(s) from retrieved Textbook chunks.
- FR-3: If retrieval confidence < 0.72 or no chunks match, respond: "This topic was not found in your assigned textbook." (never fabricate).

## Non-Functional Requirements & Constraints
- NFR-1 (Security): Book access enforced server-side via Supabase RLS + Enrollment check.
- NFR-2 (Cost): Max 30 questions/student/day (tracked server-side).
- NFR-3 (Performance): First streamed token < 2.0s p95.

## Out of Scope (V1)
- Voice input, cross-course synthesis, teacher grading automation.

## Acceptance Criteria
- **AC-1:** Given a Student enrolled in Biology 101, when they ask "What is mitosis?" in their Biology Textbook, then the assistant returns an answer citing >= 1 page from that Textbook.
- **AC-2:** Given a Student NOT enrolled in Chemistry 201, when they POST a question targeting Chemistry 201's `bookId`, then the API returns `403 Forbidden` and invokes zero AI tokens.
```

### F. Agent Responsibilities
- **Universal:** Ask concise, concrete questions; record human answers verbatim; never write implementation code during spec phase.
- **Claude Code:** Run `/spec` (or invoke `interview-me` → `idea-refine` → `spec-driven-development`).
- **Antigravity:** Invoke `/agent-skills:interview-me`, then `/agent-skills:idea-refine`, then `/agent-skills:spec-driven-development` (remembering not to rely on legacy `/spec` TOML wrapper in `agy` 1.1.x).

### G. Mode Selection
**Pre-implementation Define phase** (precedes `full` mode). Once the spec is approved, implementing this AI feature will use **`full` mode** because it spans auth, DB, external AI, and UI.

### H. Expected Deliverables
- Human-approved `docs/specs/student-book-ai-assistant.md` with explicit Functional/Non-Functional Requirements, Out of Scope, and testable Given/When/Then Acceptance Criteria.
- Updated `GLOSSARY.md` if new domain terms (*Citation*, *Question Quota*) were introduced.

### I. Common Mistakes
1. **Jumping straight to coding from a 1-sentence prompt:** Produces an unauthenticated LLM wrapper with zero citations and unbounded API spend. *Fix:* Always run `interview-me` + `spec-driven-development` on vague features.
2. **Writing untestable Acceptance Criteria:** *"Answers should be helpful and fast."* *Fix:* Quantify behavior (*"cites >= 1 page; falls back when no chunks match; first token < 2s"*).
3. **Omitting "Out of Scope":** Agents happily build chat-export, markdown-theming, and history-search nobody asked for. *Fix:* List explicit non-goals.

**Good vs. Bad Agent Response:**
- *Weak:* "Great idea! I'll add an OpenAI chat box to the book page and save messages in localStorage."
- *Better:* "Before writing a spec or code, we need 5 decisions: (1) Which students can access which books? (2) Strictly textbook-grounded or general knowledge? (3) Exact fallback when unanswerable? (4) Server-side history retention? (5) Daily quota?"

### J. Decision Exercise
During the interview, the stakeholder says *"Just make sure students can't abuse the AI."* Should you write `"Prevent AI abuse"` as an Acceptance Criterion and move to planning, or push back?

### K. Expert Walkthrough
**Decision:** Push back immediately and convert *"prevent abuse"* into concrete, testable controls (e.g., per-student daily rate limit of 30 requests, max prompt length 500 chars, server-side enrollment check, prompt-injection system boundary).
**Alternatives considered:** Accepting the vague phrase and deciding limits yourself during coding (violates Anti-Slop: agents must not silently decide product limits).
**Tradeoff:** One extra minute of clarification prevents runaway AI bills and rework during code review.
**Verification:** Every security/quota rule maps 1-to-1 to a testable Given/When/Then criterion in the spec.

---

## Scenario 7: Converting a Specification into an Execution Plan

### A. Situation
Your `docs/specs/student-book-ai-assistant.md` spec (Scenario 6) is approved. Now you must break it into safe, reviewable work items with clear dependencies, Acceptance Criteria, and small PRs instead of one massive 3,000-line "implement AI assistant" PR.

### B. Learning Objectives
- Structure work cleanly across **Epic → Feature → Issue → Sub-issue → Task**.
- Build a **dependency graph** that identifies critical-path vs. parallelizable **vertical slices**.
- Target small, reviewable PR slices (~100 lines of logic as a planning heuristic, not a rigid law).

### C. Recommended Workflow
1. **Map the approved spec into a work hierarchy.**
   - *What to do:* Define one **Epic** (*Student Book AI Assistant V1*), group into **Features** (Access & Quota, Retrieval & Grounded Q&A, Reader Chat UI), and slice into independent **Issues** (with **Sub-issues / Tasks** only when an Issue needs 2–4 concrete steps).
   - *Why it matters:* Keeps every Issue small enough to review and roll back independently.
   - *Information needed:* Approved spec + `ARCHITECTURE.md`.
   - *Output produced:* Structured Epic/Issue tree.
   - *If skipped:* Developers open 2,000-line PRs that reviewers rubber-stamp ("LGTM").
2. **Define vertical slices and freeze interfaces first.**
   - *What to do:* Make Issue #1 define shared types/contracts + DB schema/RLS, then slice vertically (e.g., Issue #2: Enrollment-guarded Q&A endpoint with stubbed/real retrieval; Issue #3: Quota enforcement; Issue #4: SvelteKit chat drawer).
   - *Why it matters:* Vertical slices deliver testable end-to-end value early instead of waiting until week 4 to discover frontend and backend don't match.
   - *Information needed:* Spec Acceptance Criteria + layer boundaries.
   - *Output produced:* Ordered slice list targeting ~100 lines per PR where practical (per `git-workflow-and-versioning`).
   - *If skipped:* Horizontal "all DB, then all API, then all UI" silos cause painful late integration bugs.
3. **Draw the dependency graph and mark parallel tracks.**
   - *What to do:* Explicitly state `Blocked by #N` on every Issue so agents and humans know which Issues can run concurrently without file conflicts.
   - *Why it matters:* Enables safe parallelization across Claude Code and Antigravity (Scenario 5).
   - *Information needed:* Touched files per Issue.
   - *Output produced:* Mermaid dependency graph + file-ownership table.
   - *If skipped:* Two branches collide on the same files or implement against unmerged schemas.
4. **Attach Acceptance Criteria and suggested skills to every GitHub Issue.**
   - *What to do:* Copy the exact subset of spec `AC-*` relevant to each Issue, plus verification commands and recommended skills.
   - *Why it matters:* Each Issue becomes self-contained for any agent to execute cleanly.
   - *Information needed:* Spec `AC-*` + skill catalog.
   - *Output produced:* Ready-to-create GitHub Issues (single source of truth for task status — Scenario 3).
   - *If skipped:* Agents lose track of which spec requirement belongs to which PR.

### D. Skills and Personas
- **`planning-and-task-breakdown`** *(Essential)* — Guides decomposition, dependency mapping, and PR sizing.
- **`api-and-interface-design`** *(Optional)* — Useful on Issue #1 to freeze the API/type contract cleanly.
- **Personas:** *Unnecessary* during breakdown (optionally consult `test-engineer` to verify each Issue's AC is testable).

### E. Repository and GitHub Artifacts
**Dependency Graph Example:**
```mermaid
flowchart LR
  I1["#101 DB Schema + RLS + Shared Types"] --> I2["#102 Server Quota Guard"]
  I1 --> I3["#103 Grounded Retrieval & AI Endpoint"]
  I1 --> I4["#104 SvelteKit Book Chat Drawer (typed mock)"]
  I2 --> I5["#105 End-to-End Wiring + Browser Verification"]
  I3 --> I5
  I4 --> I5
```

**Example Epic Breakdown Table:**
| Issue | Slice | Depends On | Key AC | Target PR Size | Suggested Skills | Parallel? |
|---|---|---|---|---|---|---|
| `#101` | `ai_questions` table, RLS, TS contract | None | Schema enforces tenant/enrollment isolation | ~120 lines | `api-and-interface-design` | Base |
| `#102` | Daily 30-question quota guard | `#101` | 31st request returns `429` | ~90 lines | `test-driven-development` | Parallel A |
| `#103` | RAG retrieval + citation & fallback endpoint | `#101` | Cites page or returns exact fallback | ~160 lines | `test-driven-development`, `source-driven-development` | Parallel B |
| `#104` | SvelteKit 5 book chat drawer UI | `#101` | Renders citations & fallback cleanly | ~140 lines | `frontend-ui-engineering`, `accessibility-engineering` | Parallel C |
| `#105` | Wire UI to live endpoint + E2E proof | `#102`, `#103`, `#104` | Full AC-1 & AC-2 verified on `HEAD` | ~80 lines | `browser-testing-with-devtools`, `anti-slop-engineering` | Merge Gate |

### F. Agent Responsibilities
- **Universal:** Produce the breakdown plan and dependency graph; create GitHub Issues only after human approves the plan; do not store live task status inside Markdown.
- **Claude Code:** Run `/plan` (maps to `planning-and-task-breakdown`).
- **Antigravity:** Run `/agent-skills:planning-and-task-breakdown`.

### G. Mode Selection
**Planning phase** (bridges Define → Build). Execution of `#101` and `#103` will use **`full` mode** (security/DB/AI boundaries); `#102` and `#104` can use **`focused` mode** once contracts are frozen.

### H. Expected Deliverables
- One Epic + ordered GitHub Issues with explicit `Blocked by` links, per-Issue Acceptance Criteria, touched-file scopes, and suggested skills.
- Dependency graph clearly separating sequential blockers from parallel tracks.

### I. Common Mistakes
1. **Obsessing over "100 lines" literally:** Splitting one atomic migration + test into two broken half-PRs just to hit 100 lines. *Fix:* Treat ~100 lines as a *heuristic* for reviewability; every PR must still compile, pass tests, and represent a coherent slice.
2. **Creating horizontal-only Issues with no interface freeze:** Frontend waits 2 weeks or guesses wrong JSON keys. *Fix:* Freeze shared types in Issue #1.
3. **Leaving Issues without Acceptance Criteria:** *"Build chat UI"* invites endless scope creep. *Fix:* Every Issue carries 2–5 testable `AC-*` items.

### J. Decision Exercise
Issue `#103` (RAG retrieval + AI streaming + citation parser + retry logic + caching) is estimated at ~650 lines. Should you ship it as one PR or split it?

### K. Expert Walkthrough
**Decision:** Split `#103` into two sequential vertical slices: `#103a` (retrieval + citation extraction + fallback with deterministic unit tests, ~150 lines) and `#103b` (streaming HTTP endpoint + timeout/retry handling, ~130 lines). Defer caching until observability proves a bottleneck (YAGNI).
**Alternatives considered:** One 650-line PR (hides citation-hallucination bugs inside streaming boilerplate).
**Tradeoff:** One extra PR review, dramatically higher defect detection and cleaner rollback.
**Verification:** Each PR merges green with unit/integration tests and clean diff size.

---

## Scenario 8: Improving an Existing Architecture

### A. Situation
Your LMS has grown into a "big ball of mud": SvelteKit `+page.server.ts` files query Supabase tables directly, repeat enrollment/subscription checks in 14 places, and call external AI SDKs inline. Someone suggests *"Let's rewrite it into microservices."*

### B. Learning Objectives
- Evaluate **modularity**, **cohesion**, **coupling**, and **dependency direction**.
- Weigh **modular monolith** vs. **microservices** objectively using real project constraints.
- Propose an incremental architectural improvement via an **ADR** without prematurely rewriting the codebase.

### C. Recommended Workflow
1. **Map current coupling and dependency violations.**
   - *What to do:* Inspect imports and data access across `src/routes/` and `src/lib/`. Identify where UI/route handlers directly touch DB tables or duplicate domain rules.
   - *Why it matters:* You cannot fix coupling you haven't measured.
   - *Information needed:* Codebase + Scenario 2 assessment findings.
   - *Output produced:* Current-state dependency diagram showing exact hot spots.
   - *If skipped:* Architectural proposals become abstract hand-waving.
2. **Design target module boundaries and dependency direction.**
   - *What to do:* Define cohesive domain modules (e.g., `src/lib/modules/enrollment/`, `src/lib/modules/books/`, `src/lib/modules/ai-tutor/`) with explicit public entrypoints (`index.ts`) and strict one-way dependency flow (`routes → modules → db/infra`, never `db → routes` or cross-module internal imports).
   - *Why it matters:* High **cohesion** (related logic lives together) + low **coupling** (modules talk only through narrow interfaces) solves maintainability without distributed-system overhead.
   - *Information needed:* Domain `GLOSSARY.md` + current coupling map.
   - *Output produced:* Target modular-monolith boundary diagram.
   - *If skipped:* New folders just rearrange the same tangled imports.
3. **Evaluate Modular Monolith vs. Microservices honestly in an ADR.**
   - *What to do:* Compare both options against team size, deployment complexity, latency, transactional consistency (Supabase Postgres), and operational maturity.
   - *Why it matters:* Microservices trade *in-process coupling* for *network latency, distributed transactions, schema drift, and DevOps overhead*. For a small/mid team, a **modular monolith** almost always wins (extracting only truly independent heavy workloads like PDF OCR workers if scaling demands it).
   - *Information needed:* Team capacity, deployment setup, scaling bottlenecks.
   - *Output produced:* Draft ADR (`DEC-NNN-modular-monolith-boundaries.md`) marked `human-review-required`.
   - *If skipped:* Teams sink 6 months into a microservices rewrite and ship zero user value.
4. **Plan incremental strangler migration (do not rewrite all at once).**
   - *What to do:* Propose migrating one domain at a time (e.g., extract `enrollment` access guard first) and codifying an import-boundary lint rule (`Codify`, Scenario 16).
   - *Why it matters:* Keeps `main` shippable every week.
   - *Information needed:* Approved ADR.
   - *Output produced:* Phased migration Epic (not executed until approved).
   - *If skipped:* A "big bang" refactor stalls feature delivery and introduces regressions.

### D. Skills and Personas
- **`documentation-and-adrs`** *(Essential)* — Captures the architectural trade-off in a durable ADR.
- **`api-and-interface-design`** *(Essential)* — Designs clean internal module interfaces.
- **`doubt-driven-development`** *(Essential)* — Challenges hype-driven rewrites ("Do we actually need microservices?").
- **`anti-slop-engineering`** *(Essential — Debate step / `full` mode when executing)* — Ensures named human sign-off on architectural trade-offs.
- **`code-reviewer`** *(Optional persona)* — Critiques the proposed module boundaries before approval.

### E. Repository and GitHub Artifacts
```mermaid
flowchart TD
  R["SvelteKit Routes (+page.server.ts / +server.ts)"] --> M1["modules/enrollment (index.ts)"]
  R --> M2["modules/books (index.ts)"]
  R --> M3["modules/ai-tutor (index.ts)"]
  M3 --> M1
  M1 --> DB["infra/supabase (RLS-scoped client)"]
  M2 --> DB
  M3 --> AI["infra/ai-provider"]
```
- **Draft ADR:** `.engineering/decisions/DEC-021-modular-monolith-boundaries.md` (`status: human-review-required`, `approval: agent-recommended`).

### F. Agent Responsibilities
- **Universal:** Analyze and propose only; never start moving 40 files without an approved ADR.
- **Claude Code / Antigravity:** Use read-only exploration to produce the coupling map + ADR; escalate to the human owner to approve the ADR before creating migration Issues.

### G. Mode Selection
**`Assessment` + ADR proposal** first. Once approved, each module extraction runs in **`full` mode** (structural boundary change) or **`focused` mode** (small single-module cleanup).

### H. Expected Deliverables
- Evidence-based coupling map citing real files.
- ADR comparing Modular Monolith vs. Microservices with explicit consequences and rollback path.
- Incremental migration plan — with zero premature code edits.

### I. Common Mistakes
1. **Defaulting to microservices to fix messy code:** Turns a tangled monolith into a *distributed* tangled monolith with network failures. *Fix:* Fix module boundaries inside the monolith first.
2. **Moving files without enforcing boundary rules:** Within a month, routes reach back into internal module files. *Fix:* Export only via `index.ts` and enforce via ESLint/import boundaries (`Codify`).
3. **Executing a big-bang rewrite alongside feature work:** Creates eternal merge conflicts. *Fix:* Extract one module per PR.

### J. Decision Exercise
Your PDF OCR pipeline uses Python + heavy CPU (30 seconds per book) while your SvelteKit LMS is lightweight Node.js. Does choosing a "modular monolith" mean you must force OCR into Node.js?

### K. Expert Walkthrough
**Decision:** **No.** Keep the core LMS domain (auth, courses, enrollments, subscriptions, UI/API) as a **modular monolith**, while isolating the CPU-heavy Python PDF OCR pipeline as an **asynchronous background worker/service** communicating via a queue or job table.
**Alternatives considered:** Full microservices for every domain (overkill) vs. running heavy OCR synchronously inside SvelteKit requests (blocks event loop and hits HTTP timeouts).
**Tradeoff:** Adds one focused async worker boundary only where runtime/scaling constraints genuinely justify it.
**Verification:** Document this exact boundary in the ADR with latency/CPU justification.

---

## Scenario 9: Database Schema and RLS Changes

### A. Situation
You need to add a **Student Subscription** system in **Supabase PostgreSQL**: `plans`, `subscriptions`, and `subscription_events` tables, foreign keys, check constraints, Row Level Security (RLS) policies, versioned migrations, and backend API hooks.

### B. Learning Objectives
- Design relational schemas with strict constraints and backward-compatible migrations.
- Enforce authorization in **PostgreSQL RLS** and server-side code — never trusting frontend checks.
- Test migrations and RLS policies (both positive *and* negative cross-tenant access) before production.

### C. Recommended Workflow
1. **Design schema, constraints, and indexes against domain requirements.**
   - *What to do:* Define tables, primary/foreign keys, `NOT NULL`, `CHECK` constraints (e.g., `status IN ('trialing','active','past_due','canceled')`), partial unique index (at most one active subscription per student), and `timestamptz` columns.
   - *Why it matters:* Database constraints prevent corrupt state even if an API bug occurs.
   - *Information needed:* Approved spec + existing `auth.users` / `students` schema.
   - *Output produced:* Draft SQL migration file (`supabase/migrations/<timestamp>_student_subscriptions.sql`).
   - *If skipped:* Duplicate active subscriptions and invalid states leak into production.
2. **Design explicit Row Level Security (RLS) policies.**
   - *What to do:* Enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` on every new table. Allow `SELECT` on `subscriptions` only where `auth.uid() = student_id`; forbid direct client `INSERT`/`UPDATE`/`DELETE` (mutations happen only via verified payment webhooks / server-side service logic).
   - *Why it matters:* Frontend route guards (`if (!user.isSubscribed) goto('/pay')`) are trivial to bypass with `curl` or DevTools because the Supabase anon key is public. RLS enforces authorization at the database layer.
   - *Information needed:* Actor permission matrix from the spec.
   - *Output produced:* RLS policy SQL + authorization test matrix.
   - *If skipped:* Any student can query another student's billing data or grant themselves a free `active` subscription via the PostgREST API.
3. **Check backward compatibility and rollback safety.**
   - *What to do:* Verify the migration is additive (does not drop/rename columns used by live app instances), avoids long table locks on existing hot tables, and has a documented rollback strategy.
   - *Why it matters:* Prevents downtime during zero-downtime deploys.
   - *Information needed:* Live schema and deployment sequence.
   - *Output produced:* Migration safety checklist in `CHG-*.md`.
   - *If skipped:* Rolling deployments crash existing servers before new code finishes booting.
4. **Review and test migration + RLS locally before any remote apply.**
   - *What to do:* Run migration on a local/branch Postgres instance; execute tests proving: (a) Student A reads own subscription (`PASS`), (b) Student A cannot read Student B's subscription (`0 rows`), (c) Student A cannot `UPDATE subscriptions SET status = 'active'` (`ERROR / 0 rows`).
   - *Why it matters:* Untested RLS policies frequently have subtle boolean-logic bugs that silently expose data.
   - *Information needed:* Local Supabase CLI or test DB branch.
   - *Output produced:* Automated RLS test suite + observed SQL/test output (`Prove`).
   - *If skipped:* Security flaws ship undetected.

### D. Skills and Personas
- **`spec-driven-development`** *(Essential)* — Locks down subscription states and access rules.
- **`security-and-hardening`** *(Essential)* — Verifies RLS, least privilege, and webhook signature verification.
- **`test-driven-development`** *(Essential)* — Writes positive + negative RLS and constraint tests.
- **`anti-slop-engineering`** *(Essential — `full` mode)* — Required for security- and schema-sensitive changes.
- **`security-auditor`** *(Essential persona)* — Reviews migration SQL, RLS policies, and auth boundaries before merge.
- **`test-engineer`** *(Optional persona)* — Audits negative authorization test coverage.

### E. Repository and GitHub Artifacts
- **Migration SQL** (`supabase/migrations/20261207120000_student_subscriptions.sql`):
```sql
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  plan_id text NOT NULL,
  status text NOT NULL CHECK (status IN ('trialing', 'active', 'past_due', 'canceled')),
  current_period_end timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX subscriptions_one_active_per_student
  ON public.subscriptions (student_id)
  WHERE status IN ('trialing', 'active');

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "students_read_own_subscriptions"
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = student_id);
-- No INSERT/UPDATE/DELETE policy for authenticated users: mutations occur server-side only.
```
- **Change Record (`.engineering/changes/CHG-*.md`)** + **ADR (`DEC-*`)** if payment provider/billing state machine involves irreversible choices.

### F. Agent Responsibilities
- **Universal:** Never run production migrations or destructive DB commands without explicit human approval (`[Existing Rule]`); test both positive and negative RLS cases.
- **Claude Code / Antigravity:** Draft migration + RLS tests locally; invoke `security-auditor` to review SQL; present exact migration diff and local test output to the human before applying to staging/production.

### G. Mode Selection
**`full` mode** — Database schema, payments, and RLS authorization are high-impact, hard-to-reverse, security-sensitive changes. `focused` mode is insufficient here.

### H. Expected Deliverables
- Reviewed, idempotent/versioned migration file with constraints and RLS enabled.
- Automated tests proving student isolation and blocked client-side mutation (`PASS` on `HEAD`).
- `security-auditor` sign-off and human approval before production deployment.

### I. Common Mistakes
1. **Relying on SvelteKit frontend checks for subscription gating:** Anyone can call the Supabase REST API directly with their JWT. *Fix:* Enforce in RLS *and* server-side API endpoints.
2. **Creating a table without `ENABLE ROW LEVEL SECURITY`:** In Supabase's `public` schema, an unprotected table is immediately exposed via PostgREST. *Fix:* Add an invariant (`INV-*`) requiring RLS on every `public.*` table.
3. **Writing `USING (true)` as a "temporary" policy:** Frequently forgotten and shipped to production. *Fix:* Never commit permissive placeholder policies.

### J. Decision Exercise
A developer writes an RLS `UPDATE` policy allowing authenticated students to update `subscriptions.status = 'canceled'` directly from the browser so they don't have to build a backend cancel endpoint. Should you approve this?

### K. Expert Walkthrough
**Decision:** **Reject.** Giving students direct `UPDATE` rights on `subscriptions` lets them also tamper with `plan_id`, `current_period_end`, or `status = 'active'` unless complex column-level triggers exist, and it bypasses syncing cancellation with the payment provider (Stripe/Paddle).
**Alternatives considered:** Column-restricted trigger + direct client update (fragile, still out of sync with billing provider).
**Tradeoff:** Building a small server-side `POST /api/subscriptions/cancel` endpoint adds ~40 lines of code and keeps billing provider + DB state atomic and tamper-proof.
**Verification:** Confirm zero `UPDATE` RLS policies exist for `authenticated` on `subscriptions`, and test `POST /api/subscriptions/cancel` with an integration test.

---

## Scenario 10: Changing a Shared API Contract

### A. Situation
Your Node.js backend serves both a **SvelteKit 5 web app** (deployed immediately) and a **Capacitor mobile app** (users stay on older App Store / Play Store binaries for weeks). You need to change `GET /api/books/:id` from returning `{ author: string }` to supporting multiple authors (`authors: { id: string; name: string }[]`) and renaming `coverUrl` to `coverImageUrl`.

### B. Learning Objectives
- Apply backward-compatible **Expand-and-Contract** API evolution so live mobile apps do not crash.
- Use contract validation, versioning, and contract tests across web and mobile consumers.
- Coordinate backend, web, and mobile deployments safely.

### C. Recommended Workflow
1. **Audit all consumers before changing a single field.**
   - *What to do:* Search the SvelteKit web app, Capacitor mobile app, webhooks, and external clients for every usage of `GET /api/books/:id`.
   - *Why it matters:* Mobile binaries in the wild cannot be force-updated instantaneously.
   - *Information needed:* Consumer codebases + analytics on active mobile app versions.
   - *Output produced:* Consumer impact map.
   - *If skipped:* Deployed backend breaks `book.author.toUpperCase()` on thousands of installed mobile phones.
2. **Design a backward-compatible contract (Expand-and-Contract or explicit versioning).**
   - *What to do:* **Phase 1 (Expand):** Add `authors: Author[]` and `coverImageUrl: string` *while keeping* `author: string` (joined/primary) and `coverUrl: string` populated, plus a deprecation header/doc note. Reserve URL versioning (`/api/v2/...`) only when semantic behavior cannot be kept additive.
   - *Why it matters:* Old Capacitor apps keep working seamlessly while new web/mobile builds adopt the new fields.
   - *Information needed:* Consumer impact map + `api-and-interface-design` rules.
   - *Output produced:* Shared TypeScript/Zod (or OpenAPI) contract schema + deprecation timeline.
   - *If skipped:* Hard breaking change causes immediate production outage on mobile.
3. **Add contract tests for both legacy and new consumers.**
   - *What to do:* Write automated contract tests verifying that `GET /api/books/:id` satisfies both the v1 mobile schema (`author`, `coverUrl`) and the v2 schema (`authors`, `coverImageUrl`), plus structured error responses (`400`/`404`).
   - *Why it matters:* Prevents a later refactor from accidentally dropping the legacy fields prematurely.
   - *Information needed:* Contract schemas.
   - *Output produced:* Automated contract test suite.
   - *If skipped:* Legacy fields silently regress on the next PR.
4. **Roll out consumers, observe traffic, then contract in a separate PR.**
   - *What to do:* Ship backend (Expand) → update SvelteKit web → release Capacitor mobile update → monitor logs/app-version telemetry until legacy usage drops below threshold → remove deprecated fields (`deprecation-and-migration`).
   - *Why it matters:* Decouples backend deploys from App Store review cycles.
   - *Information needed:* Mobile version telemetry.
   - *Output produced:* Phased rollout plan + follow-up deprecation Issue.
   - *If skipped:* Teams either break mobile users or keep dead fields forever.

### D. Skills and Personas
- **`api-and-interface-design`** *(Essential)* — Governs additive evolution, validation, error shapes, and versioning.
- **`deprecation-and-migration`** *(Essential)* — Manages sunset timelines and safe removal of old fields.
- **`test-driven-development`** *(Essential)* — Builds contract tests covering both old and new shapes.
- **`capacitor-mobile`** *(Optional)* — Activated when updating the mobile client's API layer, `isNativePlatform()` guards, and minimum supported app version checks.
- **`anti-slop-engineering`** *(Essential — `full` mode)* — Captures the compatibility trade-off (`DEC-*`) and contract proof.
- **`code-reviewer`** *(Optional persona)* — Checks for subtle breaking changes (nullability, enum additions, status codes).

### E. Repository and GitHub Artifacts
- **Additive Response Contract Example:**
```ts
// Phase 1 (Expand): Backward-compatible response
export const BookDetailResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  authors: z.array(z.object({ id: z.string().uuid(), name: z.string() })),
  coverImageUrl: z.string().url().nullable(),
  /** @deprecated Legacy Capacitor <= 1.4.x; remove after 2027-02-01 (Issue #210) */
  author: z.string(),
  /** @deprecated Legacy Capacitor <= 1.4.x; remove after 2027-02-01 (Issue #210) */
  coverUrl: z.string().url().nullable(),
});
```
- **Follow-up GitHub Issue (`#210`):** "Remove deprecated `author` and `coverUrl` from `GET /api/books/:id` once Capacitor <= 1.4.x traffic < 1%."

### F. Agent Responsibilities
- **Universal:** Never remove or rename a response field consumed by mobile clients in a single PR; always add contract tests and a deprecation follow-up Issue.
- **Claude Code / Antigravity:** Backend agent ships Expand PR + contract tests first; web/mobile agent updates consumers in separate PRs against the frozen contract.

### G. Mode Selection
**`full` mode** — Shared API contracts affect multiple deployed clients (including un-upgradeable mobile binaries) and require documented compatibility decisions (`DEC-*`) and contract tests.

### H. Expected Deliverables
- Backward-compatible backend PR with Zod/OpenAPI validation and dual-version contract tests (`PASS`).
- Follow-up GitHub Issue for Phase 2 (Contract) removal with clear retirement criteria.
- Zero regressions in legacy mobile response parsing.

### I. Common Mistakes
1. **Renaming `coverUrl` → `coverImageUrl` in one PR because "we updated the web app too":** Instantly breaks every installed Capacitor app. *Fix:* Expand first, migrate clients, contract later.
2. **Changing a required field to `null` or changing an HTTP status code silently:** Breaks strict mobile deserializers. *Fix:* Treat nullability and status-code changes as breaking changes.
3. **Forgetting to create the removal Issue:** Deprecated fields pile up for years. *Fix:* Always link a sunset Issue with an explicit metric threshold.

### J. Decision Exercise
Only 40 beta testers currently have the Capacitor app installed, and you can message them in Slack to update. Should you still use Expand-and-Contract, or just make a breaking rename?

### K. Expert Walkthrough
**Decision:** Still use **Expand-and-Contract** (cost: 2 extra lines in the serializer!) unless the team explicitly agrees to break beta builds and enforces a minimum-version upgrade gate (`426 Upgrade Required`).
**Alternatives considered:** Breaking rename + Slack message (guarantees someone forgets to update and reports a "broken app" crash).
**Tradeoff:** 2 lines of temporary compatibility code buys zero-downtime upgrades and builds good habits before public launch.
**Verification:** Contract test asserts both `authors` and `author` are returned; sunset Issue tracks removal after all testers upgrade.

---
## Scenario 11: Investigating a Difficult Bug

### A. Situation
Students report that the AI textbook assistant *"sometimes stops mid-sentence and returns incomplete answers."* It happens roughly 1 in 15 requests, cannot be reproduced reliably on local dev, and no unhandled exception appears in the browser console.

### B. Learning Objectives
- Apply systematic **root cause analysis** (`debugging-and-error-recovery`) instead of guessing or patching symptoms.
- Use observability, structured logging, and deterministic reproduction before editing production code.
- Ship a minimal fix protected by a regression test using **`focused` mode**.

### C. Recommended Workflow
1. **Gather real failure evidence and add missing observability.**
   - *What to do:* Inspect server logs, reverse-proxy/hosting timeouts, SSE stream termination events, and external AI response `finish_reason` (`stop` vs. `length` vs. `timeout`). If logs lack `requestId`, `finish_reason`, and chunk count, add structured logging first.
   - *Why it matters:* Guessing on intermittent bugs leads to superstitious "fixes" (like bumping `max_tokens` blindly when the real bug is a 30s proxy timeout or dropped SSE buffer).
   - *Information needed:* Server logs, AI provider response metadata, streaming handler code.
   - *Output produced:* Concrete failure trace (e.g., `finish_reason: "stop"` on server, yet SSE stream truncated on UTF-8 multi-byte chunk split or reverse-proxy idle timeout).
   - *If skipped:* You mask the symptom while the real root cause keeps failing in production.
2. **Form falsifiable hypotheses and build a deterministic reproduction.**
   - *What to do:* Write a failing unit/integration test reproducing the exact condition (e.g., feeding a mocked chunked SSE stream where an event splits across two TCP packets: `data: {"delta":"Hel` + `lo"}\n\n`).
   - *Why it matters:* If you cannot reproduce it deterministically, you cannot prove you fixed it.
   - *Information needed:* Failure trace from Step 1.
   - *Output produced:* Failing regression test (Red).
   - *If skipped:* "Works on my machine" regressions return weeks later.
3. **Implement the minimal, surgical fix.**
   - *What to do:* Fix *only* the proven root cause (e.g., buffer incomplete SSE lines across stream chunks using `TextDecoder({ stream: true })` and flush the trailing buffer on stream end). Do not refactor unrelated AI prompt code in the same PR.
   - *Why it matters:* Keeps the diff small, safe, and easy to verify.
   - *Information needed:* Failing test + streaming parser code.
   - *Output produced:* Passing regression test (Green) + minimal diff.
   - *If skipped:* Bundled refactors introduce new bugs while trying to fix an existing one.
4. **Prove the fix and close the observability gap.**
   - *What to do:* Run the full test suite on clean `HEAD`, verify the new regression test fails *without* the fix and passes *with* it, and verify structured logging records `finish_reason` and `stream_completed: true/false`.
   - *Why it matters:* Prevents future blind debugging.
   - *Information needed:* Clean checkout test output.
   - *Output produced:* Review-ready PR with root-cause summary and exact test proof.
   - *If skipped:* Reviewers cannot tell whether the root cause was actually fixed.

### D. Skills and Personas
- **`debugging-and-error-recovery`** *(Essential)* — Enforces hypothesis-driven root cause analysis before editing code.
- **`observability-and-instrumentation`** *(Essential)* — Adds structured telemetry (`requestId`, `finish_reason`, chunk count) when logs are blind.
- **`test-driven-development`** *(Essential)* — Turns the reproduction into a permanent regression test.
- **`anti-slop-engineering`** *(Essential — `focused` mode)* — Checks invariants, proves behavior on `HEAD`, skips `CHG-*`/`DEC-*` file churn, and emits a compact 3-part PR summary.
- **Personas:** *Optional* — `test-engineer` only if the reproduction test is flaky or mocking too heavily.

### E. Repository and GitHub Artifacts
- **Regression Test:** `src/lib/ai/sse-parser.test.ts` (asserting split multi-byte UTF-8 and split JSON frames parse identically to unsplit frames).
- **Bugfix PR (`focused` mode):** Skips committing `changes/CHG-*.md` boilerplate and standalone `DEC-*` files; emits a compact 3-part PR summary (`Intent` + `Evidence` showing Before = FAIL / After = PASS on clean `HEAD`, omitting `Decisions/Risks` since none exist).

### F. Agent Responsibilities
- **Universal:** Never edit production code before proving the root cause; report exact reproduction command and observed failure/pass output.
- **Claude Code / Antigravity:** Use terminal/log tools to trace the bug; if multiple competing hypotheses exist (e.g., proxy timeout vs. SSE parser vs. token limit), Claude Code Agent Teams or parallel Antigravity `research` subagents can investigate hypotheses independently without modifying code.

### G. Mode Selection
**`focused` mode** — Isolated bugfix with a clear root cause and localized diff. Do *not* force `full` mode unless investigation reveals a deeper architectural flaw (e.g., needing to replace SSE with WebSockets/polling across mobile + web).

### H. Expected Deliverables
- Documented root cause backed by log/trace evidence.
- Automated regression test that reproduces the bug and passes on clean `HEAD`.
- Minimal code fix + structured stream-completion logging.

### I. Common Mistakes
1. **Patching symptoms blindly ("I doubled `max_tokens` and added a retry"):** Doubles AI cost while the SSE chunk-splitting bug still truncates answers. *Fix:* Prove the root cause first.
2. **Claiming "fixed" without a regression test:** Intermittent bugs almost always recur without an automated test. *Fix:* Red-green regression test is mandatory.
3. **Refactoring the entire AI module inside a bugfix PR:** Makes bisecting and rollback impossible. *Fix:* Keep bugfix diffs surgical; file a separate refactoring Issue if needed.

### J. Decision Exercise
While testing locally, you notice `max_tokens` is set to `512` and guess that's why answers truncate. You haven't checked server logs yet. Should you bump `max_tokens` to `2048` and deploy to see if complaints stop?

### K. Expert Walkthrough
**Decision:** **No.** Check server/provider logs for `finish_reason` first. If `finish_reason === "length"`, `max_tokens` really is the cause; if `finish_reason === "stop"`, bumping `max_tokens` wastes money and does nothing while the true bug (e.g., SSE chunk parsing or proxy timeout) remains broken.
**Alternatives considered:** Speculative deploy (turns production students into your debugger).
**Tradeoff:** 15 minutes of log inspection prevents days of guesswork and wasted token spend.
**Verification:** Log `finish_reason` and client-received byte count, reproduce the exact cause in a unit test, then fix.

---

## Scenario 12: Implementing a Cross-Layer Feature

### A. Situation
You are implementing **"Book Highlights with AI Explanations"** across the full stack:
- **Supabase PostgreSQL:** `book_highlights` table + RLS policies.
- **Node.js Backend:** `POST /api/highlights` + `POST /api/highlights/:id/explain`.
- **External AI Service:** Grounded explanation call with timeout and quota check.
- **SvelteKit 5 Frontend:** Highlight popover and explanation panel (Tailwind CSS v4).
- **Capacitor Mobile:** Touch text-selection and offline-safe retry handling.

### B. Learning Objectives
- Coordinate a cross-layer feature using **frozen interfaces** and **vertical slices**.
- Combine `incremental-implementation`, `test-driven-development`, `frontend-ui-engineering`, and `browser-testing-with-devtools` without integration chaos.
- Apply **`full` mode** end-to-end across multi-layer, security-sensitive work.

### C. Recommended Workflow
1. **Start from an approved spec and vertical-slice plan (Scenarios 6–7).**
   - *What to do:* Confirm `CHG-*` intent, Acceptance Criteria, and slice order: Slice 1 (DB + RLS + shared TypeScript/Zod contract) → Slice 2 (Backend endpoints + AI timeout/quota) → Slice 3 (SvelteKit 5 UI) → Slice 4 (Capacitor mobile adaptation) → Slice 5 (E2E integration proof).
   - *Why it matters:* Prevents mismatched assumptions across 5 layers.
   - *Information needed:* Approved spec + Epic/Issues + `.engineering/INDEX.md`.
   - *Output produced:* Active `CHG-*` record + frozen shared contract.
   - *If skipped:* Frontend, backend, and DB diverge mid-implementation.
2. **Run pre-implementation `Argue` on interfaces and failure modes.**
   - *What to do:* Challenge edge cases before coding: What if AI times out after saving the highlight? (Save highlight atomically first; trigger explanation asynchronously/separately so user never loses highlights.) What if Capacitor is offline?
   - *Why it matters:* Catching design flaws before writing 5 layers of code saves 10× the rework.
   - *Information needed:* Proposed contracts + existing `DEC-*`/`INV-*`.
   - *Output produced:* Recorded `Argue Log` in `CHG-*` + any architectural `DEC-*`.
   - *If skipped:* Tightly coupling DB save + AI call causes lost user highlights whenever the AI API blips.
3. **Implement incrementally with TDD per vertical slice.**
   - *What to do:* Build each slice red-green-refactor (`test-driven-development` + `incremental-implementation`), verifying RLS, API validation, AI timeout handling, and Svelte 5 runes (`$state`, `$derived`) cleanly.
   - *Why it matters:* Keeps every commit green and reviewable.
   - *Information needed:* Slice Acceptance Criteria + `CODING_STANDARDS.md`.
   - *Output produced:* Small, tested, sequential (or contract-decoupled parallel) PRs.
   - *If skipped:* One mega-PR breaks CI and hides bugs across layers.
4. **Run cross-layer integration and live browser verification (`Prove`).**
   - *What to do:* Test the real flow end-to-end (DB → API → mocked/live AI → SvelteKit UI), capture before/after screenshots and DOM snapshots via `browser-testing-with-devtools` (zero console errors), and verify mobile viewport/touch behavior.
   - *Why it matters:* Unit tests miss CSS overlap, hydration mismatches, CORS/auth cookie bugs, and mobile selection quirks.
   - *Information needed:* Clean `HEAD` build + running dev/staging environment.
   - *Output produced:* Concrete visual + runtime proof attached to PR.
   - *If skipped:* "All 40 unit tests pass" ships a broken popover that clips off-screen on mobile.

### D. Skills and Personas
- **`incremental-implementation`**, **`test-driven-development`**, **`api-and-interface-design`** *(Essential)* — Core build loop and contract stability.
- **`frontend-ui-engineering`**, **`browser-testing-with-devtools`** *(Essential for UI slice)* — SvelteKit 5 / Tailwind v4 quality and visual/DOM proof.
- **`anti-slop-engineering`** *(Essential — `full` mode)* — Full lifecycle accountability across all layers.
- **`capacitor-mobile`** *(Essential for mobile slice)* — Handles Capacitor WebView selection, safe areas, `isNativePlatform()` guards, and offline behavior.
- **`security-and-hardening`**, **`accessibility-engineering`** *(Optional / Recommended)* — RLS verification and keyboard-accessible highlight popover.
- **`code-reviewer`**, **`security-auditor`**, **`test-engineer`** *(Essential personas before final merge)* — Parallel fan-out review on the high-risk cross-layer feature.

### E. Repository and GitHub Artifacts
- Shared contract (`src/lib/contracts/highlights.ts`), Supabase migration + RLS tests, backend route + integration tests, SvelteKit components + browser proof, `.engineering/changes/CHG-*.md`, and any `DEC-*` (e.g., decoupling highlight persistence from AI explanation).

### F. Agent Responsibilities
- **Universal:** Freeze contract first; assign disjoint directories when parallelizing (`supabase/` + `src/lib/server/` vs. `src/routes/` + `src/lib/components/`); run integration tests after merging slices.
- **Claude Code + Antigravity:** Claude Code can own Slice 1–2 (DB/RLS + Node API) while Antigravity owns Slice 3 (SvelteKit UI + `browser-testing-with-devtools` screenshots) once Slice 1's contract is committed.

### G. Mode Selection
**`full` mode** — Touches database/RLS, external AI, API, web UI, and mobile. Full Anti-Slop (`Discover → Capture → Argue → Codify → Prove → Debate → Own & PR`) is explicitly justified.

### H. Expected Deliverables
- Merged vertical-slice PRs (each green, ~100 lines).
- Verified RLS isolation, API timeout/quota handling, UI visual/DOM proof (`0` console errors), and complete 7-section PR audit trail.

### I. Common Mistakes
1. **Bundling DB save + AI call into one synchronous request:** An AI timeout loses the student's highlight. *Fix:* Decouple highlight creation from AI explanation during `Argue`.
2. **Testing only with mocked `fetch` and never running the real SvelteKit app:** Misses auth cookie, SSR hydration, and layout bugs. *Fix:* Run end-to-end integration + browser checks on `HEAD`.
3. **Editing shared types simultaneously across frontend and backend branches:** Guarantees merge conflicts and type drift. *Fix:* Freeze and merge the contract slice first.

### J. Decision Exercise
The AI explanation endpoint works with a mocked AI client in tests, and the UI renders cleanly in desktop Chrome. Should you skip testing on a mobile viewport / Capacitor WebView because "Tailwind is responsive"?

### K. Expert Walkthrough
**Decision:** **No.** Text-selection popovers are notoriously fragile on iOS/Android Capacitor WebViews (native OS copy/paste callout menus collide with custom popovers). Test at mobile viewport + Capacitor WebView (or explicitly mark Capacitor native testing `NOT RUN` with a concrete blocker and follow-up test step — never claim it passed).
**Alternatives considered:** Shipping blindly (high chance of unusable mobile UX).
**Tradeoff:** 20 minutes of mobile testing prevents a 1-star App Store bug.
**Verification:** Attach desktop + mobile viewport evidence; mark native device verification honestly (`PASS` or `NOT RUN` with reason).

---

## Scenario 13: Evaluating a New Library or Framework

### A. Situation
Your LMS must ingest **scanned PDF textbooks** (including Arabic + English pages, tables, and diagrams) for the AI assistant. Candidates include Docling, Mistral OCR / Cloud OCR APIs, Tesseract.js, and pdf.js + vision LLM. You need an objective, evidence-backed selection — not a guess based on GitHub stars.

### B. Learning Objectives
- Use **`source-driven-development`** to verify library capabilities against official documentation rather than stale model memory.
- Evaluate candidates against *actual project requirements* (accuracy on your real PDFs, latency, licensing, maintenance, runtime compatibility).
- Run a bounded **Proof of Concept (PoC)** and record the choice in a durable **ADR**.

### C. Recommended Workflow
1. **Define weighted evaluation criteria from real requirements.**
   - *What to do:* List hard constraints first: Arabic + English OCR accuracy on scanned textbooks, table/layout preservation, runtime compatibility (Node.js vs. Python worker), license compatibility (MIT/Apache vs. AGPL), cost per 1,000 pages, and active maintenance.
   - *Why it matters:* Prevents chasing popular tools that fail your #1 constraint (e.g., poor Arabic OCR).
   - *Information needed:* Product requirements + sample real scanned textbook pages.
   - *Output produced:* Scoring rubric.
   - *If skipped:* You pick the highest-star repo on GitHub and discover 3 weeks later it mangles Arabic RTL text.
2. **Research official docs and release history (`source-driven-development`).**
   - *What to do:* Verify current versions, supported languages, license, breaking changes, and deployment requirements directly from official docs/repos — never rely solely on LLM parametric memory.
   - *Why it matters:* AI/OCR libraries evolve monthly; outdated training knowledge leads to dead APIs.
   - *Information needed:* Official docs, GitHub release notes, license files.
   - *Output produced:* Candidate comparison table with cited sources.
   - *If skipped:* Agents recommend deprecated packages or misstate licenses (e.g., AGPL risk).
3. **Run a time-boxed, throwaway Proof of Concept (PoC) on real data.**
   - *What to do:* Benchmark the top 2 candidates on 5 representative scanned pages (clean English, noisy Arabic scan, multi-column table, math formula, diagram) in an isolated scratch branch/folder. Measure accuracy, processing time, memory, and cost.
   - *Why it matters:* Real data beats marketing benchmarks every time.
   - *Information needed:* 5 sample textbook pages.
   - *Output produced:* Quantitative PoC comparison report.
   - *If skipped:* Unforeseen failure modes surface only after full integration.
4. **Write a Decision Record (ADR) for human sign-off.**
   - *What to do:* Document Context, Candidates Evaluated, PoC Metrics, Chosen Option, Rejected Alternatives, Licensing/Cost Consequences, and Exit/Swap Strategy in `.engineering/decisions/DEC-NNN-pdf-ocr-engine.md` (`status: human-review-required`).
   - *Why it matters:* Adding a core dependency is hard to reverse; humans must approve cost, license, and architecture impact.
   - *Information needed:* PoC results + comparison table.
   - *Output produced:* Reviewable ADR.
   - *If skipped:* Future engineers don't know why you rejected Tesseract or why a Python worker exists.

### D. Skills and Personas
- **`source-driven-development`** *(Essential)* — Enforces verifying APIs, versions, and licenses against primary official docs.
- **`documentation-and-adrs`** *(Essential)* — Captures the evaluation and decision cleanly.
- **`anti-slop-engineering`** *(Optional — Debate step)* — Logs the trade-off as `DEC-*` with `human-review-required` and a named human owner.
- **`security-auditor`** *(Optional persona)* — Checks supply-chain health, license risk, and data-privacy implications if sending student/copyrighted PDFs to a cloud OCR API.

### E. Repository and GitHub Artifacts
**Example Comparison Table (inside `DEC-024-pdf-ocr-engine.md`):**
| Criterion | Docling (Python worker) | Cloud Vision OCR API | Tesseract.js (Node) |
|---|---|---|---|
| **Arabic + RTL accuracy (5 sample pages)** | 94% (clean layout) | 97% (best on noisy scans) | 61% (breaks RTL tables) |
| **License** | MIT | Proprietary SaaS | Apache-2.0 |
| **Runtime fit** | Needs Python worker | Pure HTTP from Node.js | In-process Node.js |
| **Cost / 1,000 pages** | Infra CPU/GPU only | ~$1.50–$5.00 | Free |
| **Data privacy** | Self-hosted | External vendor DPA needed | Self-hosted |

### F. Agent Responsibilities
- **Universal:** Cite primary docs with dates/versions; isolate PoC code so throwaway experiments never pollute `main`; present trade-offs neutrally for human sign-off.
- **Claude Code / Antigravity:** Use web search / doc fetching (`source-driven-development`) to verify current releases and licenses; run PoC scripts in a throwaway branch or scratch directory.

### G. Mode Selection
**`Assessment` + ADR (`Debate`)**. No production code changes happen until the human approves the ADR; integration then proceeds under `full` mode.

### H. Expected Deliverables
- Cited comparison matrix grounded in official docs.
- Reproducible PoC benchmark results on real sample PDFs.
- Draft ADR (`DEC-*`) awaiting human approval, with zero production dependencies added yet.

### I. Common Mistakes
1. **Choosing based on GitHub stars or LLM memory:** Ignores Arabic/RTL accuracy, license traps (AGPL), or abandoned maintenance. *Fix:* Always verify official docs + test on real samples.
2. **Committing messy PoC code directly into `src/`:** Throwaway experiments become permanent tech debt. *Fix:* Keep PoC isolated and delete/discard it before real implementation.
3. **Ignoring vendor lock-in:** Coupling the entire app directly to one OCR SDK. *Fix:* Wrap the chosen engine behind a narrow `DocumentParser` interface.

### J. Decision Exercise
Candidate A (Cloud OCR) achieves 97% accuracy and takes 1 day to integrate, while Candidate B (self-hosted Docling) achieves 94% and requires a Python worker. However, your school contracts forbid sending copyrighted publisher textbooks to third-party US cloud APIs. Which do you recommend?

### K. Expert Walkthrough
**Decision:** Recommend **Candidate B (self-hosted Docling)** behind a `DocumentParser` interface — because the contractual/privacy constraint is a **hard disqualifier**, not a weighted preference.
**Alternatives considered:** Cloud OCR (disqualified unless vendor signs an approved regional zero-retention DPA).
**Tradeoff:** Higher initial infra setup (Python worker) in exchange for legal compliance and zero per-page API cost.
**Verification:** Record the legal constraint explicitly in `DEC-024` so nobody later "optimizes" by swapping in a non-compliant cloud API.

---

## Scenario 14: Safely Refactoring a Large Module

### A. Situation
`src/lib/server/course-access.ts` has grown to ~1,050 lines. It mixes subscription checks, enrollment logic, trial expiration, teacher overrides, and email notifications in deeply nested `if/else` blocks. It has almost zero unit tests, and every bugfix breaks something else. You want to restructure it **without changing any externally observable behavior**.

### B. Learning Objectives
- Write **characterization tests** to lock down existing behavior *before* moving a single line of code.
- Apply **`code-simplification`** and **`doubt-driven-development`** incrementally.
- Strictly separate **behavior-preserving refactoring** from **bugfixes or new features**.

### C. Recommended Workflow
1. **Discover and document existing behavior (including weird edge cases).**
   - *What to do:* Read every exported function, caller, and side effect (DB writes, emails, thrown error types) in `course-access.ts`. List every branch and edge case.
   - *Why it matters:* "Weird" edge cases are often relied upon by callers or billing flows.
   - *Information needed:* `course-access.ts` + all callers (`rg "course-access"`).
   - *Output produced:* Behavior inventory.
   - *If skipped:* Refactoring silently changes an edge case and breaks paying students' access.
2. **Write characterization tests first (Pinning the baseline).**
   - *What to do:* Write a comprehensive test suite asserting what `course-access.ts` *currently does* for every branch (active subscription, expired trial, grace period, teacher override, invalid ID, side-effect calls). Commit these tests in PR #1 *before* refactoring.
   - *Why it matters:* Gives you an automated safety net that catches any accidental behavior change instantaneously.
   - *Information needed:* Behavior inventory.
   - *Output produced:* Green characterization test suite on unmodified code.
   - *If skipped:* You are refactoring blindfolded.
3. **Refactor in small, reversible steps (`code-simplification`).**
   - *What to do:* Extract one cohesive responsibility at a time (e.g., pure `evaluateAccessDecision()` policy function separated from DB fetching and email side effects), running tests after every single extraction. Preserve the original public export signatures (or re-export from `course-access.ts`).
   - *Why it matters:* If a test turns red, you know the exact 15-line move that broke it.
   - *Information needed:* Green characterization tests + `CODING_STANDARDS.md`.
   - *Output produced:* Clean, modular, low-nesting code with identical behavior.
   - *If skipped:* Giant "rewrite everything" diffs hide subtle regressions.
4. **Verify zero unintended behavior changes (`doubt-driven-development`).**
   - *What to do:* Re-run characterization tests, type-checks, and integration tests on clean `HEAD`. If you spotted an actual bug during refactoring, **log a separate Issue** instead of mixing a behavior change into the refactor PR.
   - *Why it matters:* Reviewers can trust a pure refactor PR; mixed refactor + behavior-change PRs are notorious bug factories.
   - *Information needed:* Full test output + diff inspection.
   - *Output produced:* Verified, reviewable refactor PR.
   - *If skipped:* Reviewers cannot tell whether a diff change is an intended fix or an accidental regression.

### D. Skills and Personas
- **`code-simplification`** *(Essential)* — Guides clarity and complexity reduction without changing behavior.
- **`doubt-driven-development`** *(Essential)* — Challenges assumptions about "dead" or "redundant" branches in unfamiliar/high-stakes code.
- **`test-driven-development`** *(Essential)* — Used here for characterization/regression pinning before refactoring.
- **`anti-slop-engineering`** *(Essential — `full` or `focused` mode)* — Documents behavior-preservation proof proportionally.
- **`code-reviewer`**, **`test-engineer`** *(Optional personas)* — Verify behavior preservation and characterization test completeness.

### E. Repository and GitHub Artifacts
- **PR #1 (Characterization Tests Only):** `src/lib/server/course-access.test.ts` (zero production code changes; proves tests pass on current `main`).
- **PR #2 (Pure Refactor):** Extracted pure policy helper (`access-policy.ts`) + side-effect orchestration (`course-access.ts`), with identical characterization tests passing unchanged.
- **Follow-up Issue (if a bug was noticed):** Separate GitHub Issue for any discovered bug so it gets its own test and review.

### F. Agent Responsibilities
- **Universal:** Never refactor untested high-stakes code without writing characterization tests first; never bundle bugfixes or feature additions into a refactor PR.
- **Claude Code:** Run `/code-simplify` after characterization tests are green.
- **Antigravity:** Invoke `/agent-skills:code-simplification` and `/agent-skills:doubt-driven-development`.

### G. Mode Selection
- Choose **`full` mode** when refactoring a **high-stakes, security/billing-critical, or multi-file module** like `course-access.ts` (where an accidental behavior shift leaks access or locks out paying students).
- Choose **`focused` mode** only for **localized, low-risk simplification** (e.g., cleaning up a single pure helper function that already has strong test coverage, omitting `CHG-*`/`DEC-*` boilerplate).

### H. Expected Deliverables
- Characterization test suite passing *before* and *after* refactoring.
- Cleanly decomposed module with reduced cyclomatic complexity and zero behavior changes.
- Separate Issue(s) logged for any pre-existing bugs uncovered along the way.

### I. Common Mistakes
1. **Refactoring and fixing bugs in the same PR:** Makes it impossible for reviewers to verify behavior preservation. *Fix:* Keep refactoring strictly behavior-preserving; fix bugs in a follow-up PR.
2. **Deleting a "weird" `if` branch without checking callers/history:** Breaks a legacy edge case (like grandfathered free accounts). *Fix:* Check `git blame` and pin behavior with a characterization test (`doubt-driven-development`).
3. **Modifying existing tests to make the refactor pass:** Destroys the entire point of characterization tests. *Fix:* Characterization tests must pass *unmodified* across the refactor.

### J. Decision Exercise
While refactoring `course-access.ts`, you notice that expired trials are accidentally granted 1 extra hour of access due to `<` vs `<=` timezone math. Should you fix that bug right now inside your refactor PR?

### K. Expert Walkthrough
**Decision:** **No.** Pin the *current* behavior in your characterization test with a `// NOTE: existing <= behavior; tracked in Issue #312` comment, finish the pure refactor cleanly, and fix the `<` vs `<=` bug in a tiny, dedicated follow-up `focused` mode PR (after confirming with product whether that 1-hour grace period is a bug or intentional!).
**Alternatives considered:** Fixing inline (mixes behavior change with structural diff and assumes intent without checking).
**Tradeoff:** One tiny extra PR in exchange for crystal-clear reviewability and zero surprises.
**Verification:** PR #2 passes 100% of unmodified characterization tests; Issue #312 tracks the follow-up.

---

## Scenario 15: Performing Security, Performance, Testing, and Accessibility Audits

### A. Situation
Your LMS is preparing for a major public launch. Before releasing, you want a comprehensive, objective quality audit covering **code quality, security, test coverage, web performance (Core Web Vitals), and accessibility (WCAG 2.2 AA)** — without agents randomly editing code mid-audit.

### B. Learning Objectives
- Apply all **five existing personas** with clear, non-overlapping responsibilities.
- Use the repo's endorsed **parallel fan-out + merge** orchestration pattern (`docs/agents.md`).
- Consolidate findings, resolve conflicting recommendations across personas, and prioritize remediation without auto-fixing.

### C. Recommended Workflow
1. **Pin the audit commit and environment.**
   - *What to do:* Freeze a clean commit SHA on `main` (or staging build URL) so every persona audits the exact same snapshot.
   - *Why it matters:* Prevents moving-target findings.
   - *Information needed:* Commit SHA, staging URL, and key user journeys (Login, Book Reader, AI Assistant, Checkout).
   - *Output produced:* Audit brief.
   - *If skipped:* Personas audit different states and produce irreconcilable reports.
2. **Fan out the five personas in parallel (read-only).**
   - *What to do:* Run each persona in its own fresh context window with a single perspective (`[Existing Rule]` — personas never invoke other personas).
   - *Why it matters:* Fresh context eliminates sunk-cost bias and keeps each specialist sharp.
   - *Information needed:* Audit brief + relevant code/URLs.
   - *Output produced:* 5 independent specialist reports with evidence (`file:line`, CWV numbers, axe/WCAG findings, coverage gaps).
   - *If skipped:* Running one giant "audit everything" prompt yields shallow, generic checklists.
3. **Consolidate reports and resolve cross-persona conflicts.**
   - *What to do:* Main coordinator merges all 5 reports into a unified audit matrix, deduplicating overlaps and explicitly resolving trade-offs (e.g., `web-performance-auditor` recommends lazy-loading a modal/script vs. `accessibility-auditor` requiring immediate focus management; or `security-auditor` requiring strict CSP headers vs. inline font/script optimization).
   - *Why it matters:* Unresolved conflicts cause ping-pong PRs where fixing performance breaks accessibility.
   - *Information needed:* All 5 persona reports.
   - *Output produced:* Consolidated Audit Report with conflict resolutions (`DEC-*` if architectural).
   - *If skipped:* Teams fix one axis and regress another.
4. **Prioritize into release blockers vs. post-launch backlog (do not auto-fix).**
   - *What to do:* Classify findings as **P0 Release Blocker** (auth/RLS bypass, critical data loss, WCAG keyboard trap on checkout), **P1 Pre-Launch Target**, or **P2 Post-Launch**. Present to the human owner for approval before creating remediation Issues.
   - *Why it matters:* Keeps assessment strictly separate from implementation (`[Existing Rule]`).
   - *Information needed:* Consolidated report + launch date/risk tolerance.
   - *Output produced:* Human-approved remediation backlog (feeds into Scenario 20).
   - *If skipped:* Agents churn the entire codebase right before release.

### D. Skills and Personas
All **five existing personas** are *Essential* here (parallel fan-out):

| Persona | Responsibility | What It Inspects | Expected Evidence Output |
|---|---|---|---|
| **`code-reviewer`** | Maintainability, correctness, architecture fit | Diffs/modules across 5 review axes | Severity-labeled findings with `file:line` |
| **`security-auditor`** | Vulnerability detection & auth boundaries | RLS policies, auth flows, input validation, secrets, OWASP risks | Exploitable attack vectors + exact code/SQL citations |
| **`test-engineer`** | Test strategy & coverage blind spots | Critical paths, negative auth tests, flaky/missing assertions | Coverage gap map + concrete missing test cases |
| **`web-performance-auditor`** | Core Web Vitals & runtime efficiency | LCP, INP, CLS, bundle size, waterfall, DB/API latency | Measured metrics/traces + bottleneck locations |
| **`accessibility-auditor`** | WCAG 2.2 AA conformance | Keyboard navigation, focus traps, ARIA, color contrast, screen reader flow | Specific WCAG criterion violations + DOM/URL citations |

- **Relevant Skills (activated inside personas where applicable):** `code-review-and-quality`, `security-and-hardening`, `performance-optimization`, `accessibility-engineering`, `browser-testing-with-devtools`.
- **Unnecessary:** `incremental-implementation`, `shipping-and-launch` (audit only — no code edits or deploy yet).

### E. Repository and GitHub Artifacts
- **Consolidated Audit Report:** `docs/assessments/YYYY-MM-DD-pre-release-audit.md`
- **Conflict Resolution Block Example:**
```markdown
### Cross-Persona Conflict #1
- **web-performance-auditor:** Defer loading custom Arabic webfont until idle to reduce LCP by 180ms.
- **accessibility-auditor:** Fallback system font lacks diacritic legibility for dyslexic/low-vision Arabic readers and causes CLS layout shift.
- **Resolution:** Preload WOFF2 subset with `font-display: swap` + matched fallback metrics (`size-adjust`) — preserves legibility & zero CLS while keeping LCP within budget.
```

### F. Agent Responsibilities
- **Universal:** Strictly read-only audit; personas never call other personas; coordinator merges without silently discarding any persona's findings.
- **Claude Code:** `/ship-check` fans out `code-reviewer` + `security-auditor` + `test-engineer` in parallel; run `/webperf` and `/a11y` (or spawn `web-performance-auditor` and `accessibility-auditor` subagents) alongside them, then merge in the main session.
- **Antigravity:** Remember that legacy `/ship-check` automatic fan-out is unavailable in affected `agy` 1.1.x (`docs/antigravity-setup.md`); invoke the 5 personas explicitly via `/agents` or parallel `invoke_subagent` calls, then synthesize in the coordinator session.

### G. Mode Selection
**`Assessment`** (multi-persona read-only audit). Individual approved fixes afterward run in `full` mode (security/auth) or `focused` mode (isolated a11y/perf tweaks).

### H. Expected Deliverables
- 5 evidence-backed persona reports pinned to the same commit SHA.
- 1 consolidated, deduplicated, conflict-resolved audit report with P0/P1/P2 priority tiers.
- Zero modified application files.

### I. Common Mistakes
1. **Asking one persona to do all 5 audits at once:** Dilutes focus and misses deep security/WCAG issues. *Fix:* Keep 1 persona = 1 role (`docs/agents.md`).
2. **Letting `security-auditor` or `accessibility-auditor` edit code directly during the audit:** Breaks separation of assessment vs. implementation and risks unreviewed side effects. *Fix:* Audit read-only → human approves → implementation owner fixes.
3. **Ignoring conflicting advice between personas:** Fixing performance by breaking accessibility (or vice versa). *Fix:* Resolve conflicts explicitly during the merge step.

### J. Decision Exercise
The `web-performance-auditor` flags a P1 issue (hero image is 1.4 MB, LCP = 3.8s), while `security-auditor` flags a P0 issue (students can download any book PDF by guessing sequential integer IDs). Both can be fixed in 2 hours, but you only have time for one today. Which goes first, and should the auditor fix it?

### K. Expert Walkthrough
**Decision:** Fix the **P0 broken-object-level authorization (IDOR)** first, and route the fix to an **implementation workflow** (`full` mode with `security-and-hardening` + `test-driven-development`), *not* inside the read-only `security-auditor` assessment session. Then have `security-auditor` re-verify the fix PR.
**Alternatives considered:** Fixing LCP first because it's visible to users (leaves an exploitable data breach live).
**Tradeoff:** Publicly visible polish waits 2 hours while an active security vulnerability is eliminated and verified with a negative auth test.
**Verification:** Negative integration test proves Student A receives `403` when requesting Student B's PDF ID; `security-auditor` confirms PASS.

---
## Scenario 16: Creating and Activating Engineering Invariants

### A. Situation
Code review reveals that three backend API routes (`src/routes/api/**/+server.ts`) rely on the SvelteKit frontend hiding buttons instead of checking authorization server-side. You want to turn this lesson into a permanent, enforceable engineering invariant: **"Every backend endpoint must independently verify authorization."**

### B. Learning Objectives
- Distinguish **Intent**, **Acceptance Criteria**, **Invariant**, **Decision**, and **Evidence**.
- Promote an invariant safely through **`Proposed → Shadow → Active`** without breaking developer flow or auto-enforcing noisy rules.
- Enforce the human ownership and approval gate (`[Existing Rule]` — an agent may *propose*, never *activate* an invariant on its own).

### C. Recommended Workflow
1. **Draft the invariant in `Proposed` status with full schema and provenance.**
   - *What to do:* Log `INV-007` in `.engineering/invariants/registry.md` (when the repository has opted into `.engineering/` via `onboarding`; in un-onboarded or external OSS repos, propose the rule inside existing `CONTRIBUTING.md`/`AGENTS.md` or a clean PR body without committing unsolicited `.engineering/` files) specifying: Rule ID, Name, plain-English Description, Scope (`src/routes/api/**/+server.ts` excluding explicit public allowlist such as `/api/health` and `/api/auth/login`), Verification method, Provenance (PRs/audit finding), named **Human** Owner (never agent self-approval), Severity (`Blocker`), and Status = **`Proposed`**.
   - *Why it matters:* Clear scope and public allowlist prevent noisy false positives from day one.
   - *Information needed:* Audit evidence showing the 3 vulnerable routes + list of genuinely public endpoints.
   - *Output produced:* `Proposed` entry in `registry.md` (and optional `invariants/INV-007-server-authz.md` with examples).
   - *If skipped:* Vague rules like "check auth everywhere" fail on `/api/health` and get ignored by developers.
2. **Assess existing codebase and design a deterministic check + test fixtures.**
   - *What to do:* Write a deterministic script/ESLint/Semgrep rule verifying every `+server.ts` handler calls `requireAuth(locals, role)` or explicitly declares `export const PUBLIC_ROUTE = { reason: '...' }`. Pair it with true-positive (violation) and true-negative (compliant) test fixtures.
   - *Why it matters:* Deterministic checks run in milliseconds on every commit, whereas LLM checks are slow and probabilistic (`[Existing Rule]` — `Codify`).
   - *Information needed:* Route handler patterns across the repo.
   - *Output produced:* Deterministic check script + fixtures + baseline violation list across existing endpoints.
   - *If skipped:* The rule stays a forgotten paragraph in Markdown.
3. **Run in `Shadow` mode to measure precision and fix existing violations.**
   - *What to do:* Enable the check in non-blocking `Shadow` mode in CI/local runs. Compare its findings against the plain-English invariant to eliminate false positives, and open targeted Issues to remediate the 3 existing non-compliant endpoints.
   - *Why it matters:* Prevents turning on a broken CI blocker that halts the whole team.
   - *Information needed:* Shadow-mode CI output across recent PRs.
   - *Output produced:* Verified precision report + remediated baseline violations.
   - *If skipped:* False positives destroy team trust in invariants.
4. **Obtain explicit human owner approval to promote `Shadow → Active`.**
   - *What to do:* Present the invariant, shadow precision report, and zero-violation baseline to the designated Rule Owner in `OWNERSHIP.md`. Only after human sign-off flip status to **`Active`** and enforce it as a blocking CI check.
   - *Why it matters:* Humans own the rules (`Own`); agents never unilaterally impose blocking CI gates.
   - *Information needed:* Rule Owner sign-off.
   - *Output produced:* `Active` invariant in `registry.md` + blocking CI gate.
   - *If skipped:* Unapproved agent rules create resentment and get bypassed with `--no-verify`.

### D. Skills and Personas
- **`anti-slop-engineering`** *(Essential — Codify & Own steps)* — Governs the `Proposed → Shadow → Active` lifecycle, opt-in `.engineering/` discipline, and named human ownership schema.
- **`doubt-driven-development`** *(Essential)* — Challenges the check logic in a fresh-context `Argue` pass (or, if subagents aren't available and the user can't be reached, flags a degraded single-agent self-check) to catch false positives like signed webhooks before `Shadow`.
- **`constraint-driven-development`** *(Essential)* — Helps formalize enforceable project-wide quality floors.
- **`security-and-hardening`** *(Essential)* — Ensures the authz helper pattern itself is airtight.
- **`security-auditor`** *(Essential persona)* — Reviews the public-route allowlist and verifies the check cannot be trivially bypassed.

### E. Repository and GitHub Artifacts
- **Registry Entry (`.engineering/invariants/registry.md`):**
```markdown
| Rule ID | Name | Description | Scope | Verification | Provenance | Owner | Severity | Status |
|---|---|---|---|---|---|---|---|---|
| INV-007 | Server-side endpoint authorization | Every API route calls `requireAuth()` or declares an audited `PUBLIC_ROUTE` reason | `src/routes/api/**/+server.ts` | Deterministic (`scripts/check-api-authz.js`) | Pre-release audit F-01 (3 routes) | @security-lead | Blocker | Shadow |
```
- **Deterministic Check + Fixtures:** `scripts/check-api-authz.js` + `scripts/check-api-authz.test.js`.

### F. Agent Responsibilities
- **Universal:** Draft the rule in `Proposed`, stress-test edge cases via `doubt-driven-development`, build deterministic check + fixtures, run in `Shadow`, report exact existing violations, and **stop** for named **human** owner approval (never agent self-approval) before promoting to `Active` or accepting any risk exception. Commit `.engineering/` notes only in repos opted in via `onboarding`.
- **Claude Code / Antigravity:** Same workflow; attach exact fixture test output (`PASS`) and Shadow scan summary to the PR.

### G. Mode Selection
**`full` mode** — Establishing a repo-wide security invariant and CI gate affects every future PR and requires `Argue`, `Codify`, `Prove`, `Debate` (public-route exception policy), and `Own` with a named human owner.

### H. Expected Deliverables
- `INV-007` logged with provenance, scope, and named human owner.
- Deterministic check with passing true-positive/true-negative fixtures.
- Shadow-mode report proving zero false positives, awaiting human sign-off for `Active`.

### I. Common Mistakes
1. **Jumping straight from `Proposed` to `Active` in one commit:** Blocks unrelated PRs with false positives on `/api/health` or webhooks. *Fix:* Always validate in `Shadow` first.
2. **Creating an ownerless invariant:** When the framework evolves, nobody knows who can update or deprecate it. *Fix:* Every `Active` invariant requires a named human owner in `OWNERSHIP.md`.
3. **Altering production code weirdly just to appease a buggy lint rule:** *Fix:* Fix or deprecate the rule instead (`[Existing Rule]` — `skills/anti-slop-engineering/references/workflow-protocols.md`).

### J. Decision Exercise
Your Shadow-mode check catches 3 genuinely vulnerable endpoints *and* flags `/api/webhooks/stripe` (which uses HMAC signature verification instead of a student session cookie). Should you add `requireAuth()` to the Stripe webhook to satisfy the rule?

### K. Expert Walkthrough
**Decision:** **No — refine the invariant and check.** Stripe webhooks authenticate via **HMAC signature verification**, not user session cookies. Update `INV-007` to accept either `requireAuth()` (user session) *or* `requireWebhookSignature()` (signed external callback) *or* an audited `PUBLIC_ROUTE` declaration.
**Alternatives considered:** Adding a hacky bypass comment (`// eslint-disable`) — hides legitimate security review.
**Tradeoff:** Slightly smarter check logic, zero false positives, and stronger webhook security.
**Verification:** Add a test fixture for `requireWebhookSignature()` and re-run `Shadow` scan.

---

## Scenario 17: Applying Anti-Slop to a Large Feature

### A. Situation
You are building **Multi-Role Institution Admin & Student Invitations** — a high-risk feature spanning Authentication (invite tokens, role elevation), Supabase Database (new `institutions` & `invitations` tables + RLS), Node.js API (invite creation, acceptance, revocation), and SvelteKit 5 Frontend (Admin dashboard + accept-invite page).

### B. Learning Objectives
- Execute the **complete 7-step Anti-Slop lifecycle** (`Step 0 Discover → Step 6 Own & PR`) without skipping steps or creating unnecessary bloat.
- Know exactly what each step produces and how the artifacts link together.
- Decide confidently between **`full` mode**, **`focused` mode**, and **`onboarding` mode**.

### C. Recommended Workflow
1. **Step 0 — Discover:** Inspect stack, test/browser tools, orchestration capabilities, and progressively retrieve `.engineering/INDEX.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `ARCHITECTURE.md`, and relevant `[[DEC-*]]` / `[[INV-*]]` (e.g., `INV-007` server authz).
   - *Output:* Verified context brief; any conflict with prior auth decisions surfaced upfront.
   - *If skipped:* Violates existing auth/RLS conventions and duplicates helpers.
2. **Step 1 — Capture:** Create `.engineering/changes/CHG-20261207-institution-invites.md` recording immutable **Intent (WHY)** and individually testable **Acceptance Criteria (HOW)** (e.g., `AC-1`: invite token expires in 72h and is single-use; `AC-2`: student cannot elevate own role; `AC-3`: expired token shows actionable UI error).
   - *Output:* `CHG-*` note with YAML frontmatter.
   - *If skipped:* Scope drifts silently mid-build.
3. **Step 2 — Argue:** Run Author vs. Challenger before finalizing implementation using a `doubt-driven-development` fresh-context Challenger subagent (or, if subagents aren't available and the user can't be reached, explicitly flag a degraded single-agent self-check). Challenge token hashing (store SHA-256 hash, never plaintext token in DB), race condition on concurrent invite acceptance, and email-mismatch handling.
   - *Output:* `Argue Log` in `CHG-*` with outcomes (`Fixed`, `Accepted`, `Accepted Risk` — requiring a named **human** owner, or `Human Decision Required`).
   - *If skipped:* Plaintext invite tokens or race conditions ship into production.
4. **Step 3 — Codify:** Check diff against `invariants/registry.md` (`INV-007`, RLS enabled on every `public.*` table) and `CODING_STANDARDS.md`. If a new recurring security rule emerges (e.g., "Never store raw bearer/invite tokens in Postgres"), log it as `Proposed`.
   - *Output:* Per-invariant `PASS`/`FAIL` table in `CHG-*`.
   - *If skipped:* Regression against established team guardrails.
5. **Step 4 — Prove:** On clean `HEAD` (`git status --short` empty), run unit/integration/RLS tests, type-check, linter, API probes (reuse of accepted token → `410 Gone`), and before/after browser screenshots + DOM snapshot of the invite acceptance flow (`0` console errors).
   - *Output:* Concrete evidence tied to exact `git rev-parse --short HEAD` in `CHG-*`.
   - *If skipped:* Unverified UI or stale test results ship broken code.
6. **Step 5 — Debate:** Record durable decisions in `.engineering/decisions/DEC-NNN-hashed-single-use-invite-tokens.md` (`approval: human-approved | agent-recommended`, `status: settled | human-review-required`). Escalate any open security/product trade-off (e.g., whether an invite can be accepted by a different email than invited) for explicit human sign-off.
   - *Output:* Durable `DEC-*` note(s) linked via `[[DEC-*]]`.
   - *If skipped:* Agents silently make security policy decisions.
7. **Step 6 — Own & PR:** Confirm every active invariant and `Accepted Risk` has a named **human** owner in `OWNERSHIP.md` (never agent self-approval), update `INDEX.md`/`ARCHITECTURE.md` *only* for the new durable decision/domain (never listing every `CHG-*`), and publish the 7-section PR body (`Intent`, `Acceptance Criteria`, `Decisions`, `Invariants`, `Evidence`, `Audit Trail`) with standard clickable Markdown links. *(Note: commit `.engineering/` notes only in repos opted in via `onboarding`; in un-onboarded or external OSS repos, keep working checks in scratch and publish a clean self-contained PR body without unsolicited files or broken links.)*
   - *Output:* Review-ready PR where humans review **intent, decisions, rules, and evidence** instead of raw diff archaeology.
   - *If skipped:* Reviewer must reverse-engineer 800 lines of diff with zero context.

### D. Skills and Personas
- **`anti-slop-engineering`** *(Essential — `full` mode)* — Orchestrates the entire 7-step accountability lifecycle.
- **`spec-driven-development`**, **`planning-and-task-breakdown`**, **`incremental-implementation`**, **`test-driven-development`** *(Essential)* — Spec, vertical slicing, and build loop.
- **`security-and-hardening`**, **`frontend-ui-engineering`**, **`browser-testing-with-devtools`** *(Essential)* — Auth security and UI visual proof.
- **`code-reviewer`**, **`security-auditor`**, **`test-engineer`** *(Essential personas — parallel fan-out before merge)*.

### E. Repository and GitHub Artifacts
- `.engineering/changes/CHG-20261207-institution-invites.md` (single unified change record).
- `.engineering/decisions/DEC-025-invite-token-security.md` (durable decision).
- Updated `.engineering/INDEX.md` (linking `[[DEC-025-invite-token-security]]`) & `ARCHITECTURE.md` (new `institutions` module).
- 7-section GitHub PR body with exact `HEAD` SHA and clickable relative links.

### F. Agent Responsibilities
- **Universal:** Capture `CHG-*` incrementally during execution; never fabricate proof; escalate `human-review-required` decisions before merging.
- **Claude Code:** Spawn a fresh read-only subagent with `doubt-driven-development` as Challenger in Step 2 (`Argue`), and run `/ship-check` parallel fan-out in Step 6.
- **Antigravity:** Use `invoke_subagent` (`research` role) with `doubt-driven-development` as a fresh-context Challenger in Step 2, `browser-testing-with-devtools` (Playwright / Chrome DevTools MCP) in Step 4, and direct persona invocations before Step 6.

### G. Mode Selection
**`full` mode** — Security-sensitive, multi-layer, schema + auth + UI feature.
- *When to use **`focused` mode** instead:* Small bugfixes, isolated UI tweaks, or 1–2 file patches — skips committing `changes/CHG-*.md` boilerplate and standalone `DEC-*` files, checks invariants, proves behavior on `HEAD`, and emits a compact 3-part PR summary (`Intent`, `Evidence`, and `Decisions/Risks` only if any exist, omitting empty sections).
- *When to use **`onboarding` mode** instead:* First-time opt-in setup of `.engineering/` invariants and human ownership on an existing repo.

### H. Expected Deliverables
- Complete `CHG-*` record, durable `DEC-*` note(s), passing RLS + API + browser evidence on clean `HEAD`, and a 7-section PR body ready for fast human decision review.

### I. Common Mistakes
1. **Writing all Anti-Slop docs in one rush after coding:** Misses mid-session `Argue` catches and turns the process into performative paperwork. *Fix:* Capture incrementally at each step.
2. **Using `full` mode for a 2-line CSS typo:** Creates process fatigue and file churn so developers abandon the system. *Fix:* Right-size with `focused` mode (zero `CHG-*`/`DEC-*` file commits, compact 3-part PR summary).
3. **Hiding an open security trade-off inside a 40-line prose paragraph:** Reviewer misses it. *Fix:* Surface `human-review-required` decisions at the top of PR Section 3 (`Decisions`).

### J. Decision Exercise
During Step 2 (`Argue`), the Challenger asks: *"What if an admin invites `ali@school.edu`, and Ali forwards the link to his personal Gmail `ali.personal@gmail.com`?"* Should the Author silently choose "allow any logged-in user" and finish the PR?

### K. Expert Walkthrough
**Decision:** **No — escalate as `Human Decision Required` (`Debate`).** That is a security & product policy choice (strict email binding prevents link-forwarding hijacks; flexible binding helps students with multiple emails).
**Alternatives considered:** Guessing strict binding without asking (better than loose, but still a silent product assumption that might frustrate schools).
**Tradeoff:** A 1-minute human decision prevents a post-launch security incident or support flood.
**Verification:** Record the human's ruling in `DEC-025` (`approval: human-approved`), write an integration test enforcing that exact rule, and link `DEC-025` in the PR body.

---

## Scenario 18: Discovering an Architectural Conflict During Implementation

### A. Situation
While implementing **Offline Book Reading** for Capacitor mobile (Issue `#240`), the agent discovers that `DEC-008` (*"All textbook content must be fetched live per-page via short-lived signed URLs and never cached persistently on client devices for DRM compliance"*) directly conflicts with the new offline-reading requirement.

### B. Learning Objectives
- Recognize when an agent **must stop implementing** and escalate an architectural/compliance conflict.
- Gather concrete evidence, evaluate alternatives honestly, and supersede or reopen ADRs safely.
- Resume implementation only after explicit human approval.

### C. Recommended Workflow
1. **Stop immediately — do not work around or silently violate the ADR.**
   - *What to do:* Halt code edits as soon as the conflict between Issue `#240` and `DEC-008` is detected. Keep the working tree clean (or stash/save progress on the feature branch without merging).
   - *Why it matters:* Silently overriding `DEC-008` could violate publisher DRM contracts and expose the company to legal liability.
   - *Information needed:* `DEC-008` + Issue `#240` spec.
   - *Output produced:* Explicit conflict stop notice.
   - *If skipped:* Agent ships an illegal/unapproved plaintext PDF cache.
2. **Verify the original decision's context and related invariants.**
   - *What to do:* Read `DEC-008` completely (origin, owner, legal/security rationale, linked `INV-*` rules) and check whether any newer `DEC-*` already superseded it (`doubt-driven-development`).
   - *Why it matters:* Confirms whether the constraint is still active and who owns the sign-off.
   - *Information needed:* `.engineering/decisions/DEC-008-*.md`, `invariants/registry.md`, `OWNERSHIP.md`.
   - *Output produced:* Verified constraint brief.
   - *If skipped:* You escalate without context or miss an already-approved exception.
3. **Draft concrete alternatives with trade-offs for human decision.**
   - *What to do:* Present 2–3 structured options:
     - **Option A (Reopen & Supersede `DEC-008`):** Encrypted on-device cache in Capacitor secure storage with 7-day offline license expiry (requires publisher/legal sign-off).
     - **Option B (Narrow Scope):** Allow offline caching *only* for open-license/school-owned PDFs (`license_type = 'open'`), keeping `DEC-008` enforced for publisher books.
     - **Option C (Defer/Cancel `#240`):** Keep `DEC-008` strictly intact and close `#240` as won't-do.
   - *Why it matters:* Gives the human owner actionable choices instead of a vague "I'm blocked."
   - *Information needed:* Technical feasibility + security/legal constraints.
   - *Output produced:* Draft `DEC-026` (`status: human-review-required`, `approval: agent-recommended`) or `DEC-008` marked `reopened`.
   - *If skipped:* Human has to do all the option analysis themselves.
4. **Update ADR lineage after human approval, then resume safely.**
   - *What to do:* Once the human selects an option (e.g., Option B), update `DEC-008` (`status: superseded`, `superseded_by: "[[DEC-026-scoped-offline-caching]]"` — kept in place, never deleted), update Issue `#240`'s Acceptance Criteria, and resume implementation with tests proving publisher books are still never cached.
   - *Why it matters:* Preserves full auditability of *why* the rule evolved.
   - *Information needed:* Explicit human approval.
   - *Output produced:* Updated ADR lineage + revised `AC-*` + compliant implementation.
   - *If skipped:* Future agents see contradictory rules and break DRM compliance again.

### D. Skills and Personas
- **`doubt-driven-development`** *(Essential)* — Enforces stopping when code/requirements collide with high-stakes constraints.
- **`documentation-and-adrs`** *(Essential)* — Properly reopens/supersedes `DEC-008` in place.
- **`anti-slop-engineering`** *(Essential — Debate step / `full` mode)* — Escalates the conflict cleanly for named human sign-off.
- **`capacitor-mobile`** *(Optional — once resumed)* — Guides Capacitor secure storage and `isNativePlatform()` offline guards after the ADR conflict is resolved.
- **`security-auditor`** *(Optional persona)* — Evaluates Option A's encryption/DRM threat model if considered.

### E. Repository and GitHub Artifacts
- **Conflict Escalation Comment on Issue `#240`** + **Draft `DEC-026`** referencing `[[DEC-008]]`.
- **In-place update to `DEC-008`** once approved (`status: superseded`, `superseded_by: "[[DEC-026-scoped-offline-caching]]"`).

### F. Agent Responsibilities
- **Universal:** Stopping on an ADR/invariant conflict is a *success*, not a failure. Never "be helpful" by silently bypassing an accepted ADR.
- **Claude Code / Antigravity:** Report the conflict with exact `DEC-008` quotes and structured options, then wait for human input before modifying code.

### G. Mode Selection
**`full` mode** — Reopening/superseding a security or compliance ADR always requires full Debate + named human sign-off + verification.

### H. Expected Deliverables
- Clear conflict report citing `DEC-008` and concrete alternatives.
- Human-approved ADR update (`DEC-026` + `DEC-008` superseded in place).
- Implementation and tests strictly enforcing the approved boundary.

### I. Common Mistakes
1. **"I noticed `DEC-008` forbade caching, so I cached it in IndexedDB anyway to finish the ticket":** Catastrophic compliance breach. *Fix:* Stop and escalate every time.
2. **Deleting `DEC-008` once Option B is chosen:** Loses the history of *why* publisher books remain non-cacheable. *Fix:* Supersede in place.
3. **Escalating with "Blocked by `DEC-008`, what do I do?":** Pushes analysis work onto the human. *Fix:* Always bring 2–3 concrete options with trade-offs.

### J. Decision Exercise
You discover `DEC-008` was written 18 months ago by an engineer who has since left the company. Does that mean you can ignore `DEC-008` and implement offline caching immediately?

### K. Expert Walkthrough
**Decision:** **No.** Architectural and compliance decisions belong to the *repository/organization*, not to one departed employee. Escalate to the current owner in `OWNERSHIP.md` so they can confirm whether the underlying DRM constraint still holds and assign a new owner if needed.
**Alternatives considered:** Treating old ADRs by former employees as expired (dangerous — legal/security constraints outlive individual authors).
**Tradeoff:** Brief pause to confirm ownership, zero silent compliance breaches.
**Verification:** Current owner signs off on `DEC-026` and updates `OWNERSHIP.md`.

---

## Scenario 19: Establishing an Engineering System for a New Repository

### A. Situation
You are starting a brand-new SvelteKit 5 + TypeScript + Supabase + Tailwind v4 project from scratch. You want a clean, maintainable engineering system from Day 1 — **without** drowning a 0-line repo in 40 empty documentation files.

### B. Learning Objectives
- Build a **Minimum Viable Engineering System** that scales cleanly as the project grows.
- Wire `AGENTS.md`, `CLAUDE.md`, skills, personas, Markdown knowledge, GitHub Issues, ADRs, PR templates, and CI with zero duplication.
- Avoid overengineering and "empty-template slop."

### C. Recommended Workflow
1. **Create the lean root instruction pointers (`AGENTS.md` / `CLAUDE.md`).**
   - *What to do:* Write a short (~40-line) `AGENTS.md` (for Antigravity/OpenCode/universal) and thin `CLAUDE.md` (pointing to `AGENTS.md` or shared rules) defining: stack, exact test/check commands, **Context Loading Protocol** (read `.engineering/INDEX.md` + `GLOSSARY.md` + `CODING_STANDARDS.md` first), and skill routing. Remember `[Existing Rule]`: never copy `agent-skills`'s own contributor `AGENTS.md` into your app repo.
   - *Why it matters:* Gives both Claude Code and Antigravity identical, non-conflicting project rules from commit #1.
   - *Information needed:* Chosen stack + package manager + CI commands.
   - *Output produced:* Thin `AGENTS.md` and `CLAUDE.md`.
   - *If skipped:* Every agent session guesses commands and invents conflicting conventions.
2. **Initialize the minimum viable `.engineering/` Markdown knowledge layer.**
   - *What to do:* Create only the **essential** starter files: `.engineering/.gitignore`, `INDEX.md`, `GLOSSARY.md` (seed 5–10 core domain terms), `CODING_STANDARDS.md` (1 page of real stack rules, e.g., Svelte 5 runes, Tailwind v4), `OWNERSHIP.md`, and `invariants/registry.md` (start with 2–3 high-value starter invariants like "CI passes on `HEAD`" and "RLS enabled on `public.*`"). Create `decisions/` and `changes/` **lazily** when the first real decision/feature arrives.
   - *Why it matters:* Avoids empty boilerplate while establishing the exact home for future records.
   - *Information needed:* Initial domain vocabulary and team owners.
   - *Output produced:* Lean, Obsidian-compatible `.engineering/` directory.
   - *If skipped:* Teams either skip docs completely or create 30 empty files nobody maintains.
3. **Set up GitHub Issues, PR template, and basic CI gate.**
   - *What to do:* Add `.github/pull_request_template.md` (the 7-section Anti-Slop PR structure), configure GitHub Issue labels (`epic`, `bug`, `security`, `p0-blocker`), and add a minimal `.github/workflows/ci.yml` running type-check, lint, unit tests, and secret scan.
   - *Why it matters:* Makes GitHub Issues the single source of truth for tasks and CI the deterministic floor for every PR.
   - *Information needed:* GitHub repo + CI runner.
   - *Output produced:* Automated CI + standardized PR template.
   - *If skipped:* Unverified code merges straight to `main`.
4. **Install/enable the minimal starter skill pack (and scale on demand).**
   - *What to do:* Follow `[Existing Rule]` (`docs/getting-started.md`): start with the 3 highest-leverage skills (`spec-driven-development`, `test-driven-development`, `code-review-and-quality`), and let Claude Code / Antigravity activate specialist skills (`security-and-hardening`, `frontend-ui-engineering`, etc.) on demand.
   - *Why it matters:* Keeps agent context lean and fast.
   - *Information needed:* Claude Code plugin / Antigravity `agy plugin install`.
   - *Output produced:* Verified tool setup for both environments.
   - *If skipped:* Loading all 28 skills into every prompt burns context window and degrades accuracy.

### D. Skills and Personas
- **`anti-slop-engineering`** *(Essential — `onboarding` mode)* — Scaffolds opt-in `.engineering/` foundations cleanly.
- **`ci-cd-and-automation`** *(Essential)* — Sets up the minimal automated CI verification pipeline.
- **`git-workflow-and-versioning`** *(Essential)* — Sets branch protection, commit style, and secret scanning.
- **`documentation-and-adrs`** *(Optional)* — Helpful when recording Day-1 stack ADRs (e.g., why Supabase + SvelteKit 5).
- **Personas:** *Unnecessary* on Day 1 (no application code to audit yet).

### E. Repository and GitHub Artifacts
**Minimum Viable New-Repository Structure:**
```text
my-lms/
├── AGENTS.md                        # Universal repo rules + Context Loading Protocol
├── CLAUDE.md                        # Thin pointer to AGENTS.md + Claude-specific notes
├── .github/
│   ├── pull_request_template.md     # 7-section Anti-Slop PR template
│   └── workflows/ci.yml             # Type-check + lint + unit tests + secret scan
├── .engineering/
│   ├── .gitignore                   # Ignores .obsidian/workspace*, .artifacts/
│   ├── INDEX.md                     # Entry map (domains, glossary, standards, invariants)
│   ├── ARCHITECTURE.md              # Added once core modules exist
│   ├── GLOSSARY.md                  # 5–10 core domain terms
│   ├── CODING_STANDARDS.md          # 1-page stack conventions
│   ├── OWNERSHIP.md                 # Human owners
│   ├── invariants/registry.md       # 2–3 starter invariants
│   ├── decisions/                   # Populated lazily on first hard-to-reverse choice
│   └── changes/                     # Populated lazily on first feature PR
└── src/
```

### F. Agent Responsibilities
- **Universal:** Keep starter docs concise (< 1 page each); create `decisions/` and `changes/` notes only when real work justifies them.
- **Claude Code:** Install plugin; verify `CLAUDE.md` points to shared docs without duplicating them.
- **Antigravity:** Run `agy plugin install`, verify via `agy plugin list`, and keep `AGENTS.md` concise.

### G. Mode Selection
**`onboarding` mode** — Greenfield opt-in bootstrap. Switch to `full` mode for foundational architecture/auth features and `focused` mode for small tweaks.

### H. Expected Deliverables
- Working green CI pipeline on commit #1.
- Thin, synchronized `AGENTS.md` + `CLAUDE.md`, `.github/pull_request_template.md`, and lean `.engineering/` starter files.
- Verified skill discovery in Claude Code and/or Antigravity.

### I. Common Mistakes
1. **Copying `agent-skills`'s own root `AGENTS.md` / `CLAUDE.md`:** Configures your app as if it were a skills documentation repo (`[Existing Rule]` — `docs/getting-started.md`). *Fix:* Write a project-specific `AGENTS.md`.
2. **Pre-writing 20 speculative invariants before writing a single feature:** Creates bureaucracy for problems you don't have yet. *Fix:* Start with 2–3 universal guardrails; let `Codify` grow the rest from real review patterns.
3. **Skipping CI on Day 1 ("we'll add tests later"):** "Later" never arrives, and technical debt compounds immediately. *Fix:* Ship a 20-line CI workflow on Day 1.

### J. Decision Exercise
On Day 1 of a solo/2-person MVP, a teammate proposes creating 6 empty folders (`01-specs`, `02-rfcs`, `03-runbooks`, `04-postmortems`, `05-metrics`, `06-playbooks`) with placeholder templates inside each. Should you approve?

### K. Expert Walkthrough
**Decision:** **No — create directories lazily when the first real document exists.** Ship only `AGENTS.md`, `CLAUDE.md`, `.github/pull_request_template.md`, `ci.yml`, and the minimal `.engineering/` starter files (`INDEX.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `OWNERSHIP.md`, `invariants/registry.md`).
**Alternatives considered:** Scaffolding every possible enterprise folder upfront (creates empty-template noise that agents waste tokens reading).
**Tradeoff:** Zero upfront bloat; new folders appear organically when real needs arise.
**Verification:** Every file committed on Day 1 contains real, project-specific content — zero placeholder stubs.

---

## Scenario 20: Preparing an Existing Project for Release

### A. Situation
Your LMS launch is **2 weeks away**. The pre-release multi-persona audit (Scenario 15) produced **15 findings**:
- **1 Critical security bug** (IDOR on book PDF download — P0).
- **1 Urgent launch-required feature** (Student email verification banner + resend flow — P0).
- **6 Approved high/medium fixes** (RLS test gap, keyboard trap in checkout modal, LCP hero image optimization, SSE stream truncation, 2 API validation gaps — P1).
- **8 Non-critical improvements** (minor CSS polish, module refactors, nice-to-have admin filters — P2).

Stakeholders also keep dropping "quick extra ideas" in chat. You need a realistic 2-week release plan that ships safely on time without scope explosion.

### B. Learning Objectives
- Apply ruthless **release-scope triage**, **risk assessment**, and **explicit deferral**.
- Sequence a 2-week release Epic with dependencies, parallel agent tracks, regression testing, and a hard **feature freeze**.
- Execute a structured **go/no-go release readiness** gate (`shipping-and-launch`).

### C. Recommended Workflow
1. **Lock the Release Scope and defer non-critical items explicitly.**
   - *What to do:* Create one GitHub Milestone/Epic (`Release v1.0 — Launch Gate`). Put **only** the 1 Critical security bug + 1 urgent feature + 6 approved fixes (8 Issues total) in the milestone. Move all 8 P2 findings and every new stakeholder "quick idea" to Milestone `v1.1 Post-Launch` with clear justification.
   - *Why it matters:* Prevents late-stage scope creep from destabilizing the release candidate.
   - *Information needed:* Consolidated audit report (Scenario 15) + human triage approval.
   - *Output produced:* Frozen 8-Issue release milestone + documented deferrals.
   - *If skipped:* Adding "just 3 quick features" 4 days before launch breaks checkout and slips release by 3 weeks.
2. **Build a 2-week phased schedule with dependencies and parallel tracks.**
   - *What to do:*
     - **Days 1–3 (Risk Burn-Down):** Fix P0 Critical security IDOR first (`full` mode), plus P1 API validation & RLS test gaps (Track A — Backend/DB). Simultaneously build the P0 email verification banner UI contract + checkout keyboard-trap fix (Track B — Frontend).
     - **Days 4–7 (Urgent Feature + Remaining P1s):** Complete P0 email verification backend+UI (`full` mode), SSE truncation fix (`focused` mode), and LCP hero image optimization (`focused` mode).
     - **Day 8 (Hard Feature Freeze):** No new features or refactors allowed after Day 8.
     - **Days 9–11 (Regression, Staging Soak & Re-Audit):** Run full automated + browser E2E suite, re-run `security-auditor` and `accessibility-auditor` on fixed P0/P1 items, test rollback procedure.
     - **Days 12–14 (Release Candidate & Go/No-Go):** Run `shipping-and-launch` checklist, confirm observability/alerts/error tracking are live, execute launch.
   - *Why it matters:* Tackles the highest-risk items while there is still time to absorb surprises.
   - *Information needed:* Issue dependencies + team/agent capacity.
   - *Output produced:* Phased 2-week release plan with hard freeze date.
   - *If skipped:* The critical security bug gets fixed on Day 13 with zero regression time.
3. **Assign clear ownership and prevent agent conflicts.**
   - *What to do:* Assign disjoint file scopes across parallel branches (e.g., Claude Code owns Backend/RLS/API Track A; Antigravity owns SvelteKit UI/a11y/browser-proof Track B). Require every PR to pass CI + `Prove` on clean `HEAD`.
   - *Why it matters:* Parallel velocity without merge-conflict chaos.
   - *Information needed:* File-ownership table per Issue.
   - *Output produced:* Clean, small, independently reversible PRs.
   - *If skipped:* Broken merges right before freeze.
4. **Run the Release Readiness Go/No-Go Gate (`shipping-and-launch`).**
   - *What to do:* Verify: zero open P0s, all 8 milestone Issues closed with evidence, rollback plan tested, database migrations verified on staging clone, monitoring/alerts active (`observability-and-instrumentation`), and human release owner signs off.
   - *Why it matters:* Turns launch from a prayer into an evidence-backed decision.
   - *Information needed:* Staging verification output + persona re-audit sign-off.
   - *Output produced:* Go/No-Go Release Readiness Report.
   - *If skipped:* Silent production outages with no rollback path.

### D. Skills and Personas
- **`planning-and-task-breakdown`** *(Essential)* — Builds the 2-week phased schedule and dependency graph.
- **`shipping-and-launch`** *(Essential)* — Drives release readiness checklist, rollback verification, and go/no-go gate.
- **`observability-and-instrumentation`** *(Essential)* — Confirms error tracking, structured logs, and alerts work *before* launch.
- **`anti-slop-engineering`** *(Essential — `full` mode for P0 security & urgent feature; `focused` mode for isolated P1 fixes)* — Enforces proportional, zero-noise proof on every release PR (full `Argue`/`Prove`/human-owned `Debate` on P0s; compact 3-part `Intent` + `Evidence` PR summaries without `CHG-*`/`DEC-*` boilerplate on small P1 bugfixes; `.engineering/` notes committed only if the repo opted in via `onboarding`).
- **`security-auditor`**, **`test-engineer`**, **`code-reviewer`** *(Essential personas for final `/ship-check` release gate)*; **`accessibility-auditor`**, **`web-performance-auditor`** *(Targeted re-verification of fixed a11y/LCP items)*.
- **Unnecessary:** `code-simplification` on unrelated modules (never run speculative refactors right before launch).

### E. Repository and GitHub Artifacts
- **GitHub Milestones:** `v1.0 Launch Gate` (8 Issues only) vs. `v1.1 Post-Launch` (8 deferred P2s).
- **2-Week Dependency & Track Map:**
```mermaid
flowchart LR
  D1["Days 1–3: P0 Security IDOR + API/RLS Fixes (Track A)"] --> D8["Day 8: Hard Feature Freeze"]
  D2["Days 1–4: Checkout A11y + Hero LCP (Track B)"] --> D8
  D3["Days 2–7: P0 Email Verification Feature (Track A→B)"] --> D8
  D4["Days 5–7: SSE Stream Bugfix (Track A)"] --> D8
  D8 --> D9["Days 9–11: Full Regression + Persona Re-Audit"]
  D9 --> D12["Days 12–14: Go/No-Go Gate + Launch"]
```

### F. Agent Responsibilities
- **Universal:** Reject any unapproved scope additions during the 2-week window (log them to `v1.1` instead); require green CI + evidence on every release PR.
- **Claude Code:** Run `/ship-check` fan-out (`code-reviewer` + `security-auditor` + `test-engineer`) on the release candidate.
- **Antigravity:** Run `browser-testing-with-devtools` across critical user journeys on staging + explicit persona re-audits, then compile the Go/No-Go report.

### G. Mode Selection
- **P0 Security Bug + P0 Urgent Feature:** **`full` mode** (fresh-context `doubt-driven-development` `Argue`, clean-`HEAD` `Prove`, and named **human** owner sign-off — never agent self-approval — on any `Accepted Risk` or trade-off).
- **Isolated P1 Fixes (LCP image, checkout focus trap, SSE bug):** **`focused` mode** (skips committing `changes/CHG-*.md` boilerplate and standalone `DEC-*` files; checks invariants, proves behavior on `HEAD`, and emits a compact 3-part PR summary with `Intent`, `Evidence`, and `Decisions/Risks` only if any exist).
- **Deferred P2 Refactors:** **Postponed** to `v1.1`.

### H. Expected Deliverables
- Frozen `v1.0` GitHub Milestone with 8 closed, verified Issues and 8 explicitly deferred `v1.1` Issues.
- Tested rollback plan, live staging observability, and signed-off Go/No-Go Release Readiness Report.

### I. Common Mistakes
1. **Squeezing in "one quick refactor" on Day 10:** Breaks unrelated features right after feature freeze. *Fix:* Enforce Day 8 feature freeze strictly; defer all non-blockers to `v1.1`.
2. **Leaving the Critical security bug until Week 2:** If it requires a schema/RLS change, you run out of soak time. *Fix:* Burn down P0 security risks on Days 1–3.
3. **Launching without testing rollback or monitoring:** When an incident hits 10 minutes post-launch, the team is blind. *Fix:* Verify alerts and rollback on staging during Days 9–11.

### J. Decision Exercise
On Day 10 (two days after feature freeze), a stakeholder asks to add a "Dark Mode toggle" to the student dashboard, saying *"It's just Tailwind CSS, an AI agent can do it in 20 minutes."* What do you do?

### K. Expert Walkthrough
**Decision:** **Defer to `v1.1 Post-Launch` (log a GitHub Issue immediately so the idea isn't lost).** Even a "20-minute CSS change" invalidates visual/contrast WCAG 2.2 AA verification across every screen and risks broken dark-mode readability on launch day.
**Alternatives considered:** Sneaking it in after freeze (violates release discipline and invalidates Days 9–10 QA sign-off).
**Tradeoff:** Launch ships without Dark Mode, but ships on time with verified accessibility and zero last-minute regressions.
**Verification:** Stakeholder sees the logged `v1.1` Issue; `v1.0` milestone remains frozen at 8 items.

---
# PART IV — MASTER REFERENCE SECTIONS

---

## A. Master Workflow Decision Tree

Use this table to route any incoming request to the right initial action, skills, personas, artifacts, and Anti-Slop mode without guessing:

| Situation | Initial Action | Relevant Skills | Relevant Personas | Required Artifacts | Recommended Mode |
|---|---|---|---|---|---|
| **New idea** (vague) | Interview human to clarify constraints & scope | `interview-me`, `idea-refine`, `spec-driven-development` | None (optional `security-auditor` on finished spec) | Approved spec (`docs/specs/*.md`), `GLOSSARY.md` updates | Pre-build Define |
| **New feature** (approved spec) | Break into vertical slices + freeze interfaces | `planning-and-task-breakdown`, `incremental-implementation`, `test-driven-development`, `anti-slop-engineering` | `code-reviewer`, `test-engineer` (+ `security-auditor` if auth/data) | Epic/Issues, `CHG-*`/`DEC-*` (if opted in), tests, 7-section PR | **`full`** |
| **Bug** | Gather logs/evidence & build failing repro test | `debugging-and-error-recovery`, `observability-and-instrumentation`, `test-driven-development`, `anti-slop-engineering` | Optional `test-engineer` | Failing→passing regression test, compact 3-part PR proof (no `CHG-*` boilerplate) | **`focused`** |
| **Repository onboarding** | Read-only manifest, entry-point & baseline discovery | `context-engineering`, `anti-slop-engineering` | None | Onboarding report, proposed opt-in `.engineering/` foundations | **`onboarding`** |
| **Project-wide assessment** | Pin commit SHA; gather static/runtime metrics read-only | `code-review-and-quality`, `security-and-hardening`, `performance-optimization`, `accessibility-engineering` | Parallel fan-out: `code-reviewer`, `security-auditor`, `test-engineer` (+ `web-performance-auditor`, `accessibility-auditor`) | Pinned-SHA assessment report + prioritized roadmap (zero code edits) | **`Assessment`** |
| **Architecture improvement** | Map coupling & draft ADR comparing options | `documentation-and-adrs`, `api-and-interface-design`, `doubt-driven-development` | Optional `code-reviewer` | Coupling map, draft `DEC-*` (`human-review-required`), incremental Epic | **`Assessment`** → **`full`** after approval |
| **Refactoring** | Pin existing behavior with characterization tests first | `test-driven-development`, `code-simplification`, `doubt-driven-development`, `anti-slop-engineering` | `code-reviewer`, optional `test-engineer` | PR #1 characterization tests; PR #2 pure behavior-preserving refactor | **`full`** (high-stakes/multi-file) or **`focused`** (isolated) |
| **Database change** (Schema / RLS) | Design constraints + RLS + positive/negative local tests | `spec-driven-development`, `security-and-hardening`, `test-driven-development`, `anti-slop-engineering` | `security-auditor` (essential), `test-engineer` | Versioned migration SQL, RLS tests, `CHG-*` (if opted in), human approval before prod | **`full`** |
| **API change** (Shared contract) | Audit all web/mobile consumers; design Expand-and-Contract | `api-and-interface-design`, `deprecation-and-migration`, `test-driven-development`, `anti-slop-engineering` (+ `capacitor-mobile`) | `code-reviewer` | Dual-version contract schema/tests, `DEC-*`, sunset Issue | **`full`** |
| **Security audit** | Pin SHA; inspect auth, RLS, secrets, input validation read-only | `security-and-hardening` | `security-auditor` | Cited vulnerability report (`file:line`), zero auto-edits | **`Assessment`** |
| **Performance audit** | Pin SHA/URL; measure CWV (LCP/INP/CLS), queries, bundles | `performance-optimization`, `browser-testing-with-devtools` | `web-performance-auditor` | Measured metrics & bottleneck report, zero auto-edits | **`Assessment`** |
| **Accessibility audit** | Pin SHA/URL; test keyboard, focus, ARIA, contrast (WCAG 2.2 AA) | `accessibility-engineering`, `browser-testing-with-devtools` | `accessibility-auditor` | WCAG violation report + DOM/URL citations, zero auto-edits | **`Assessment`** |
| **Documentation update** | Verify claims against code/Git; preserve superseded ADRs | `documentation-and-adrs`, `doubt-driven-development`, `anti-slop-engineering` | None | Updated docs + in-place `superseded` ADR lineage if needed | **`focused`** |
| **Release preparation** | Freeze scope, burn down P0s, run regression & go/no-go gate | `planning-and-task-breakdown`, `shipping-and-launch`, `observability-and-instrumentation`, `anti-slop-engineering` | Parallel `/ship-check` fan-out (`code-reviewer`, `security-auditor`, `test-engineer`) + targeted a11y/perf re-checks | Frozen milestone, deferred `v1.1` Issues, tested rollback, Go/No-Go report | **`full`** (P0s) / **`focused`** (P1s) |

---

## B. Skills and Personas Reference

### Existing Skills (All 28 Preserved by Exact Name)

| # | Exact Skill Name | Purpose | When to Use | Workflow Stage | Related Scenarios |
|---|---|---|---|---|---|
| 1 | `interview-me` | Structured requirements questioning to eliminate ambiguity | Starting from a vague idea or underspecified request | Define | 6 |
| 2 | `idea-refine` | Stress-tests scope, edge cases, and V1 vs. V2 boundaries | Shaping a rough concept before formal spec writing | Define | 6 |
| 3 | `spec-driven-development` | Produces testable specs with functional/non-functional reqs & AC | Before planning or coding any non-trivial feature | Define | 6, 9, 12, 17 |
| 4 | `constraint-driven-development` | Defines and enforces hard project-wide quality/safety floors | Establishing non-negotiable engineering guardrails | Define / Codify | 6, 16 |
| 5 | `context-engineering` | Structures progressive context loading and compact handoffs | Onboarding, large repos, multi-tool handoffs | Discover / All | 1, 3, 5, 19 |
| 6 | `planning-and-task-breakdown` | Slices specs into Epics, Issues, dependency graphs, ~100-line PRs | Converting approved specs or audits into execution plans | Plan | 7, 12, 17, 20 |
| 7 | `api-and-interface-design` | Designs clean module/HTTP contracts, validation, & compatibility | Defining module boundaries or evolving shared APIs | Plan / Build | 7, 8, 10, 12 |
| 8 | `documentation-and-adrs` | Writes durable docs and supersedes ADRs without losing history | Recording architectural trade-offs or resolving doc drift | All | 3, 4, 8, 13, 18, 19 |
| 9 | `incremental-implementation` | Executes small, verified vertical slices with clean commits | Building features step by step without mega-PRs | Build | 12, 17 |
| 10 | `source-driven-development` | Verifies libraries, APIs, and licenses against official primary docs | Evaluating dependencies or using fast-moving SDKs | Research / Build | 7, 13 |
| 11 | `frontend-ui-engineering` | Builds maintainable, responsive UI following repo stack conventions | Implementing SvelteKit 5 / Tailwind v4 components & flows | Build | 7, 12, 17 |
| 12 | `capacitor-mobile` | Guides Capacitor mobile WebView, `adapter-static`, safe areas, `isNativePlatform()` guards, & release checks | Adapting web features or APIs for Capacitor iOS/Android | Build / Verify | 10, 12, 18 |
| 13 | `doubt-driven-development` | Challenges assumptions in unfamiliar, contradictory, or high-stakes code | Conflicting docs/ADRs, legacy refactoring, risky changes | All | 4, 8, 14, 18 |
| 14 | `test-driven-development` | Red-green-refactor workflow, regression tests, characterization tests | Features, bugfixes, RLS policies, contracts, refactors | Build / Verify | 7, 9, 10, 11, 12, 14, 17 |
| 15 | `browser-testing-with-devtools` | Captures live screenshots, DOM snapshots, console & network proof | Verifying UI/layout/client changes and CWV/a11y checks | Verify | 7, 12, 15, 17, 20 |
| 16 | `debugging-and-error-recovery` | Hypothesis-driven root cause analysis & deterministic reproduction | Intermittent bugs, unexpected failures, production incidents | Verify | 11 |
| 17 | `anti-slop-engineering` | Proportional Anti-Slop accountability lifecycle (`full`, `focused`, `onboarding`; opt-in `.engineering/`) | Planning, challenging, verifying, onboarding, or opening PRs | All / Ship | 1, 3–5, 8–14, 16–20 |
| 18 | `code-review-and-quality` | Five-axis review rubric and objective severity classification | Pre-merge reviews and project-wide quality assessments | Review | 2, 15 |
| 19 | `code-simplification` | Reduces complexity and nesting without changing behavior | Refactoring large modules after characterization tests pass | Review / Build | 14 |
| 20 | `security-and-hardening` | Authz/RLS enforcement, input validation, secret hygiene, OWASP | Schema/RLS work, auth features, security audits & invariants | Build / Review | 2, 9, 12, 15, 16, 17 |
| 21 | `performance-optimization` | Profiles and fixes CWV, query latency, and bundle bottlenecks | Performance audits and targeted latency/LCP fixes | Review / Build | 2, 15, 20 |
| 22 | `accessibility-engineering` | Audits and remediates WCAG 2.2 AA keyboard, ARIA, and contrast issues | UI development, a11y audits, and pre-release fixes | Build / Review | 2, 7, 12, 15, 20 |
| 23 | `git-workflow-and-versioning` | Atomic commits, clean branching, PR sizing, and secret scanning | Every branch, multi-agent coordination, and repo setup | Ship / All | 5, 19 |
| 24 | `ci-cd-and-automation` | Builds automated test, lint, invariant, and build pipelines | New repo setup and promoting Shadow→Active CI gates | Ship / Ops | 16, 19 |
| 25 | `observability-and-instrumentation` | Adds structured logs, traces, metrics, and launch alerts | Blind intermittent bugs and pre-launch release readiness | Verify / Ship | 11, 20 |
| 26 | `shipping-and-launch` | Release readiness checklists, rollback plans, and go/no-go gates | Preparing and executing production launches | Ship | 20 |
| 27 | `deprecation-and-migration` | Manages phased rollouts, deprecation windows, and safe removal | Removing legacy API fields, schemas, or old dependencies | Ship / Evolve | 10 |
| 28 | `using-agent-skills` | Meta-router mapping task intents to skills (use only if host lacks auto-routing) | Harnesses without native skill frontmatter discovery | Meta | 1 |

### Existing Personas (All 5 Preserved by Exact Name)

| Exact Persona Name | Role & Responsibility | What It Reviews | Expected Output | When to Use |
|---|---|---|---|---|
| `code-reviewer` | Senior Staff Engineer — five-axis maintainability & correctness | Architecture fit, clarity, edge cases, complexity, standards | Severity-labeled findings with `file:line` | Pre-merge PRs, assessments, `/ship-check` (Scenarios 2, 5, 8, 10, 12, 14, 15, 17, 20) |
| `security-auditor` | Security Engineer — vulnerability & auth boundary detection | RLS policies, authz, secrets, injection, OWASP Top 10 | Exploitable risks + exact code/SQL citations | Schema/RLS, auth features, audits, invariants (Scenarios 2, 9, 12, 13, 15, 16, 17, 18, 20) |
| `test-engineer` | QA Engineer — test strategy & Prove-It coverage rigor | Missing negative/edge tests, flaky mocks, assertion quality | Coverage gap map + concrete missing tests | Assessments, high-risk features, `/ship-check` (Scenarios 2, 9, 12, 14, 15, 17, 20) |
| `web-performance-auditor` | Web Performance Engineer — Core Web Vitals & loading efficiency | LCP, INP, CLS, bundles, render-blocking assets, waterfalls | Measured CWV metrics + prioritized bottlenecks | Pre-release audits & slow-page triage (Scenarios 2, 15, 20) |
| `accessibility-auditor` | Accessibility Engineer — WCAG 2.2 AA conformance | Keyboard traps, focus order, ARIA semantics, contrast | Specific WCAG violations + DOM/URL citations | UI audits & pre-release launch gates (Scenarios 2, 15, 20) |

---

## C. Repository Knowledge Architecture

### Single Source of Truth Matrix

| Knowledge Category | Authoritative Home | Owned By | Agent Access Pattern |
|---|---|---|---|
| **Agent Instructions** | `AGENTS.md` (+ thin `CLAUDE.md` pointer) | Engineering Lead | Auto-loaded on session start |
| **Persistent Project Knowledge** (Architecture, Glossary, Coding Standards, Ownership) | `.engineering/INDEX.md`, `ARCHITECTURE.md`, `GLOSSARY.md` (or root), `CODING_STANDARDS.md` (or root), `OWNERSHIP.md` | Engineering Owners | Progressive retrieval via `INDEX.md` (never bulk-loaded) |
| **Specifications** (Feature requirements & AC) | `docs/specs/<feature>.md` | Product + Eng Lead | Loaded per active Epic/Feature |
| **Historical Decisions (ADRs)** | `.engineering/decisions/DEC-*.md` (or existing `docs/adr/`) | Decision Owner | Retrieved by domain/link; superseded in place (never deleted) |
| **Engineering Invariants** | `.engineering/invariants/registry.md` + CI scripts | Named Rule Owners | Checked on every PR (`Codify` & `Prove`) |
| **Task State** (Open / In Progress / Blocked / Done) | **GitHub Issues & Milestones** | Issue Assignee | Queried via `gh issue` (never duplicated in Markdown) |
| **Current Task Context & Evidence** | `.engineering/changes/CHG-*.md` + PR Body + CI logs | PR Author | Updated incrementally; pinned to `HEAD` SHA |

### Suggested Clean Repository Structure (Adapt if Existing Layout Works)

```text
repo-root/
├── AGENTS.md                        # Tool-neutral instructions + Context Loading Protocol
├── CLAUDE.md                        # Thin pointer to AGENTS.md + Claude-specific notes
├── .github/
│   ├── pull_request_template.md     # 7-section Anti-Slop PR template
│   └── workflows/ci.yml             # Deterministic CI checks
├── docs/
│   └── specs/                       # Approved feature specifications
└── .engineering/                    # Plain Markdown (optional Obsidian viewer; zero lock-in)
    ├── .gitignore                   # Ignores .obsidian/workspace*, .artifacts/
    ├── INDEX.md                     # Navigation map (never lists every CHG-*)
    ├── ARCHITECTURE.md              # Evergreen system boundaries
    ├── GLOSSARY.md                  # Canonical domain language (or link root GLOSSARY.md)
    ├── CODING_STANDARDS.md          # Idiomatic conventions (or link root CODING_STANDARDS.md)
    ├── OWNERSHIP.md                 # Human owners for domains, invariants, & risks
    ├── decisions/                   # DEC-NNN-<slug>.md (superseded in place)
    ├── invariants/                  # registry.md + optional INV-NNN-<slug>.md
    └── changes/                     # CHG-YYYYMMDD-<slug>.md (Intent+AC+Argue+Evidence)
```

> **Opt-In Vault & Obsidian Principle:** Commit `.engineering/` notes **only** in repositories that explicitly opted into `.engineering/` via `onboarding` mode; in un-onboarded or external OSS repositories, keep working checks in scratch and output a clean, self-contained PR body without unsolicited files or broken links. Every committed `.engineering/` file is plain, human-readable Markdown with standard YAML frontmatter: humans *may* open `.engineering/` in Obsidian for graph visualization and backlinks, but **neither agents nor GitHub depend on Obsidian or any Obsidian plugin**. Inside `.engineering/`, `[[wikilinks]]` power graph navigation; inside GitHub PR bodies, convert them to standard relative Markdown links.

---

## D. Anti-Slop Quick Reference

### The Five Core Concepts (Keep Strictly Separate)

| Concept | Question Answered | Where It Lives |
|---|---|---|
| **Intent** | *Why* does this change exist? | `CHG-*.md` §1 (immutable original goal + logged shifts) |
| **Acceptance Criteria** | *How* must this change behave? | `CHG-*.md` §2 (testable Given/When/Then `AC-*`) |
| **Invariant** | *What* engineering rule must always hold? | `invariants/registry.md` (`Proposed → Shadow → Active → Deprecated`) |
| **Decision** | *Why* did we choose X over Y? | `decisions/DEC-*.md` (`settled`, `human-review-required`, `reopened`, `follow-up-required`, `superseded`) |
| **Evidence** | *How* do we prove it works on `HEAD`? | `CHG-*.md` §5 + PR §5 (test output, screenshots/DOM snapshots, API probes) |

### The 7-Step Lifecycle & Mode Matrix

```mermaid
flowchart LR
  S0["Step 0: Discover (Stack + INDEX.md + GLOSSARY + DEC/INV)"] --> S1["Step 1: Capture (CHG-* Intent & AC)"]
  S1 --> S2["Step 2: Argue (Author vs. Challenger)"]
  S2 --> S3["Step 3: Codify (Check/Propose INV-*)"]
  S3 --> S4["Step 4: Prove (Real Evidence on Clean HEAD)"]
  S4 --> S5["Step 5: Debate (DEC-* Human Sign-Off)"]
  S5 --> S6["Step 6: Own & PR (OWNERSHIP + 7-Section PR)"]
```

| `anti-slop-engineering` Mode | When to Use | Proportional Scope & Zero-Noise Rules |
|---|---|---|
| **`full`** | New features, architecture, DB/RLS, auth/security, multi-file PRs | All 7 steps (`Discover → Own & PR`). Uses `doubt-driven-development` fresh-context `Argue` challenge (or, if subagents aren't available and the user can't be reached, explicitly flags a degraded single-agent self-check). Requires a named **human** owner (never agent self-approval) for any `Accepted Risk` or architectural/product trade-off. Commits `CHG-*` + `DEC-*` + `OWNERSHIP` in opted-in `.engineering/` repos (or keeps working notes in scratch + outputs a self-contained 7-section PR body in un-onboarded/OSS repos). |
| **`focused`** | Small bugfixes, isolated tweaks, doc cleanups | Skips committing `changes/CHG-*.md` boilerplate and standalone `DEC-*` files — checks invariants, proves behavior on clean `HEAD` (**never skip `Prove`**), and emits a compact 3-part PR summary (`Intent`, `Evidence`, and `Decisions/Risks` only if any exist, omitting empty sections). |
| **`onboarding`** | Explicit first-time opt-in adoption in an existing or new repo | Read-only codebase & review-comment inspection → proposes opt-in `.engineering/` vault + `Proposed` invariants + named human `OWNERSHIP.md` for explicit human approval (never auto-activates invariants; never commits unsolicited `.engineering/` files without opt-in). |

**Merge Danger picks the mode** (`[Existing Rule]` — `skills/anti-slop-engineering/SKILL.md`): every PR states its **door** (two-way = cheap to revert; one-way = destructive migration, data deletion, public contract removal, published release) and its **blast radius** (one word: `isolated`, `module`, `cross-service`, `all-users`, `consumers`). A one-way door, or a blast radius beyond the changed module, always uses `full` mode with a human merge decision, regardless of line count.

### Compact Worked Example (Student Quota Guard)
- **Step 0 (Discover):** Reads `INDEX.md`, `GLOSSARY.md` (*Student*, *Question Quota*), `INV-007` (server authz).
- **Step 1 (Capture):** `CHG-20261207-ai-quota.md` — Intent: cap AI spend at 30 questions/student/day; `AC-1`: 30th succeeds (`200`), 31st returns `429` with `Retry-After`.
- **Step 2 (Argue):** Challenger catches race condition on concurrent requests → Author switches from read-then-increment to atomic Postgres `INSERT ... ON CONFLICT DO UPDATE` (`Outcome: Fixed`).
- **Step 3 (Codify):** Verifies `INV-007` (`PASS`); no new invariant needed.
- **Step 4 (Prove):** Clean `HEAD` `9a2c4f1` → Vitest concurrent-request integration test (`30× 200, 1× 429` — **PASS**), `pnpm check` (**PASS**).
- **Step 5 (Debate):** Logs `DEC-022-atomic-postgres-quota` (`status: settled`, `approval: human-approved`).
- **Step 6 (Own & PR):** Links `@backend-lead` in `OWNERSHIP.md`, opens 7-section PR with clickable relative links and SHA `9a2c4f1`.

---

## E. Agent Coordination Reference (Claude Code + Antigravity)

### Universal Rules (Apply to Both Tools)
1. **Single Shared Knowledge Layer:** Store specs, ADRs, invariants, `GLOSSARY.md`, and `CODING_STANDARDS.md` in tool-neutral Markdown; keep `CLAUDE.md` and `AGENTS.md` as thin pointers.
2. **Progressive Context Loading:** Always read `INDEX.md` → `GLOSSARY.md` → `CODING_STANDARDS.md` → affected `DEC-*`/`INV-*` rather than bulk-loading the repo.
3. **Sequential vs. Parallel:** Run **sequentially** until interfaces/schemas are frozen; run **in parallel** only on disjoint file paths using separate Git branches or worktrees.
4. **Handoff Packet:** Every tool switch requires a pushed commit SHA, frozen contract paths, completed vs. remaining `AC-*`, and exact verification commands posted on the GitHub Issue or `CHG-*`.
5. **Tool-Blind Review:** Every PR passes the exact same CI, invariant checks, and persona/human review regardless of whether Claude Code or Antigravity authored it.

### Tool-Specific Configuration Boundaries (Do Not Conflate)

| Capability | Claude Code | Google Antigravity (`agy`) |
|---|---|---|
| **Primary repo rule file** | `CLAUDE.md` | `AGENTS.md` |
| **Plugin / skill installation** | Plugin system auto-discovers `skills/` & `agents/` | `agy plugin install` → `~/.gemini/config/plugins/agent-skills/` |
| **Workflow invocation** | `.claude/commands/*.md` (`/spec`, `/plan`, `/build`, `/review`, `/ship-check`) | Direct `/agent-skills:<skill-name>` (avoid legacy `commands/*.toml` in affected `agy` 1.1.x) |
| **Multi-agent / Personas** | `Agent` tool (`subagent_type`) or experimental Agent Teams (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`); plugin agents ignore `hooks`/`mcpServers`/`permissionMode` frontmatter | `/agents` personas + `invoke_subagent` (`research`, `self`); invoke personas explicitly for multi-persona audits |

---

## F. Glossary (26 Essential Engineering Terms)

1. **Repository:** A version-controlled Git project containing source code, tests, configuration, and Markdown engineering knowledge.
2. **Module:** A cohesive unit of code encapsulating a single domain responsibility behind a narrow public interface (e.g., `src/lib/modules/enrollment/index.ts`).
3. **Architecture:** The high-level structural boundaries, dependency directions, and runtime interactions that are costly to change later.
4. **Specification:** An approved, testable description of *what* a feature must do (Intent, Functional/Non-Functional Requirements, Out of Scope, Acceptance Criteria).
5. **Epic:** A high-level body of work grouping multiple related Features/Issues toward one product outcome (e.g., *Student Book AI Assistant V1*).
6. **Issue:** A single tracked unit of work in GitHub Issues with clear scope, dependencies, and Acceptance Criteria; the single source of truth for task status.
7. **Task:** A concrete, actionable implementation step inside an Issue (e.g., "Add partial unique index on `subscriptions`").
8. **Sub-issue:** A child GitHub Issue decomposed from a larger parent Issue so each PR stays small and reviewable.
9. **Acceptance Criteria:** Individually testable behavioral conditions (often Given/When/Then) that prove an Issue or feature works as intended.
10. **Dependency:** An ordering constraint where Issue B cannot safely complete or merge until Issue A (e.g., a schema or frozen API contract) lands first.
11. **Invariant:** A permanent, non-negotiable engineering rule that must hold across the codebase (`Proposed → Shadow → Active`), ideally enforced deterministically.
12. **ADR (Architecture Decision Record):** A durable Markdown record (`DEC-*` / `ADR-*`) capturing context, alternatives considered, chosen option, and trade-offs; superseded in place rather than deleted.
13. **Pull Request (PR):** A proposed set of Git commits reviewed against Intent, Acceptance Criteria, Decisions, Invariants, and Evidence before merging into `main`.
14. **Regression Test:** An automated test written to reproduce a fixed bug so the same defect can never silently return.
15. **Root Cause:** The underlying mechanism that produces a failure (e.g., split multi-byte SSE framing), as opposed to its visible symptom (truncated UI text).
16. **Evidence:** Concrete, reproducible proof captured on clean `HEAD` (test outputs, API probes, DOM snapshots, screenshots) backing every `PASS`/`FAIL` claim.
17. **Technical Debt:** Shortcuts or outdated structures that slow future changes or increase defect risk; managed via prioritized roadmaps rather than random rewrites.
18. **Context Engineering:** Deliberately curating, structuring, and progressively loading only the exact information an AI agent needs for the current task.
19. **Coupling:** The degree to which one module depends on the internal details of another; lower coupling makes changes safer and easier to isolate.
20. **Cohesion:** The degree to which elements inside a single module belong together around one clear responsibility; higher cohesion improves readability and ownership.
21. **Backward Compatibility:** Evolving an API or schema so existing deployed clients (like older Capacitor mobile binaries) continue working without breaking.
22. **Row Level Security (RLS):** PostgreSQL database-level policies that filter or block row access per authenticated user/role, preventing unauthorized access even if frontend checks are bypassed.
23. **Vertical Slice:** A thin, end-to-end increment touching only the minimal layers needed to deliver and verify one concrete user behavior.
24. **Characterization Test:** A test that locks down what legacy code *currently does* (including quirks) before refactoring so unintended behavior changes are caught immediately.
25. **Contract Test:** An automated test verifying that a producer (Node.js API) and consumer (SvelteKit web / Capacitor mobile) agree on exact request/response schemas and status codes.
26. **Observability:** The ability to understand internal system behavior from external outputs — structured logs, metrics, and traces — so intermittent bugs can be diagnosed with evidence.

---
# PART V — FINAL ASSESSMENT

> **Instructions:** Attempt all **20 questions** before checking the Answer Key below. Each question is worth **5 points** (100 points total). Read multi-select prompts carefully.

---

## Questions (1–20)

### Question 1 *(Single Choice — Onboarding)*
You join an unfamiliar SvelteKit + Supabase repository and notice a 1-line typo in `src/routes/signup/+page.server.ts` while reading files during onboarding. What is the best action?
- **A)** Fix and commit the typo immediately inside the onboarding session to save time.
- **B)** Finish the read-only onboarding baseline first, record the bug, then fix it on a clean branch in `focused` mode.
- **C)** Rewrite the entire signup route using `full` mode before writing the onboarding report.
- **D)** Run all five audit personas on the signup route before reading `package.json` or `AGENTS.md`.

### Question 2 *(True / False — Assessment Boundaries)*
**True or False:** During a project-wide architectural and security assessment (`Assessment` mode), an AI agent should automatically fix any Critical security bugs it finds so they do not linger in the repository.

### Question 3 *(Single Choice — Source of Truth)*
Your team migrates from a heavy Obsidian workflow to repository Markdown + GitHub Issues. Where should live task status (`Open`, `In Progress`, `Blocked`, `Done`) live?
- **A)** Inside `.engineering/ARCHITECTURE.md` checkboxes so AI agents do not need the GitHub CLI.
- **B)** Duplicated in both GitHub Issues and a `TASKS.md` file synced manually on every PR.
- **C)** Exclusively in GitHub Issues, while Markdown stores durable specs, ADRs, invariants, and evidence.
- **D)** Inside `.obsidian/workspace.json` so Obsidian's graph view stays updated automatically.

### Question 4 *(Scenario-Based Single Choice — Conflicting Docs)*
`docs/architecture.md` says *"All uploaded PDFs are virus-scanned before storage,"* backed by `DEC-005`, but the current upload route has no virus scan. What should the agent do?
- **A)** Delete `DEC-005` because the code is always the source of truth.
- **B)** Mark `DEC-005` as `superseded` immediately and remove the virus-scan sentence from `docs/architecture.md`.
- **C)** Stop, check infrastructure/edge configs for external scanning, and escalate to the human owner as a potential security regression.
- **D)** Install ClamAV into `package.json` and commit a virus scanner without asking.

### Question 5 *(Multiple Choice — Select ALL that apply — Multi-Tool Coordination)*
Which practices prevent conflicts when using both **Claude Code** and **Google Antigravity** on the same repository? *(Select ALL that apply)*
- **A)** Keep shared specs, ADRs, invariants, and `GLOSSARY.md` in tool-neutral Markdown with thin `CLAUDE.md` / `AGENTS.md` pointers.
- **B)** Run both agents simultaneously in the exact same local working directory on overlapping files.
- **C)** Freeze shared TypeScript/API contracts first, then run parallel work on separate Git branches with disjoint file ownership.
- **D)** Pass structured handoffs containing commit SHA, frozen contract paths, and remaining Acceptance Criteria via GitHub Issues or `CHG-*`.

### Question 6 *(Workflow Selection — Single Choice)*
A stakeholder says: *"I want students to ask questions about their textbooks and get helpful AI answers."* Which skill sequence should run **first**?
- **A)** `incremental-implementation` → `frontend-ui-engineering` → `shipping-and-launch`
- **B)** `interview-me` → `idea-refine` → `spec-driven-development`
- **C)** `code-simplification` → `code-review-and-quality` → `deprecation-and-migration`
- **D)** `debugging-and-error-recovery` → `observability-and-instrumentation` → `test-driven-development`

### Question 7 *(Single Choice — PR Sizing & Planning)*
Why does the Playbook recommend ~100-line PR slices as a planning heuristic rather than a rigid law?
- **A)** Because GitHub rejects pull requests larger than 100 lines.
- **B)** Because every PR must remain small enough for meaningful human review while still compiling, passing tests, and representing a coherent vertical slice.
- **C)** Because AI agents cannot generate more than 100 lines of code in a single turn.
- **D)** Because horizontal slices (all DB, then all API, then all UI) always fit in exactly 100 lines.

### Question 8 *(True / False — Architecture)*
**True or False:** When a monolith develops high coupling and scattered business logic, migrating immediately to microservices is the fastest and safest way to restore clean module boundaries.

### Question 9 *(Single Choice — Database & RLS)*
In a Supabase PostgreSQL student subscription system, why is checking `if (!user.isSubscribed) goto('/pay')` in SvelteKit insufficient for authorization?
- **A)** Because SvelteKit 5 runes do not support `if` statements in `+page.svelte`.
- **B)** Because clients hold the public Supabase anon key and their JWT, allowing anyone to bypass frontend navigation and query or mutate PostgREST directly unless RLS and server-side checks enforce access.
- **C)** Because PostgreSQL cannot store boolean flags on subscription rows.
- **D)** Because Tailwind CSS v4 strips client-side route guards during production builds.

### Question 10 *(Scenario-Based Single Choice — Shared API Contract)*
Your Node.js backend serves both a SvelteKit web app and a Capacitor mobile app installed on student phones. You need to rename `coverUrl` to `coverImageUrl` in `GET /api/books/:id`. What is the safest strategy?
- **A)** Rename `coverUrl` to `coverImageUrl` in one PR and ask mobile users in Slack to update.
- **B)** Use Expand-and-Contract: add `coverImageUrl` while keeping `coverUrl` populated with dual-version contract tests, migrate web + mobile, then remove `coverUrl` in a later PR once legacy traffic drops.
- **C)** Return `null` for `coverUrl` immediately so mobile users notice the deprecation.
- **D)** Duplicate the entire backend server on a second port without updating any contract tests.

### Question 11 *(Mistake Identification — Single Choice)*
An AI assistant intermittently truncates answers. Without checking server logs or reproducing the bug, an agent doubles `max_tokens` from `512` to `1024`, runs zero new tests, and opens a PR claiming *"Fixed truncation."* Which mistake was committed?
- **A)** Using `focused` mode instead of `onboarding` mode.
- **B)** Patching an unproven symptom without root cause analysis, observability evidence, or a failing-then-passing regression test.
- **C)** Failing to rewrite the streaming backend as a separate microservice.
- **D)** Updating `GLOSSARY.md` before checking `package.json`.

### Question 12 *(Multiple Choice — Select TWO — Library Evaluation)*
When evaluating three scanned-PDF OCR libraries using `source-driven-development`, which **TWO** practices are essential? *(Select TWO)*
- **A)** Pick the candidate with the highest GitHub star count to minimize research time.
- **B)** Verify current APIs, language support, and licenses (e.g., MIT vs. AGPL) directly against official primary documentation.
- **C)** Run a bounded, throwaway Proof of Concept on representative real scanned textbook pages and record trade-offs in an ADR.
- **D)** Commit all three experimental PoC libraries directly into `src/` so users can switch between them in production.

### Question 13 *(Single Choice — Safe Refactoring)*
You must refactor an untested 1,000-line `course-access.ts` module without changing behavior. While reading it, you also spot a subtle timezone bug. What is the correct sequence?
- **A)** Fix the timezone bug and rewrite the 1,000-line module together in one PR to save review cycles.
- **B)** Write and merge characterization tests pinning current behavior first, perform the pure behavior-preserving refactor in PR #2 with unmodified tests passing, and track the timezone bug in a separate Issue/PR.
- **C)** Delete the weird branches first, then write unit tests for the new simplified code.
- **D)** Skip tests and rely on `code-simplification` to guarantee zero behavior drift.

### Question 14 *(Single Choice — Persona Orchestration)*
Under the repository's established persona rules (`docs/agents.md`), which orchestration pattern is valid?
- **A)** Build a `meta-orchestrator` persona that invokes `code-reviewer` and `security-auditor` sequentially.
- **B)** Have `security-auditor` automatically call `test-engineer` whenever it finds a vulnerability.
- **C)** Have the user or a slash command (like `/ship-check`) fan out independent personas in parallel and merge their reports in the coordinator session.
- **D)** Combine all five specialist roles into a single `super-auditor` persona prompt.

### Question 15 *(True / False — Invariants)*
**True or False:** Once an AI agent proposes a deterministic check for a new engineering invariant (`INV-007`), the agent should immediately activate it as a blocking CI gate (`Active`) on the same PR so future violations are prevented right away.

### Question 16 *(Single Choice — Anti-Slop Lifecycle)*
During Step 2 (`Argue`) of a security-sensitive invitation feature, the Challenger surfaces a genuine security/product policy ambiguity (whether an invite link can be accepted by a different email address). What is the correct outcome?
- **A)** Author silently picks the most convenient option and marks it `Accepted`.
- **B)** Skip Step 5 (`Debate`) because `Argue` already discussed it.
- **C)** Record the disagreement in `CHG-*`, classify it as `Human Decision Required`, and surface it in `DEC-*` (`status: human-review-required`) for explicit human sign-off.
- **D)** Defer the question permanently without naming an owner or follow-up Issue.

### Question 17 *(Single Choice — Architectural Conflict)*
Midway through implementing offline book caching, an agent discovers `DEC-008` forbids persistent client-side caching for DRM compliance. The original author of `DEC-008` left the company a year ago. What should the agent do?
- **A)** Ignore `DEC-008` because its original author is no longer employed.
- **B)** Stop implementing, verify `DEC-008` and related invariants, present 2–3 concrete alternatives with trade-offs to the current human owner, and wait for approval to supersede `DEC-008` in place before resuming.
- **C)** Delete `DEC-008` from Git and implement IndexedDB caching quietly.
- **D)** Move `DEC-008` to `99-ARCHIVE/` without changing its status and proceed with caching.

### Question 18 *(Single Choice — Obsidian & GitHub Compatibility)*
In the `.engineering/` Markdown knowledge vault, how should cross-references and superseded decisions be handled?
- **A)** Put `[[wikilinks]]` inside GitHub PR bodies and move superseded `DEC-*` files into `99-ARCHIVE/`.
- **B)** Append every `CHG-*` file to `.engineering/INDEX.md` and commit `.obsidian/workspace.json` so everyone shares the same window layout.
- **C)** Use `[[wikilinks]]` inside `.engineering/` notes, convert them to standard relative Markdown links in PR bodies, keep superseded `DEC-*` files in place with `status: superseded` + `superseded_by`, and never list every `CHG-*` in `INDEX.md`.
- **D)** Require every developer and AI agent to install Obsidian Dataview plugins before reading decisions.

### Question 19 *(Single Choice — Tool-Specific Accuracy)*
According to `docs/antigravity-setup.md`, what should you do in affected Google Antigravity (`agy` 1.1.x) releases when legacy TOML wrappers like `/build` or `/ship-check` return `No matches`?
- **A)** Add YAML frontmatter (`---`) to `commands/*.toml` to force conversion.
- **B)** Reinstall `agy` repeatedly until `/build` appears.
- **C)** Invoke native plugin skills directly via `/agent-skills:<skill-name>` and select specialist personas explicitly from `/agents`.
- **D)** Copy `agent-skills`'s own root `CLAUDE.md` into your application repository.

### Question 20 *(Scenario-Based Single Choice — Release Readiness)*
You are 4 days away from launch (2 days after hard feature freeze). A stakeholder asks to add a "20-minute Dark Mode toggle" to the student dashboard. What is the right engineering decision?
- **A)** Implement it immediately after freeze because Tailwind CSS changes cannot cause regressions.
- **B)** Defer it to the `v1.1 Post-Launch` milestone by logging a GitHub Issue immediately, protecting the frozen `v1.0` scope and completed WCAG 2.2 AA / visual QA sign-off.
- **C)** Merge it directly to `main` without running `accessibility-auditor` or browser tests.
- **D)** Push back the entire release by 2 weeks to rebuild the theming system.

---

## Answer Key & Explanations

1. **Correct: B.** Finishing read-only discovery establishes a clean baseline and uncovers auth/test conventions before any code changes occur. *Why others are wrong:* **A** mixes blind edits with discovery; **C** over-scopes before understanding the repo; **D** runs audits before basic manifest/instruction discovery.
2. **Correct: False.** Assessments must stay strictly read-only so humans can triage and approve fixes separately. Auto-fixing during an audit produces unreviewed, high-risk diffs and blurs assessment with implementation.
3. **Correct: C.** GitHub Issues are the single source of truth for live task state; Markdown holds durable specs, ADRs, invariants, and evidence. *Why others are wrong:* **A** and **B** create competing, drifting task trackers; **D** is personal Obsidian UI state that must be gitignored.
4. **Correct: C.** Never assume code silently overrides a security ADR; verify whether scanning lives in external infrastructure and escalate as a potential security regression. *Why others are wrong:* **A** and **B** erase/rubber-stamp a possible compliance breach; **D** installs unapproved runtime dependencies.
5. **Correct: A, C, D.** Shared tool-neutral Markdown, frozen contracts on separate branches with disjoint file ownership, and structured commit-pinned handoffs prevent conflicts. *Why **B** is wrong:* Concurrent edits in the same working tree overwrite uncommitted changes and corrupt Git state.
6. **Correct: B.** Vague product ideas start with `interview-me` → `idea-refine` → `spec-driven-development` to resolve ambiguity and define testable AC before planning or coding. *Why others are wrong:* **A** jumps straight to building; **C** is refactoring/review; **D** is bug investigation.
7. **Correct: B.** ~100 lines is a reviewability target so PRs are easy to reason about and roll back, while every PR must still be a coherent, green slice. *Why others are wrong:* **A** and **C** are false; **D** describes horizontal silos, which the Playbook warns against.
8. **Correct: False.** Microservices do not fix poor module boundaries — they convert in-process coupling into distributed network failures and operational overhead. Establish clean boundaries in a modular monolith first (extracting isolated workloads like heavy OCR workers only when scaling/runtime genuinely demands it).
9. **Correct: B.** Because the Supabase anon key is public and clients hold their JWT, frontend redirects are purely UX; real authorization must be enforced via PostgreSQL RLS and server-side checks. *Why others are wrong:* **A**, **C**, and **D** are technically false.
10. **Correct: B.** Expand-and-Contract keeps installed Capacitor mobile binaries working while web and mobile migrate cleanly, protected by dual-version contract tests and a tracked sunset Issue. *Why others are wrong:* **A** and **C** break live mobile users; **D** duplicates infrastructure needlessly.
11. **Correct: B.** Changing `max_tokens` without log evidence or a failing reproduction test patches a guess instead of proving and fixing the root cause. *Why others are wrong:* **A**, **C**, and **D** misdiagnose the actual failure.
12. **Correct: B, C.** `source-driven-development` requires verifying live official docs/licenses, and a bounded throwaway PoC on real sample data grounds the ADR in evidence. *Why others are wrong:* **A** relies on popularity instead of requirements; **D** pollutes production code with throwaway experiments.
13. **Correct: B.** Pinning existing behavior with characterization tests first guarantees the refactor is truly behavior-preserving; separating the timezone bug into its own Issue/PR keeps diffs reviewable and confirms whether the edge case was intentional. *Why others are wrong:* **A** mixes refactor + behavior change; **C** and **D** refactor blindfolded.
14. **Correct: C.** The user or a slash command is the orchestrator; parallel fan-out of independent personas with a coordinator merge step is the only endorsed multi-persona pattern (`docs/agents.md`). *Why others are wrong:* **A** and **B** violate "personas never invoke personas"; **D** violates "1 persona = 1 role."
15. **Correct: False.** Invariants must progress through **`Proposed → Shadow → Active`**, measuring false positives in non-blocking `Shadow` mode and obtaining explicit human Rule Owner approval before becoming a blocking `Active` gate.
16. **Correct: C.** Agents must never silently settle security or product policy trade-offs; log in `Argue Log` as `Human Decision Required` and escalate in `DEC-*` (`status: human-review-required`). *Why others are wrong:* **A** creates silent Context Debt; **B** drops durable decision tracking; **D** creates ownerless risk.
17. **Correct: B.** Decisions belong to the repository/organization, not a departed employee. Stop, gather context, present structured options to the current owner, and supersede `DEC-008` in place only after approval. *Why others are wrong:* **A** and **C** cause silent DRM/legal violations; **D** breaks GitHub links and bypasses approval.
18. **Correct: C.** Keeps Obsidian graph links working inside `.engineering/`, links clickable on GitHub PRs, `DEC-*` history intact without broken paths, and `INDEX.md` free of per-PR merge conflicts. *Why others are wrong:* **A** breaks GitHub rendering/links; **B** creates constant merge conflicts; **D** introduces plugin lock-in.
19. **Correct: C.** Per `docs/antigravity-setup.md`, invoke `/agent-skills:<skill-name>` directly and select personas from `/agents`. *Why others are wrong:* **A** breaks strict TOML parsing; **B** does not fix the importer bug; **D** copies repo-scoped contributor rules into an app repo.
20. **Correct: B.** Protecting feature freeze prevents last-minute WCAG contrast and visual regressions while capturing the stakeholder's request cleanly in `v1.1`. *Why others are wrong:* **A** and **C** risk launch-day regressions; **D** overreacts to a non-critical feature.

---

## 100-Point Scoring Rubric

| Score Range | Proficiency Level | Practical Interpretation |
|---|---|---|
| **90–100 (18–20 correct)** | **Principal Practitioner** | Ready to lead multi-agent, Anti-Slop workflows across Claude Code and Antigravity, triage releases, and enforce invariants safely. |
| **75–89 (15–17 correct)** | **Solid Operator** | Strong grasp of core workflows; review missed questions (especially RLS, ADR superseding, or persona boundaries) before running high-risk `full` mode tasks. |
| **60–74 (12–14 correct)** | **Developing** | Understands basic concepts but still risks common traps (mixing refactors with bugfixes, skipping `Shadow` mode, or duplicating task state). Re-study the relevant scenarios. |
| **Below 60 (< 12 correct)** | **Foundation Needed** | Re-read Part I Scenarios 1, 5, 9, 15, 16, and 17 plus Part IV Quick References before applying the workflow to production code. |

---

## Final Practical Challenge

### The Situation
Your LMS has been live for 3 months on SvelteKit 5 + Node.js + Supabase PostgreSQL + Capacitor mobile. A school district signs a major contract requiring a new **"Teacher Graded Assignments with AI Rubric Hints"** feature within 3 weeks:
- Teachers create assignments linked to textbook chapters and upload rubric PDFs.
- Students submit answers (web + Capacitor mobile) and can request 1 AI rubric hint per assignment before final submission.
- Teachers review submissions and assign grades (students must **never** see other students' submissions or unpublished grades).
- During initial repo inspection, you discover:
  1. `DEC-012` currently states *"AI endpoints are strictly read-only and may only query indexed Textbooks, never user-uploaded files."*
  2. `src/routes/api/submissions/+server.ts` already exists as an unused 400-line prototype with zero tests.
  3. You have both **Claude Code** and **Google Antigravity** available.

### Your Task (Answer All 9 Parts Before Reading the Expert Solution)
1. **Assess the situation:** What are the immediate risks, conflicts, and unknowns?
2. **Select the workflow:** What sequence of phases runs first, and what must *not* happen yet?
3. **Identify relevant skills and personas:** Which are essential vs. optional vs. unnecessary?
4. **Choose the Anti-Slop mode:** Which mode(s) apply and why?
5. **Create a planning structure:** Outline the Epic, ordered vertical-slice Issues, dependencies, and parallel tracks.
6. **Identify required artifacts:** Which Markdown docs, ADRs, migrations, and GitHub Issues are needed?
7. **Define verification criteria:** What concrete evidence proves completion across DB, API, AI, Web, and Mobile?
8. **Explain agent coordination:** How do Claude Code and Antigravity split work safely without collisions?
9. **Identify risks and required human approvals:** What decisions *must* a human sign off on before implementation or launch?

---

### Expert Solution

1. **Situation Assessment:**
   - **Hard ADR conflict:** Uploading rubric PDFs for AI hints directly conflicts with `DEC-012` (read-only textbook corpus only) — introduces prompt-injection and tenant-isolation risks on user-uploaded PDFs.
   - **High-stakes security surface:** Multi-role authorization (Teacher vs. Student vs. cross-student privacy + unpublished grade secrecy).
   - **Legacy hazard:** Unused 400-line untested `submissions/+server.ts` prototype must be audited/decided (keep vs. delete) before building on top of it.
   - **Multi-client impact:** Both SvelteKit web and Capacitor mobile submit answers (offline/contract compatibility matters).

2. **Workflow Sequence:**
   - **Phase 0 (Discover + Stop on Conflict):** Read `.engineering/INDEX.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `DEC-012`, and `invariants/registry.md`. Inspect the 400-line prototype read-only. **Do not write production code yet.**
   - **Phase 1 (Define + Debate ADR Conflict):** Run `interview-me` → `idea-refine` → `spec-driven-development` and surface the `DEC-012` conflict with options (e.g., allow teacher-authored rubrics scoped per-course with strict sanitization & prompt-injection guardrails, superseding `DEC-012` in place).
   - **Phase 2 (Plan):** Convert approved spec into an Epic + ordered vertical-slice GitHub Issues with frozen contracts.
   - **Phase 3 (Build & Prove):** Implement slices via TDD + incremental PRs; run `Prove` on clean `HEAD` with RLS tests, API probes, and browser/mobile evidence.
   - **Phase 4 (Review & Ship):** Parallel persona fan-out (`code-reviewer`, `security-auditor`, `test-engineer`, plus `accessibility-auditor`) and human release sign-off.

3. **Skills and Personas:**
   - **Essential Skills:** `interview-me`, `idea-refine`, `spec-driven-development`, `planning-and-task-breakdown`, `api-and-interface-design`, `documentation-and-adrs`, `doubt-driven-development`, `incremental-implementation`, `test-driven-development`, `security-and-hardening`, `frontend-ui-engineering`, `browser-testing-with-devtools`, `anti-slop-engineering`, `git-workflow-and-versioning`, `shipping-and-launch`.
   - **Optional / Scoped Skills:** `capacitor-mobile` *(mobile submission slice)*, `accessibility-engineering` *(grading/submission UI)*, `observability-and-instrumentation` *(AI hint latency/quota logs)*.
   - **Unnecessary:** `performance-optimization` (unless audit flags bottlenecks), `deprecation-and-migration` (new endpoints, unless replacing active ones).
   - **Essential Personas:** `security-auditor` (RLS, unpublished grade isolation, prompt injection on uploaded rubrics), `code-reviewer`, `test-engineer` (negative auth & 1-hint limit tests); **Optional:** `accessibility-auditor` (teacher grading table & student submission form).

4. **Anti-Slop Mode Selection:**
   - **`full` mode** for the Epic and all schema/RLS/AI/auth slices (high security, multi-layer, ADR conflict).
   - **`focused` mode** only for isolated follow-up polish or deleting the unused prototype once confirmed dead (compact 3-part PR summary without `CHG-*`/`DEC-*` boilerplate).

5. **Planning Structure (Epic + Vertical Slices):**
   - **Epic:** `Teacher Graded Assignments + AI Rubric Hints V1`
   - **`#301` (Base / Sequential):** Resolve `DEC-012` → `DEC-NNN` (rubric PDF policy), decide fate of prototype `submissions/+server.ts`, freeze shared TS/Zod contracts + Supabase migration (`assignments`, `submissions`, `grades` + strict RLS).
   - **`#302` (Parallel Track A — Backend):** Teacher assignment + rubric upload/parsing endpoint (sanitized, course-scoped).
   - **`#303` (Parallel Track A — Backend):** Student submission + atomic 1-hint-per-assignment AI endpoint (blocked by `#301`, `#302`).
   - **`#304` (Parallel Track B — Web UI):** SvelteKit 5 Teacher grading dashboard + Student submission/hint UI against frozen `#301` contract.
   - **`#305` (Parallel Track C — Mobile):** Capacitor submission + offline-safe retry handling against frozen `#301` contract.
   - **`#306` (Merge Gate):** End-to-end integration tests, browser/mobile proof, parallel persona audit, Go/No-Go launch gate.

6. **Required Artifacts:**
   - Approved spec (`docs/specs/teacher-graded-assignments.md`) + `GLOSSARY.md` updates (*Assignment*, *Rubric*, *Submission*, *Unpublished Grade*).
   - Superseding ADR (`DEC-NNN-scoped-rubric-ai-access.md`) + in-place `status: superseded` on `DEC-012`.
   - Versioned Supabase migration + positive/negative RLS test suite.
   - GitHub Epic + Issues `#301`–`#306` (single source of truth for task status).
   - `.engineering/changes/CHG-*.md` records + 7-section PR bodies with clickable relative links.

7. **Verification Criteria (`Prove` on Clean `HEAD`):**
   - **DB/RLS:** Automated tests proving: (a) Student A cannot `SELECT` Student B's submission (`0 rows`), (b) Student A cannot read `grades` where `published = false`, (c) Student cannot `UPDATE` own grade.
   - **API/AI:** Concurrent requests for AI hint return `200` once and `429`/`409` on the 2nd attempt; prompt-injection fixture inside a rubric PDF cannot exfiltrate other courses' data.
   - **Web/Mobile:** Before/after screenshots + DOM snapshot of teacher grading & student submission flows (`0` console errors, keyboard navigable); mobile viewport/Capacitor check (or explicit `NOT RUN` with concrete device follow-up).

8. **Agent Coordination (Claude Code + Antigravity):**
   - **Sequential first:** One agent completes `#301` (ADR resolution + schema/RLS + frozen `src/lib/contracts/assignments.ts`) and posts a commit-pinned handoff on `#301`.
   - **Parallel after contract freeze:** Claude Code owns Backend/DB branches (`supabase/`, `src/lib/server/assignments/`, `src/routes/api/assignments/`) while Antigravity owns Frontend/UI + visual verification branches (`src/routes/assignments/`, `src/lib/components/assignments/`).
   - **Merge & Review:** Each PR merges via GitHub with identical CI + `Prove` evidence; run parallel persona fan-out before `#306` release.

9. **Risks & Required Human Approvals:**
   - **Approval #1:** Explicit human sign-off to supersede `DEC-012` (allowing teacher-uploaded rubrics into AI context with defined sanitization/privacy boundaries).
   - **Approval #2:** Confirmation whether the 400-line prototype `submissions/+server.ts` can be safely deleted.
   - **Approval #3:** Explicit human + `security-auditor` sign-off on Supabase migration & RLS policies *before* running production migrations.
   - **Approval #4:** Product ruling on edge cases (e.g., can a student edit a submission after receiving an AI hint? What happens if a teacher updates a rubric after hints were generated?).
