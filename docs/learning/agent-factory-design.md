# Design: An Agent Software Factory Built on `anti-slop-engineering`

**Status:** Proposed (needs human review)
**Scope:** How to run agents that pick up issues and open PRs without a person watching each one, using the skills in this repository. It covers the pipeline, how the skills get triggered, what enforces them, and how risky changes reach a human.

## 1. Problem

When agents open PRs automatically, three things go wrong:

1. **Claims without proof.** "All tests pass" with no commit, no command and no output.
2. **Self-approved risk.** The agent that wrote the change also decides that a trade-off or a destructive migration is fine.
3. **Reviewer overload.** Humans get every PR at the same priority and either rubber-stamp them or become the bottleneck.

The `anti-slop-engineering` skill already defines the PR package that fixes all three: intent, acceptance criteria, evidence on a named commit, `Merge Danger` (door and blast radius) and `human-review-required` markers. Today, though, the package only exists if the agent follows the skill. This design makes the package **required and checkable**.

## 2. Pipeline

```
Issue ──► Triage agent ──► Builder agent ──► PR package ──► Reviewer agent ──► CI gate ──► Lane
                                              (anti-slop)    (code-review-       (evidence     │
                                                              and-quality)        check)       │
                                    ┌──────────────────────────────────────────────────────────┤
                                    ▼                                                          ▼
                          Fast lane: two-way door,                          Human lane: one-way door,
                          isolated blast radius, all PASS,                  wide blast radius, or any
                          no human-review items                             human-review-required item
                                    │                                                          │
                                    ▼                                                          ▼
                          One human approval (quick skim)                   Named owner reviews the
                                                                            flagged items before merge
```

| Stage | Who | Skills used | Output |
|---|---|---|---|
| Triage | Triage agent | `interview-me` / `spec-driven-development` (for unclear issues) | An issue with acceptance criteria (`AC-1`…), or a question back to the reporter |
| Plan | Builder agent | `planning-and-task-breakdown` | Ordered slices of about 100 lines per PR (`git-workflow-and-versioning`) |
| Build | Builder agent | `incremental-implementation`, `test-driven-development`, plus specialists as needed | Commits on a branch |
| Package | Builder agent | **`anti-slop-engineering`** (`focused` or `full`, chosen by Merge Danger) | PR body following Template 3A or 3B |
| Challenge (`full` only) | Fresh-context subagent | `doubt-driven-development` | The challenge log in the PR body |
| Review | Separate reviewer agent | `code-review-and-quality`, plus the `security-auditor` / `web-performance-auditor` / `accessibility-auditor` personas when relevant | Review comments, and confirmation that the evidence matches the diff |
| Gate | CI | The new `validate-pr-evidence` check (section 4.1) | Pass/fail, plus a lane label |
| Merge | Human | — | Approval or a request for changes |

**Rules that keep the stages honest:**
- The builder and the reviewer are **different agent sessions**. A builder never reviews its own PR.
- Only a human clears `human-review-required`. Agents may propose, never approve.
- Every claim names the commit it was verified on. If a new commit lands, the evidence is stale and the builder re-runs it.

## 3. Triggering: don't rely on auto-trigger in a factory

In an interactive session, Claude Code picks a skill by matching what you asked against each skill's description. That is a judgement call by the model, not a guarantee. The trigger evals in `evals/cases/anti-slop-engineering.json` show where the line sits:

| Prompt | Skill that fires |
|---|---|
| "Prepare the PR body for this branch with our intent, invariant checks, and concrete runtime proof" | `anti-slop-engineering` |
| "Open an accountable pull request showing which acceptance criteria passed on HEAD and which trade-offs still need human sign-off" | `anti-slop-engineering` |
| "Update our PR description with verifiable evidence after the latest fix" | `anti-slop-engineering` (in the top 3) |
| "Push my branch and open a pull request against main with a short commit summary" | `git-workflow-and-versioning`, **not** anti-slop (by design) |
| "Review this pull request diff across correctness, security, and readability" | `code-review-and-quality` |

So "open a PR" on its own does **not** trigger anti-slop. That keeps it from adding ceremony to routine pushes. A factory can't depend on the agent happening to say "evidence". Make the trigger explicit in three layers:

1. **Builder instructions (required).** Add this to the builder agent's `AGENTS.md` or system prompt: *"Before creating or updating any pull request, package it with the `anti-slop-engineering` skill. Choose `focused` or `full` from Merge Danger."*
2. **PreToolUse hook (recommended, Claude Code).** A hook on the `Bash` tool that matches `gh pr create` or `gh pr edit`. If the body file has no `## Evidence` or `Merge Danger` section, it denies the call with the reason *"Package this PR with anti-slop-engineering first"*. This turns a forgotten step into an immediate, self-correcting error.
3. **CI check (required).** Section 4.1. This is the backstop for every agent host, not just Claude Code.

**Watch for competing skills.** Any other skill whose description is "write a PR body" competes with anti-slop. One example is a personal `pr` skill in `~/.claude/skills/`. On a factory machine, install only one PR-body skill, or name the one you want explicitly in the builder instructions.

## 4. Enforcement

### 4.1 `validate-pr-evidence` CI check (new)

A small script (for example `scripts/validate-pr-evidence.js`) that runs on `pull_request` events, reads the PR body through the GitHub API, and fails the check when any of these is true:

| Rule | Why |
|---|---|
| No `Intent` section | Reviewers can't tell why the change exists |
| No `Evidence (on \`<sha>\`)` section, or the SHA is not an ancestor of the PR head | The evidence is missing or stale |
| An evidence line has no result (`PASS`, `FAIL` or `NOT RUN`) | An unverifiable claim |
| Any `FAIL` | The builder shipped a known failure |
| No `Merge Danger` block, or `Door:` is not `one-way`/`two-way` | Lane assignment is impossible |
| `Template 3A` (focused) used with `Door: one-way` | One-way doors always need `full` mode |
| `Decided By: @someone` with no linked approval (comment URL or review) | Self-approval |

It then applies labels: `lane:fast` or `lane:human`, plus `human-review-required` when the body contains that marker.

Keep it **under 200 lines and dependency-free**, like the other `scripts/validate-*.js` files, with a `*-test.js` beside it.

### 4.2 Branch protection

- Require the `validate-pr-evidence` check and the existing CI checks.
- Require **one human approval** on every PR. The lane changes how long the review takes, not whether it happens.
- Add a required check that fails while the `human-review-required` label is present. The named owner removes the label after deciding, and that removal is the recorded sign-off.

### 4.3 Reviewer agent verifies the package

Extend `code-review-and-quality` with one line: *when a PR carries an anti-slop evidence package, check its claims against the diff.* That means confirming that each `PASS` criterion is actually covered by a test in the diff, that the stated door and blast radius are plausible, and that no risk was approved without a human. The reviewer posts mismatches as review comments.

## 5. Lanes and Merge Danger

| Door | Blast radius | Mode | Lane | Human effort |
|---|---|---|---|---|
| Two-way | `isolated` | `focused` | Fast | Skim the Intent and Evidence (about 1 minute) |
| Two-way | `module` and beyond | `full` | Human | Read Decisions and the challenge log |
| One-way | any | `full` | Human | The named owner decides each flagged item |

Examples:
- **Typo or copy fix, flaky-test fix, small validation bug:** two-way, `isolated`, fast lane.
- **New API endpoint behind a feature flag:** two-way (flip the flag), `module`, human lane.
- **Dropping a database column, deleting user data, removing a public API field, publishing a package version:** one-way, human lane, always.

## 6. Failure modes

| Failure | Mitigation |
|---|---|
| Builder fabricates evidence output | Reviewer agent re-runs one or two evidence commands on the stated SHA. CI re-runs the full suite anyway. |
| Builder calls a one-way door "two-way" | The reviewer agent checks the door against the diff (migrations, deletions, `DROP`, public type removals). A path-based rule in the CI check can flag `migrations/` changes as one-way automatically. |
| Humans rubber-stamp the fast lane | Track how often fast-lane PRs are reverted. If it rises, tighten the fast-lane rules. |
| PR-body ceremony slows small fixes | `focused` mode is short by design. If fast-lane PRs average over ~20 body lines, the template is too heavy. |
| Two PR-body skills compete | One PR-body skill per factory machine, named explicitly in the builder instructions (section 3). |

## 7. Rollout

1. **Week 1, observe only:** add the builder instruction and the CI check in warning mode (it labels but never fails). Measure how many PRs are missing sections.
2. **Week 2, enforce:** make the check required and add the `human-review-required` merge block.
3. **Week 3, reviewer:** add the reviewer-agent evidence check (section 4.3) and the PreToolUse hook.
4. **Ongoing:** review the revert rate and the human time per lane monthly.

## 8. Decisions needed from a human

| # | Question | Default proposal |
|---|---|---|
| 1 | Should the fast lane auto-merge with no human at all? | **No.** Keep one human approval on every PR at first. Revisit after a month of revert-rate data. |
| 2 | Where does the CI check live: this repo (shared with everyone) or the factory's own repo? | The factory repo first. Upstream it only once it's proven. |
| 3 | Do factory repos onboard the `.engineering/` vault? | Only long-lived repos you own. External and OSS repos stay vault-free. |
| 4 | Which agent host runs builders: Claude Code, Antigravity or both? | Either. Builder instructions and the `validate-pr-evidence` CI check (section 3, layers 1 and 3) work on every host. The PreToolUse hook (layer 2) only works in Claude Code; on Antigravity, a PR body without evidence is caught by CI after the PR opens instead of before. |
