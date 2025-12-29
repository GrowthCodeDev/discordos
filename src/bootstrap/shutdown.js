export function installShutdown(ctx) {
  const { logger, scheduler, client } = ctx;

  const shutdown = async (signal) => {
    logger.info({ signal }, 'DiscordOS shutting down');

    try {
      scheduler?.stopAll?.();
    } catch (err) {
      logger.warn({ err }, 'Scheduler stopAll failed');
    }

    try {
      await client?.destroy?.();
    } catch (err) {
      logger.warn({ err }, 'Client destroy failed');
    }

    process.exit(0);
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}
