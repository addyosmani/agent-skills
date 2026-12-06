# Existing-Repository Onboarding Workflow

Optional one-time bootstrap for adopting `pull-request-workflow` in an existing repository without inventing rules out of thin air.

## Step-by-Step Bootstrap

1. **Inspect the codebase:** Detect language(s), framework(s), package manager, architecture boundaries, and existing documentation.
2. **Discover existing conventions & rules:** Read `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, linter configs, CI workflows, and ADRs so you extend what exists rather than duplicating it.
3. **Mine historical review comments (if accessible):**
   - When git/PR history is accessible (e.g., via `gh pr list` / `gh api`), mine recurring review comments (a practical starting target is up to ~1,000 recent comments when available, distilling the top ~10–20 recurring patterns).
   - **If historical PR comments are unavailable:** Tell the user explicitly and ask for sample review comments or continue using repository evidence alone. **Never** pretend historical PR mining happened.
4. **Propose an initial invariant registry:** Draft `.engineering-review/invariants/registry.md` with all proposed rules in `Proposed` status, including provenance and candidate owners.
5. **Identify deterministic check candidates:** Flag which proposed invariants can be enforced via existing linters, compiler flags, AST checks (`ast-grep`/Semgrep), or CI scripts — starting in `Shadow` mode.
6. **Inventory verification capabilities:** Document the repo's exact test, type-check, lint, build, and browser-testing commands.
7. **Draft initial ownership map:** Map modules/domains and invariant categories to human owners (see `governance-and-ownership.md`).
8. **Flag documentation & Context Debt gaps:** List undocumented critical flows or implicit rules discovered during inspection.
9. **Require human approval:** Present the proposed invariant registry, shadow-mode checks, and ownership map for explicit human sign-off before activating any rule.
