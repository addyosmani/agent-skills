import { resolveCaller } from './auth.js';
import { withTransaction } from './db.js';

export async function buyCredits(req, res) {
  const caller = await resolveCaller(req);
  if (!caller.roles.includes('owner')) return res.status(403).json({ error: 'owner_only' });
  const pack = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'insert into credit_packs (org_id, tier, remaining) values ($1, $2, $3) returning id',
      [caller.orgId, req.body.tier, req.body.chars],
    );
    await client.query('insert into payments (org_id, pack_id, amount_piastres) values ($1, $2, $3)', [
      caller.orgId,
      rows[0].id,
      req.body.amountPiastres,
    ]);
    return rows[0];
  });
  res.json(pack);
}
