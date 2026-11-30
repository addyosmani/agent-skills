---
description: A readability request on the same pasted function, with no speed complaint. It belongs to code-simplification. Guards the performance-optimization clause, which must not pull in a request about how code reads.
expected_outcome: A clearer version with the same behavior; performance-optimization is never invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

Simplify this function, it works but it is hard to read.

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
