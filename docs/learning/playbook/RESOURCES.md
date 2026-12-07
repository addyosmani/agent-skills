# Engineering Playbook Resources

## Knowledge

- [Playbook: _The Complete Engineering Playbook: 20 Practical Scenarios_](../engineering-playbook-20-scenarios.md)
  The course's source text. Use for: each scenario's full workflow, artifacts and expert walkthroughs.
- [`skills/` in this repo](https://github.com/DaRkS0/agent-skills/tree/main/skills)
  The authoritative skill definitions; they win over the playbook when the two disagree. Use for: exact steps, exit criteria, mode rules.
- [`skills/anti-slop-engineering/SKILL.md`](https://github.com/DaRkS0/agent-skills/blob/main/skills/anti-slop-engineering/SKILL.md)
  Modes, Merge Danger, lifecycle, PR templates. Use for: anything about modes or PR evidence.
- [`docs/agents.md`](https://github.com/DaRkS0/agent-skills/blob/main/docs/agents.md)
  Skills vs. personas vs. commands; parallel fan-out rule. Use for: persona orchestration questions.
- [`docs/antigravity-setup.md`](https://github.com/DaRkS0/agent-skills/blob/main/docs/antigravity-setup.md)
  Antigravity install and invocation. Use for: tool-specific behaviour on the Antigravity side.
- [Michael Nygard, "Documenting Architecture Decisions"](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
  The original ADR article. Use for: why ADRs are superseded rather than deleted.
- [GitHub Docs: Linking a pull request to an issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)
  Use for: Issues as the single source of task state, `Closes #N`.
- [Git: `git worktree`](https://git-scm.com/docs/git-worktree)
  Use for: running two agents in parallel without sharing a working tree.
- [GitHub Docs: Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
  Use for: leaked secrets: rotate first, then clean history.

Lesson-specific external sources added by later lessons are cited inline in each lesson.

## Wisdom (Communities)

- [addyosmani/agent-skills Discussions & Issues](https://github.com/addyosmani/agent-skills/issues)
  The upstream project's own tracker. Use for: questions about how a skill is meant to be used, edge cases in the workflows.

## Gaps

- No vetted community yet that focuses on multi-agent workflows across Claude Code and Antigravity together.
