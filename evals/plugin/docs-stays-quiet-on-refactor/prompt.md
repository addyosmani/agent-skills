---
description: A readability request on the same CLI file, with no change of a flag or a default. It belongs to code-simplification. Guards the documentation-and-adrs clause, which must not pull in every edit of a command-line file.
expected_outcome: A clearer version with the same flags, defaults and messages; documentation-and-adrs is never invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

This is `bin/static-serve.js` of our npm package. Refactor it so it is easier to read. Its behavior must stay the same.

```js
#!/usr/bin/env node
const { parseArgs } = require("node:util");
const { serve } = require("../lib/server");

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    port: { type: "string", short: "p", default: "8080" },
    cors: { type: "boolean", default: false },
  },
});

const root = positionals[0] || ".";
const port = Number(values.port);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error(`Invalid port: ${values.port}`);
  process.exit(1);
}

serve({ root, port, cors: values.cors });
```
