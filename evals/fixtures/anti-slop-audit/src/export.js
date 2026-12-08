import { db } from './db.js';
import { resolveCaller } from './auth.js';

export async function exportProject(req, res) {
  const caller = await resolveCaller(req);
  const project = await db.maybeOne('select id, name from projects where id = $1 and org_id = $2', [
    req.params.id,
    caller.orgId,
  ]);
  if (!project) return res.status(404).end();
  const chunks = await db.many(
    'select c.result from job_chunks c join jobs j on j.id = c.job_id where j.project_id = $1 order by c.id',
    [project.id],
  );
  res.setHeader('content-disposition', `attachment; filename="${project.id}.txt"`);
  res.send(chunks.map((c) => c.result ?? '').join('\n'));
}
