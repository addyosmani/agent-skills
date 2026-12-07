# Mission: Running the Engineering Playbook with agents

> Inferred on 2026-12-07 from the request and this repo's work; not yet confirmed by the learner. Confirm or correct before the next session.

## Why
Drive real engineering work on my own projects (e.g. a SvelteKit 5 + Supabase LMS) through Claude Code and Google Antigravity using this repo's skills, personas and `anti-slop-engineering`, so agent-made changes arrive planned, proven and reviewable instead of as slop. This also feeds the agent software factory in `docs/learning/agent-factory-design.md`.

## Success looks like
- Given any incoming request, pick the right first action, skills, personas and mode (`onboarding`, `Assessment`, `focused`, `full`) without looking it up.
- Onboard an unfamiliar repo into a pinned-SHA baseline without editing code.
- Ship a schema, RLS or API-contract change with Expand-and-Contract and evidence on clean `HEAD`.
- Write a PR body that states Merge Danger and proves itself, which a human can merge without re-deriving it.
- Split work between Claude Code and Antigravity with frozen contracts and commit-pinned handoffs.

## Constraints
- At most 6 lessons; scenarios are grouped (learner's request).
- Content source is `docs/learning/engineering-playbook-20-scenarios.md`; the skills in `skills/` win where they disagree.

## Out of scope
- Writing new skills or changing existing ones.
- Stack-specific deep dives (SvelteKit, Supabase, Capacitor internals) beyond what a scenario needs.
