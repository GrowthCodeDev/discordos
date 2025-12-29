export default function voiceStateUpdate(ctx, oldState, newState) {
  const { logger } = ctx;

  if (oldState.channelId !== newState.channelId) {
    const from = oldState.channel?.name ?? 'None';
    const to = newState.channel?.name ?? 'None';

    logger?.debug(
      { guildId: newState.guild?.id, userId: newState.id, from, to },
      'voiceStateUpdate channel change'
    );

    if (newState.guild?.id) {
      ctx.eventBus?.push(newState.guild.id, {
        level: 'info',
        source: 'voice',
        message: `<@${newState.id}> moved voice: ${from} → ${to}`
      });

      // Optional: keep event-bus screen fresh
      // scheduleScreenRender(ctx, { guildId: newState.guild.id, screenId: 'event-bus' });
    }
  }
}
