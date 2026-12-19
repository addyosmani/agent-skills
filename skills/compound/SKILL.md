---
name: compound
description: Captures verified solutions and reusable technical discoveries in searchable project notes. Use when the user asks to capture a solution or save a lesson, or says “that worked”, “it's fixed”, or “problem solved” after a difficult bug fix or a verified discovery. Skip routine acknowledgments and unresolved investigations.
---

# Compound

## Overview

Leave enough evidence for the next person to recognize the problem, avoid dead ends, and apply the solution safely.

## When to Use

- Act on “capture this solution” or “save what we learned” after a non-trivial resolution. Treat “that worked”, “it's fixed”, and “problem solved” as signals only when the preceding work shows what changed and how it was verified.
- Require a passing reproduction, test result, observed example, or specific user confirmation of the outcome. Skip routine acknowledgments, trivial changes, and speculative fixes. If evidence is missing, identify the missing check and stop before writing.
- Route ongoing failures to `debugging-and-error-recovery` and architectural decisions or general docs to `documentation-and-adrs`.

## Workflow

### 1. Gather evidence

Select the mode automatically based on remaining context. Both modes require the same overlap and verification checks.

- **Full** — With ample room, gather the investigation history, implementation and test evidence, and related notes in parallel where supported. Cross-reference the results before writing.
- **Lightweight** — With limited room, collect just the relevant history, source evidence, and matching notes in one pass. Keep brief pointers to the supporting evidence.

### 2. Choose a track

Use the bug track for a failure with a verified fix. Use the knowledge track for a reusable technique or discovery. Use the relevant inline template below, replacing prompts with evidence. Choose a concrete module and tags someone would search for.

**Bug**

```markdown
---
module: cache
tags: [expiration, stale-reads]
problem_type: bug
---
# <Observable failure>
## Symptoms
<What happened and how to reproduce it>
## Root cause
<Mechanism supported by the investigation>
## Unsuccessful attempts
<What failed and what each attempt ruled out>
## Working solution
<Change, affected files, and verification result>
## Why it works
<How the change breaks the failure sequence>
## Prevention
<Regression check or practical guardrail>
```

**Knowledge**

```markdown
---
module: cache
tags: [testing, time]
problem_type: knowledge
---
# <Reusable technique>
## Context
<Problem and constraints>
## Guidance
<Steps to apply the technique>
## Rationale
<Why it works>
## Applicability
<When to use it and where it breaks down>
## Examples
<Checked project example and expected result>
```

### 3. Check for overlap

Search across `docs/solutions/` by symptom, module, tags, file names, and technique. Read plausible matches, including entries outside the expected category. For each candidate, award one point per supported match, up to five total.

1. Same problem statement or use case
2. Same root cause (Rationale for Knowledge entries)
3. Same solution approach
4. Same referenced files
5. Same prevention guidance (Applicability for Knowledge entries)

Count each dimension once. Missing evidence and shared keywords alone earn zero. Update the best match in place at **4/5 or higher**, including a matching root cause or solution. Preserve useful history, unrelated content, links, and metadata. Keep distinct causes separate and cross-link related entries.

### 4. Write and verify the entry

If no entry qualifies, create `docs/solutions/<category>/<descriptive-slug>.md` using existing category conventions and a title based on the symptom or technique. Create missing directories as needed. Check for a path collision before writing.

Inspect cited files and check any commit IDs against available history. Compare technical claims and examples with the implementation, test output, and observed results. Omit unsupported details, secrets, and sensitive data. Distinguish proposed prevention checks from tests actually run. Re-read the diff and verify relative links.

### 5. Make the entry discoverable

Inspect the project's existing agent instructions (such as `AGENTS.md` or `CLAUDE.md`) for `docs/solutions/`. If missing and permitted, append one line to the applicable instructions, preserving existing guidance.

> Search `docs/solutions/` for relevant symptoms and techniques before starting an investigation.

Report the entry path, whether it was created or updated, and the evidence checked. If instructions are absent or editing is unavailable, report any remaining lookup gap and suggest the line above.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| “The patch tells the story.” | The patch rarely shows which alternatives failed. |
| “A new file is quicker.” | Competing versions make the next investigation harder. |

## Red Flags

- A casual thank-you is the only evidence of success.
- A shared module drives a merge despite different failure mechanisms.
- An example calls an API nobody checked.

## Verification

- [ ] The outcome is verified and the entry uses the appropriate track.
- [ ] The overlap score supports the edit or creation, and previous useful content survives.
- [ ] YAML contains `module`, `tags`, and `problem_type`. Claims and references are grounded and safe to share.
- [ ] Project instructions point to `docs/solutions/` or the gap is reported.
