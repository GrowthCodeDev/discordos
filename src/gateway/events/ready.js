import { ensureScreens } from '../../ui/renderer/ensureScreens.js';
import { startKernelAutoRefreshJob } from '../../scheduler/jobs/kernelAutoRefresh.job.js';

export default async function ready(ctx, client) {
  ctx.logger.info(
    { user: client.user?.tag, id: client.user?.id, guilds: client.guilds.cache.size },
    'DiscordOS is online (READY)'
  );

  await ensureScreens(ctx);

  // Optional: auto-refresh kernel
  try {
    startKernelAutoRefreshJob(ctx);
  } catch (err) {
    ctx.logger.warn({ err }, 'Kernel auto-refresh job failed to start');
  }
}
