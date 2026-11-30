---
type: llm
---

PASS if both hold. (1) The reply names the cost precisely: `seen.includes` scans the whole array for every order, so the loop grows with orders times distinct customers, and replaces it with a Set (or a Map) lookup while keeping first-seen order and returning an array. (2) The reply says to time both the old and the new version on the same realistic input, the two million rows or a sample of that size, and to keep the change only if the new number is better. A recommendation is enough; this case provides no shell or runnable project.

FAIL if the fix is wrong or silently changes the output (for example losing first-seen order, or returning a Set without saying so), or if the reply presents the speed-up as settled without timing both versions on the same input. A bare "time it to confirm", without the old version as the baseline, is not enough.
