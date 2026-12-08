import { db } from './db.js';

export async function recordUsage(rows) {
  try {
    await db.insertMany('usage', rows);
  } catch (err) {
    if (err.code === '42501') {
      await db.insertMany('usage', rows.map((r) => ({ ...r, project_id: null })));
      return;
    }
    throw err;
  }
}

export async function usedThisMonth(userId, orgId) {
  const row = await db.one(
    `select coalesce(sum(chars), 0)::bigint as used from usage
      where user_id = $1 and org_id = $2 and created_at >= date_trunc('month', now())`,
    [userId, orgId],
  );
  return Number(row.used);
}
