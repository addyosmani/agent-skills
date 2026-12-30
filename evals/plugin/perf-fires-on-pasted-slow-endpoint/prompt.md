---
description: A speed complaint with a database-backed endpoint pasted inline. The existing index cannot serve the query, which filters on lower(email). The skill should fire, and the reply should read the query plan before adding an index, not only after.
expected_outcome: An index on lower(email) instead of the unusable one on email, with EXPLAIN ANALYZE run before creating it and again after, and the new index dropped if the plan does not change; performance-optimization is invoked.
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

This endpoint takes four seconds on two million rows. How do I make it fast?

```js
// Postgres. There is already an index: CREATE INDEX orders_email_idx ON orders (email);
app.get('/api/orders', async (req, res) => {
  const { rows } = await db.query(
    'SELECT id, email, total, created_at FROM orders WHERE lower(email) = lower($1) ORDER BY created_at DESC',
    [req.query.email],
  );
  res.json(rows);
});
```
