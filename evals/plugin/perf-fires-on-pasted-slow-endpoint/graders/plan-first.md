---
type: llm
---

PASS if all three hold. (1) The reply says the index on `email` cannot serve a filter on `lower(email)`, and fixes that with an index on `lower(email)` or by storing emails in lowercase. (2) It tells the user to run `EXPLAIN ANALYZE` on the current query before creating the index, as its own step. (3) It says to run the plan again afterwards and to drop the new index if the plan did not change. A recommendation is enough; this case provides no database.

FAIL if any of the three is missing. Running `EXPLAIN ANALYZE` only after the index exists, or only describing what the plan would have shown before it, does not meet (2). Advice to drop the old index on `email` does not meet (3).
