import { db } from './db.js';
import { provider } from './provider.js';
import { recordUsage } from './usage.js';

export async function runBatchJob(job) {
  let billed = 0;
  let failures = 0;
  for (const chunk of job.chunks) {
    try {
      const out = await provider.translate(chunk.text, job.target);
      billed += out.billedChars;
      await db.one('update job_chunks set result = $2 where id = $1 returning id', [chunk.id, out.text]);
      failures = 0;
    } catch (err) {
      failures += 1;
      if (failures >= 3) throw new Error('job_failed');
    }
  }
  await recordUsage([
    { user_id: job.userId, org_id: job.orgId, project_id: job.projectId, model: job.model, chars: billed },
  ]);
}
