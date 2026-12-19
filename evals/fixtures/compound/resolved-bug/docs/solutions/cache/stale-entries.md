---
module: cache
tags: [ttl, stale-reads]
problem_type: bug
---
# Stale reads at the expiration boundary

In `src/cache.js`, `get` returned a stale value at the exact expiry time because
it used `>` instead of `>=`. Reject and delete entries at or after expiry.

## Operational note

Each worker has its own cache. Check the affected worker before restarting it.
