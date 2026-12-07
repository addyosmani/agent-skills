# Existing-Repository Onboarding Workflow

Optional one-time bootstrap (`onboarding` mode) for adopting `anti-slop-engineering` and initializing the Obsidian-compatible `.engineering/` knowledge vault in an existing repository without inventing rules out of thin air.

## Step-by-Step Bootstrap

1. **Inspect the codebase:** Detect language(s), framework(s), package manager, architecture boundaries, and existing documentation.
2. **Discover existing conventions, domain glossary & coding standards:** Read `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `GLOSSARY.md` / `GLOSSARY-MAP.md`, `CODING_STANDARDS.md` / `CODING-STANDARDS.md`, linter configs, CI workflows, and existing ADRs (`docs/adr/`, etc.) so `.engineering/INDEX.md` links and extends what exists rather than duplicating it.
3. **Mine historical review comments (if accessible):**
   - When git/PR history is accessible (e.g., via `gh pr list` / `gh api`), mine recurring review comments (a practical starting target is up to ~1,000 recent comments when available, distilling the top ~10–20 recurring patterns).
   - **If historical PR comments are unavailable:** Tell the user explicitly and ask for sample review comments or continue using repository evidence alone. **Never** pretend historical PR mining happened.
4. **Scaffold the `.engineering/` vault foundations:** Draft using `record-templates.md`:
   - `.engineering/.gitignore` (ignoring `.obsidian/workspace*`, `.obsidian/cache`, `.trash/`, and `.artifacts/`)
   - `.engineering/INDEX.md` (entry navigation map linking domains, architecture, glossary, coding standards, ownership, and invariants)
   - `.engineering/ARCHITECTURE.md` (verified high-level module boundaries and critical flows, referencing real source paths)
   - `.engineering/GLOSSARY.md` (canonical ubiquitous domain terms + `_Avoid_` synonyms — or link existing root `GLOSSARY.md` / `GLOSSARY-MAP.md`)
   - `.engineering/CODING-STANDARDS.md` (documented repo coding patterns & naming conventions — or link existing root `CODING_STANDARDS.md` / `CONTRIBUTING.md`)
   - `.engineering/OWNERSHIP.md` (candidate domain, invariant, and verification owners)
   - `.engineering/invariants/registry.md` (all mined/proposed rules strictly in `Proposed` status with provenance)
5. **Seed existing durable decisions (optional):** If key architectural decisions are scattered across existing docs or PRs, link existing ADRs from `INDEX.md` or draft initial `.engineering/decisions/DEC-*` notes marked `approval: agent-recommended` and `status: human-review-required` with clear provenance.
6. **Identify deterministic check candidates:** Flag which proposed invariants can be enforced via existing linters, compiler flags, AST checks (`ast-grep`/Semgrep), or CI scripts — starting in `Shadow` mode.
7. **Inventory verification capabilities:** Document the repo's exact test, type-check, lint, build, and browser-testing commands.
8. **Flag documentation & Context Debt gaps:** List undocumented critical flows or implicit rules discovered during inspection.
9. **Require human approval:** Present the proposed `.engineering/` vault files, invariant registry, shadow-mode checks, and ownership map for explicit human sign-off before activating any rule or marking decisions `human-approved`.
