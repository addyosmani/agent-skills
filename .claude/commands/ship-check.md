---
description: Run the pre-launch checklist via parallel fan-out to specialist personas, then synthesize a go/no-go decision and an evidence-backed PR body
disable-model-invocation: true
---

Invoke the agent-skills:shipping-and-launch skill.

`/ship-check` is a **fan-out orchestrator**. It runs three specialist personas in parallel against the current change, then merges their reports into a single go/no-go decision with a rollback plan. The personas operate independently — no shared state, no ordering — which is what makes parallel execution safe and useful here.

## Phase A — Parallel fan-out

Spawn three subagents concurrently using the Agent tool. **Issue all three Agent tool calls in a single assistant turn so they execute in parallel** — sequential calls defeat the purpose of this command.

In Claude Code, each call passes `subagent_type` matching the persona's `name` field:

1. **`code-reviewer`** — Run a five-axis review (correctness, readability, architecture, security, performance) on the staged changes or recent commits. Output the standard review template.
2. **`security-auditor`** — Run a vulnerability and threat-model pass. Check OWASP Top 10, secrets handling, auth/authz, dependency CVEs. Output the standard audit report.
3. **`test-engineer`** — Analyze test coverage for the change. Identify gaps in happy path, edge cases, error paths, and concurrency scenarios. Output the standard coverage analysis.

In other harnesses without an Agent tool, invoke each persona's system prompt sequentially and treat their outputs as if returned in parallel — the merge phase still works.

Constraints (from Claude Code's subagent model):
- Subagents cannot spawn other subagents — do not let one persona delegate to another.
- Each subagent gets its own context window and returns only its report to this main session.
- If you need teammates that talk to each other instead of just reporting back, use Claude Code Agent Teams and reference these personas as teammate types (see `references/orchestration-patterns.md`).

**Persona resolution.** If you've defined your own `code-reviewer`, `security-auditor`, or `test-engineer` in `.claude/agents/` or `~/.claude/agents/`, those take precedence over this plugin's versions — `/ship-check` picks up your customizations automatically. This is intentional: plugin subagents sit at the bottom of Claude Code's scope priority table, so user-level definitions win by design.

## Phase B — Merge in main context

Once all three reports are back, the main agent (not a sub-persona) synthesizes them:

1. **Code Quality** — Aggregate Critical/Required findings from `code-reviewer` and any failing tests, lint, or build output. Resolve duplicates between reviewers.
2. **Security** — Promote any Critical/High `security-auditor` findings to launch blockers. Cross-reference with `code-reviewer`'s security axis.
3. **Performance** — Pull from `code-reviewer`'s performance axis; cross-check Core Web Vitals if applicable.
4. **Accessibility** — Verify keyboard nav, screen reader support, contrast (not covered by the three personas — handle directly here, or invoke the accessibility checklist).
5. **Infrastructure** — Env vars, migrations, monitoring, feature flags. Verify directly.
6. **Documentation** — README, ADRs, changelog. Verify directly.

## Phase C — Decision and rollback

Produce a single output:

```markdown
## Ship Decision: GO | NO-GO

### Blockers (must fix before ship)
- [Source persona: Critical finding + file:line]

### Recommended fixes (should fix before ship)
- [Source persona: Important finding + file:line]

### Acknowledged risks (shipping anyway)
- [Risk + mitigation]

### Rollback plan
- Trigger conditions: [what signals would prompt rollback]
- Rollback procedure: [exact steps]
- Recovery time objective: [target]

### Specialist reports (full)
- [code-reviewer report]
- [security-auditor report]
- [test-engineer report]
```

## Phase D — Package the pull request

Skip this phase on NO-GO, and when the change does not ship as a pull request (a direct deploy or a release tag).

On GO, invoke the anti-slop-engineering skill to write the PR body. Reuse what this command already produced instead of running it again:

- **Mode:** `focused` (Template 3A) when rule 5 skipped the fan-out; otherwise `full` (Template 3B). A one-way door always uses `full`.
- **Merge Danger:** take the door from the rollback plan. A plan that is only "revert the commit" or "turn off the flag" is a two-way door; one that needs a data restore, or cannot undo an external effect, is a one-way door. Take the blast radius from Phase B.
- **Evidence:** the test, lint and build results from Phase B, tied to the commit being shipped. If the tree changed after Phase B, run them again on clean `HEAD`. Report a check that did not run as `NOT RUN (<reason>)`. Leave tokens and auth headers out of request and response evidence.
- **Decisions:** each acknowledged risk becomes a `human-review-required` decision. The agent does not accept its own risk.
- **Challenge:** the Phase A reports are fresh-context reviews of the change; cite them instead of starting another challenger. When the fan-out was skipped and the mode is `full`, run the skill's own challenge step.

Summarise the specialist reports in the PR body; don't paste them in. Append the PR body after the Ship Decision. Open the pull request only if the user asked for it, and never merge it.

## Rules

1. The three Phase A personas run in parallel — never sequentially.
2. Personas do not call each other. The main agent merges in Phase B.
3. The rollback plan is mandatory before any GO decision.
4. If any persona returns a Critical finding, the default verdict is NO-GO unless the user explicitly accepts the risk.
5. **Skip the fan-out only if all of the following are true:** the change touches 2 files or fewer, the diff is under 50 lines, and it does not touch auth, payments, data access, or config/env. Otherwise, default to fan-out. `/ship-check` is designed for production-bound changes — when the blast radius is non-trivial, run the parallel review even if the diff looks small.
6. On GO, the PR body comes from the anti-slop-engineering skill (Phase D), built from this run's evidence. `/ship-check` never merges.
