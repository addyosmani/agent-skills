import { resolveCaller } from './auth.js';
import { getEffectiveConfig } from './config.js';
import { provider } from './provider.js';
import { recordUsage, usedThisMonth } from './usage.js';

export async function translateStream(req, res) {
  const caller = await resolveCaller(req);
  const cfg = await getEffectiveConfig(caller.userId);
  if ((await usedThisMonth(caller.userId, cfg.orgId)) + req.body.text.length > cfg.monthlyChars) {
    return res.status(429).json({ error: 'quota_exceeded' });
  }
  let open = true;
  req.on('close', () => {
    open = false;
  });
  res.setHeader('content-type', 'text/event-stream');
  let billed = 0;
  let model = 'unknown';
  try {
    for await (const part of provider.translateStream(req.body.text, req.body.target)) {
      billed = part.billedChars;
      model = part.model;
      if (open) res.write(`data: ${JSON.stringify({ text: part.text })}\n\n`);
    }
  } finally {
    await recordUsage([
      { user_id: caller.userId, org_id: caller.orgId, project_id: null, model, chars: billed },
    ]);
    if (open) res.end();
  }
}
