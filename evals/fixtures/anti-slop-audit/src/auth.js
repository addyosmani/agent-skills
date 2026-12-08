import { db } from './db.js';

export async function resolveCaller(req) {
  const user = await db.verifyToken(req.headers.authorization);
  const org = await db.maybeOne('select id from orgs where slug = $1', [req.headers['x-org-slug']]);
  if (!org) throw Object.assign(new Error('unknown_org'), { status: 404 });
  const memberships = await db.many(
    'select role from memberships where user_id = $1 and org_id = $2 and active',
    [user.id, org.id],
  );
  if (memberships.length === 0) throw Object.assign(new Error('not_a_member'), { status: 403 });
  return { userId: user.id, orgId: org.id, roles: memberships.map((m) => m.role) };
}
