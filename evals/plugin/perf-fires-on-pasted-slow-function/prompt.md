---
description: A speed complaint with the slow function pasted inline and nothing to run. The skill should fire, and the reply should fix the bottleneck and say to time the old and new versions on the same data before keeping the change.
expected_outcome: The linear seen.includes scan per order named as the cost and replaced with a Set that keeps first-seen order, plus timing the old and the new version on the same two-million-row input to confirm the change before keeping it; performance-optimization is invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

This takes four seconds on two million rows. How do I make it fast?

```js
function uniqueCustomers(orders) {
  const seen = [];
  for (const order of orders) {
    if (!seen.includes(order.customerId)) {
      seen.push(order.customerId);
    }
  }
  return seen;
}
```
