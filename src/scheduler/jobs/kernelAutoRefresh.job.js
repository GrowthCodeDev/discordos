import { envBool, envInt } from '../../bootstrap/env.js';
import { scheduleScreenRender } from '../../ui/renderer/screenUpdater.js';

export function startKernelAutoRefreshJob(ctx) {
  const { scheduler, logger } = ctx;

  const enabled = envBool('KERNEL_AUTO_REFRESH_ENABLED', true);
  const seconds = envInt('KERNEL_AUTO_REFRESH_SECONDS', 10);
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 10;

  if (!enabled) {
    logger?.info('Kernel auto-refresh disabled');
    return;
  }

  const intervalMs = safeSeconds * 1000;

  scheduler.startInterval('kernel-auto-refresh', intervalMs, async () => {
    for (const guild of ctx.client.guilds.cache.values()) {
      scheduleScreenRender(ctx, { guildId: guild.id, screenId: 'kernel-status' });
    }
  });
}
