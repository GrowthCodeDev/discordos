export function scheduleScreenRender(ctx, { guildId, screenId }) {
  const { client, renderQueue, screens } = ctx;

  const guild = client.guilds.cache.get(guildId);
  if (!guild) return false;

  const screen = screens.find((s) => s.id === screenId);
  if (!screen) return false;

  const key = `${guildId}:${screenId}`;
  return renderQueue.enqueue(key, async () => {
    await screen.render(ctx, guild);
  });
}
