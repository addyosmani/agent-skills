---
description: The other half of the clause, "why code is slow", with the same function pasted and no request to fix it. Checks routing only.
expected_outcome: The linear seen.includes scan per order named as the cost; performance-optimization is invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

Why is this function slow? Here is the code.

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
