export default function guildCreate(ctx, guild) {
  ctx.logger.info({ guildId: guild.id, name: guild.name }, 'Joined a new guild');

  ctx.eventBus?.push(guild.id, {
    level: 'info',
    source: 'gateway',
    message: `Joined guild: ${guild.name} (${guild.id})`
  });
}
