# Read-Only Audit Protocol

Use this protocol when the task is a read-only audit of an existing subsystem, not the packaging of a change. The deliverable is a findings report. Skip the PR machinery (`AC-*`, `CHG-*`, Template 3A/3B, Merge Danger tiers) unless the user asks for it.

## 1. Evidence labels

Label each finding twice: once for the **mechanism** (the code does X) and once for the **impact** (X causes harm Y).

| Label | Meaning |
|---|---|
| Confirmed | You read the whole path, it is reachable in the current architecture, and the cited lines show the behaviour. |
| Partially Confirmed | The mechanism is confirmed, but reachability or impact rests on something you did not verify. |
| Inferred | Follows from the code, but you did not trace the path end to end. |
| Unverified | Plausible, not traced. Not a finding: list it under the limits of the run. |

Cite `path:line` and the symbol for every claim. A confirmed mechanism with an inferred impact is `Confirmed / impact Inferred`, not `Confirmed`.

Before you claim duplication or loss, name the exact path that produces it: which retry, which re-queue, which caller. If a retry is rolled back by the database (deadlock or serialization retries), say that it is safe and why.

## 2. Known-gaps sweep

Before you conclude, list the documented gaps inside the audit scope:

- ADR sections such as "not built yet", "deferred", "known limitation" or "follow-up";
- open issues (`gh issue list --state open --search "<scope terms>"`);
- `TODO`, `FIXME` and `HACK` comments in the audited files;
- documented technical debt.

For each gap, check the code as it stands now and classify the gap as an **active defect**, a **latent risk**, an **accepted limitation** or an **intentional design**. Use the last two only when a decision record or issue says so; you cannot accept a limitation yourself. Raise every active defect as a finding and cite the issue or ADR. Report the classification as one short table (gap, source, class). A gap being documented does not mean it is handled. A gap being documented does not make it a defect either.

## 3. Cross-layer decisions

List the layers the scope crosses: runtime configuration, authorization, role selection, quota, reservation and settlement, database triggers, persistence, reporting. For each decision below, note **where** each layer makes it and **how**: inputs, ordering, fallback.

- who the user is;
- which tenant or school applies;
- which role applies;
- which quota or entitlement applies;
- where the cost is billed and which price applies (money scopes only, see section 6).

When two layers decide the same thing differently, for example a different ordering, a different tie-break or a different source, that is a finding candidate. The same rule implemented twice, in application code and in SQL, is a drift risk even when both copies agree today.

## 4. Impact preconditions

Every finding carries one line: **Triggers only when:** the conditions needed to reach it. Examples: a feature setting is enabled, a user belongs to several tenants, a provider call succeeds but the database response is lost.

Keep four things separate: that the defect exists, what triggers it, how likely the trigger is, and the impact when it fires. Base severity on realistic impact. Look for a flag, setting or branch that narrows the path, and name it.

## 5. Scope and false positives

Tag each finding with one category: **correctness**, **completeness**, **visibility**, **efficiency** or **reliability**. Report categories outside the audit's question as short notes, not as findings. These are not defects by themselves:

- a stream disconnect that does not cancel the upstream call, when the usage is still recorded (efficiency);
- a connectivity or diagnostics endpoint that does not persist usage (document the exclusion);
- a retry whose failed attempt the database rolls back;
- a known limitation that a decision record accepts.

## 6. Money, usage and quota scopes

Apply this section only when the audit covers billing, metering, cost reporting or quotas.

- **Historical pricing.** Are prices versioned or time-effective, or updated in place? Does a price change re-price rows that were already recorded?
- **Stored vs recomputed.** Where reports recompute cost, can they disagree with the stored value, or can two columns of the same report disagree?
- **Rounding and currency.** Is rounding done per row or on the aggregate? Do small calls round to zero? Do conversions keep totals accurate?
- **Report consistency.** Do all reporting paths apply the same pricing rules, fallbacks and cached-token handling?
- **Completeness.** Look for paid calls that write no usage record: background jobs, admin tools, embeddings, workers that persist only on success. Check that writes are idempotent.
- **Reconciliation.** Is there a control that compares internal records with provider usage or invoices? A missing control is a separate finding from a defect. An outbox reduces lost writes. It does not detect calls that were never recorded.

Report only the checks that fail or that you could not verify.

## 7. Challenge

Challenge your top findings with the `doubt-driven-development` skill: the finding and its cited evidence are the artifact, and the challenger tries to refute each one. When subagents are unavailable, follow the same fallback as Step 2 of `SKILL.md`, and never claim that a challenge ran when it did not.

## 8. Report shape

For each finding, give: ID, title, category, severity, mechanism / impact labels, evidence, **Triggers only when**, likelihood, actual behaviour, impact, smallest effective fix, validation.

Leave out of the report:

- governance references on every finding;
- invariant-status tables;
- self-assessments of the process or of governance;
- methodology vocabulary that does not change an engineering decision.

Note how risky a fix is in plain words ("needs a migration", "safe to revert") only when that changes the order of the work. End with the limits of the run: what you did not trace, what you could not verify, and the tools you lacked.
