# Using agent-skills with Codex

This repository is also a [Codex plugin](https://developers.openai.com/codex/plugins/build). The same root-level `skills/` directory used by Claude Code is consumed by Codex, so no files are copied or duplicated.

## Install

```bash
codex plugin marketplace add addyosmani/agent-skills
codex plugin add agent-skills@agent-skills
```

> Requires Codex CLI v0.122 or later. On older releases the command was `codex marketplace add`. See the [Codex CLI docs](https://developers.openai.com/codex/cli).

The first command registers this repository as the `agent-skills` marketplace. The second command installs and enables the `agent-skills` plugin from that marketplace. Start a new Codex session after installation so the skills are discovered.

Local clones work too:

```bash
codex plugin marketplace add /path/to/your/clone
codex plugin add agent-skills@agent-skills
```

## Usage

After install, name a skill in your message: `$spec-driven-development` in Codex CLI or the IDE extension, `@spec-driven-development` in the ChatGPT app. You can also describe the task and let Codex pick the skill, which in the CLI takes [two extra steps](#let-codex-pick-the-skill). All 26 skills under `skills/` are available.

[Codex uses progressive disclosure](https://developers.openai.com/codex/skills): it starts from a list of skills, chooses them on demand, then loads the full `SKILL.md` only when selected. Do not also paste `using-agent-skills/SKILL.md` into `AGENTS.md`, a system prompt, or other always-on context: that stacks the pack's meta-router on Codex's native router and adds unnecessary routing work. The meta-skill can remain installed with the pack; the warning is specifically against preloading its full instructions.

## Let Codex pick the skill

Since version 0.176.0, Codex CLI [leaves skill descriptions out of that list](https://developers.openai.com/codex/skills#skill-descriptions-in-codex-cli), so the model chooses from names alone. The trigger phrases in this pack live in the descriptions, and without them Codex tends to answer directly. If you want it to pick skills on its own, do both of these:

1. Show the descriptions. In `~/.codex/config.toml`:

   ```toml
   [features]
   omit_skill_descriptions = false
   ```

2. Tell Codex to use them. In your project's `AGENTS.md`, or in `~/.codex/AGENTS.md` for every project:

   ```markdown
   Before you answer a request about code (writing, fixing, explaining a failure, reviewing, testing, speeding up, committing, shipping), pick the skill whose description matches the request, open its `SKILL.md`, and follow it. This includes short requests with the code or diff pasted in the message, even when the answer looks obvious.
   ```

If you have many other skills installed, Codex shortens the longest descriptions to fit its limit, and the trigger phrases at the end go first. The [default limit](https://developers.openai.com/codex/skills#context-budget-for-the-initial-skill-list) is 2% of the model's context window. If that window is under 400,000 tokens, this raises the limit in `~/.codex/config.toml`:

```toml
[skills]
max_context_tokens = 8000
```

On a larger window, leave it out: 8,000 tokens would be less than the default. Codex caps this setting at 10,000.

Start a new session afterwards. On Codex CLI 0.180.0 (`gpt-6-luna`, medium reasoning), six short requests with code pasted opened the matching skill in 0 of 18 runs by default and 18 of 18 with both steps. Neither is enough alone: on three of those requests, each step by itself reached 2 of 9. The descriptions add about 2,500 tokens to each session.

Naming the skill in your message works without any of this.

## How it works

- `.codex-plugin/plugin.json` — Codex plugin manifest at the repo root. Points `skills` at `./skills/` and provides the metadata required by Codex.
- `.agents/plugins/marketplace.json` — marketplace entry declaring the repo root (`./`) as the plugin source.
- `skills/<name>/SKILL.md` — unchanged. Codex and Claude Code share the same `name` + `description` frontmatter format, so one file serves both platforms.

Slash commands in `.claude/commands/` and personas in `agents/` stay Claude Code-specific. The `SessionStart` script under `hooks/` is a standalone helper for hosts without native skill routing and is not wired by either plugin. On Codex, invoke the underlying skill directly instead of the slash command (e.g. `$spec-driven-development` instead of `/spec`).
