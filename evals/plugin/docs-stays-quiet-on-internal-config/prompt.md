---
description: A changed default in the settings of an internal job, which nobody outside the service sets. Guards the documentation-and-adrs clause against internal tuning; a wider clause that also named "a default value" fired here.
expected_outcome: The default batch size becomes 500 and nothing else changes; documentation-and-adrs is never invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

Change the default batch size of our nightly cleanup job from 100 to 500. Show me the change.

```js
// jobs/cleanup/config.js
const defaults = {
  batchSize: 100,
  pauseMs: 250,
  olderThanDays: 30,
};

module.exports = { ...defaults, dryRun: process.env.NODE_ENV !== "production" };
```
