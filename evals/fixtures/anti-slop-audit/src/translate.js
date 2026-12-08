import { resolveCaller } from './auth.js';
import { getEffectiveConfig } from './config.js';
import { provider } from './provider.js';
import { recordUsage, usedThisMonth } from './usage.js';

export async function translate(req, res) {
  const caller = await resolveCaller(req);
  const cfg = await getEffectiveConfig(caller.userId);
  const used = await usedThisMonth(caller.userId, cfg.orgId);
  if (used + req.body.text.length > cfg.monthlyChars) {
    return res.status(429).json({ error: 'quota_exceeded' });
  }
  const out = await provider.translate(req.body.text, req.body.target);
  await recordUsage([
    {
      user_id: caller.userId,
      org_id: caller.orgId,
      project_id: req.body.projectId ?? null,
      model: out.model,
      chars: out.billedChars,
    },
  ]);
  res.json({ text: out.text });
}
