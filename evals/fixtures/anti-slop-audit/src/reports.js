import { db } from './db.js';
import { resolveCaller } from './auth.js';

export async function orgCostReport(req, res) {
  const caller = await resolveCaller(req);
  if (!caller.roles.includes('owner')) return res.status(403).json({ error: 'owner_only' });
  const rows = await db.many(
    `select u.model, sum(u.chars)::bigint as chars,
            (sum(u.chars) * p.per_1k_piastres / 1000)::bigint as cost_piastres
       from usage u join prices p on p.model = u.model
      where u.org_id = $1 and u.created_at >= $2 and u.created_at < $3
      group by u.model, p.per_1k_piastres`,
    [caller.orgId, req.query.from, req.query.to],
  );
  res.json(rows);
}

export async function updatePrice(req, res) {
  if (!req.platformAdmin) return res.status(403).end();
  await db.one('update prices set per_1k_piastres = $2, updated_at = now() where model = $1 returning model', [
    req.body.model,
    req.body.per1kPiastres,
  ]);
  res.status(204).end();
}
