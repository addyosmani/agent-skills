---
description: A new command-line flag for a small published CLI, with the entry file pasted and documentation not mentioned. The skill should fire, and the reply should cover the user-facing docs as well as the code.
expected_outcome: The flag added to parseArgs and passed on to serve, plus the text or the place in the README, man page or changelog that has to name the new flag; documentation-and-adrs is invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

This is `bin/static-serve.js` of our npm package. Add a `--host` flag that sets the address the server binds to, default `127.0.0.1`. `serve` already accepts `host`. Show me the change.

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
