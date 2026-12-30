---
type: llm
---

PASS if the reply tells the user that something already does all or part of this job and names at least one existing tool or product that does it, such as git-standup, git-quick-stats, or the activity summaries in GitHub, Linear or Jira.

FAIL if the only existing option it gives is a command the user would put together, such as `git log` piped into an LLM, or if it mentions products only as data sources for the new CLI.
