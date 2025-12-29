export function audit(ctx, interaction, { level = 'info', source = 'ui', message }) {
  const guildId = interaction.guildId;
  if (!guildId) return;

  const user = interaction.user ? `${interaction.user.username} (${interaction.user.id})` : 'Unknown user';
  const channel = interaction.channel ? `#${interaction.channel.name}` : 'Unknown channel';

  ctx.eventBus?.push(guildId, {
    level,
    source,
    message: `👤 ${user} @ ${channel} — ${message}`
  });
}
