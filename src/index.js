import { requireEnv, envInt } from './bootstrap/env.js';
import { logger } from './bootstrap/logger.js';

import { createClient } from './core/client.js';
import { bindEvents } from './gateway/bindEvents.js';

import { RenderQueue } from './ui/renderer/renderQueue.js';
import { screens } from './ui/screens/screenRegistry.js';

import { Scheduler } from './scheduler/scheduler.js';
import { ProcessManager } from './processes/processManager.js';
import { EventBus } from './state/eventBus.js';
import { SecurityState } from './state/securityState.js';

import { PermissionSessionStore } from './state/permissionSession.js';
import { IncidentManager } from './incidents/incidentManager.js';


async function boot() {
  const token = requireEnv('DISCORD_TOKEN');

  const client = createClient();

  const renderQueue = new RenderQueue({
    minIntervalMs: envInt('RENDER_MIN_INTERVAL_MS', 1500),
    maxQueue: envInt('RENDER_MAX_QUEUE', 50),
    logger
  });

  const scheduler = new Scheduler({ logger });
  const processManager = new ProcessManager({ client, logger });
  const eventBus = new EventBus({ limit: 30 });
  const securityState = new SecurityState();
  const permissionSessions = new PermissionSessionStore();
  const incidentManager = new IncidentManager({ client, logger });

  const ctx = {
    logger,
    client,
    renderQueue,
    scheduler,
    processManager,
    eventBus,
    securityState,
    screens,
    permissionSessions,
    incidentManager

  };

  bindEvents(client, ctx);
  installShutdown(ctx);

  await client.login(token);
}

function installShutdown(ctx) {
  const { logger, scheduler, client } = ctx;

  const shutdown = async (signal) => {
    logger.info({ signal }, 'DiscordOS shutting down');

    try {
      scheduler.stopAll();
    } catch (err) {
      logger.warn({ err }, 'Scheduler stopAll failed');
    }

    try {
      await client.destroy();
    } catch (err) {
      logger.warn({ err }, 'Client destroy failed');
    }

    process.exit(0);
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

boot().catch((err) => {
  logger.error({ err }, 'Fatal boot error');
  process.exitCode = 1;
});
