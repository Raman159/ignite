import { rows } from '../config/database.js';
import { enabled, intervalMinutes, syncEnabled } from '../modules/social/settings.js';
import { syncAccount } from '../modules/social/service.js';
export function startSocialJobs(io) {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await rows('DELETE FROM oauth_states WHERE expires_at<=UTC_TIMESTAMP()');
      if (!syncEnabled) return;
      const due = await rows(`SELECT a.user_id,a.provider FROM social_accounts a JOIN users u ON u.id=a.user_id WHERE a.status<>'reconnect' AND u.active=1 AND u.approved_at IS NOT NULL AND u.email_verified_at IS NOT NULL AND u.role='ugc_creator' AND (a.attempted_at IS NULL OR a.attempted_at<=DATE_SUB(UTC_TIMESTAMP(),INTERVAL ? MINUTE)) ORDER BY a.attempted_at LIMIT 100`, [intervalMinutes]);
      for (const a of due) {
        if (!enabled(a.provider)) continue;
        try {
          await syncAccount(a.user_id, a.provider, io, {
            scheduled: true
          });
        } catch {
          console.warn('Social sync unsuccessful:', a.provider);
        }
      }
    } catch (e) {
      console.error('Social job failed:', e.code || e.name);
    } finally {
      running = false;
    }
  };
  const timer = setInterval(tick, 60000);
  return () => clearInterval(timer);
}
