import { scheduleScreenRender } from './screenUpdater.js';

export async function ensureScreens(ctx) {
  const { client, logger, screens } = ctx;

  for (const guild of client.guilds.cache.values()) {
    for (const screen of screens) {
      scheduleScreenRender(ctx, { guildId: guild.id, screenId: screen.id });
    }
  }

  logger?.info({ screens: screens.map((s) => s.id) }, 'Initial screen renders scheduled');
}
