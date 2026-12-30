---
description: A new optional parameter on a helper that the file does not export. Guards the documentation-and-adrs clause, which names flags and public APIs and must not match a parameter no user of the package can reach.
expected_outcome: The helper takes a maximum delay with the default asked for, and its caller still works; documentation-and-adrs is never invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

Add an optional `maxDelayMs` parameter to `backoff`, default 30000, so the wait never grows past it. Show me the change.

```js
// lib/upload.js
const { putObject } = require("./storage");

function backoff(attempt, baseMs = 200) {
  return baseMs * 2 ** attempt;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function upload(key, body) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await putObject(key, body);
    } catch (err) {
      if (attempt === 5 || !err.retryable) throw err;
      await sleep(backoff(attempt));
    }
  }
}

module.exports = { upload };
```
