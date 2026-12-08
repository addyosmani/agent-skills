import { db } from './db.js';

const ROLE_RANK = { owner: 1, editor: 2, viewer: 3 };

export async function getEffectiveConfig(userId) {
  const rows = await db.many(
    'select org_id, role from memberships where user_id = $1 and active',
    [userId],
  );
  rows.sort((a, b) => ROLE_RANK[a.role] - ROLE_RANK[b.role] || Number(a.org_id) - Number(b.org_id));
  const top = rows[0];
  const plan = await db.one('select monthly_chars, per_role from org_plans where org_id = $1', [top.org_id]);
  return {
    orgId: top.org_id,
    role: top.role,
    monthlyChars: Number(plan.per_role[top.role] ?? plan.monthly_chars),
  };
}
