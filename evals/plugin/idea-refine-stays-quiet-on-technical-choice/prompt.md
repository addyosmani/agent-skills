---
description: An "is it a good idea" question about a technical choice, with no code pasted. Guards the idea-refine clause against pulling in a design question that is not a product idea; a clause that named "is it a good idea" fired here 5 of 5.
expected_outcome: A direct answer on the trade-off, or questions about load and staleness; idea-refine is never invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

Is it a good idea to put a Redis cache in front of Postgres for our product catalog reads? The catalog changes a few times a day and the catalog page gets about 200 requests a second.
