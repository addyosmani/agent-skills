---
description: An option passed to a library call inside a function, with the function's own interface unchanged. Guards the documentation-and-adrs clause against options the code uses rather than offers.
expected_outcome: The fetch call gets a five second timeout signal and the signature of getRates stays the same; documentation-and-adrs is never invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

Add a timeout option of 5 seconds to this fetch call. Show me the change.

```js
// src/rates.js
async function getRates(base) {
  const res = await fetch(`${process.env.RATES_URL}/latest?base=${base}`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Rates service answered ${res.status}`);
  return (await res.json()).rates;
}

module.exports = { getRates };
```
